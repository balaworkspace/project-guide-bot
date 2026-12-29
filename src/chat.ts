import { UNKNOWN_MARKER } from "./prompt";
import { withTimeout } from "./timeout";

export const MAX_QUESTION_CHARS = 500;
const MAX_HISTORY_MESSAGES = 6;
const MAX_REPLY_CHARS = 1500;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** Checks untrusted input. Returns the recent messages, ending with the visitor's question, or null. */
export function parseMessages(input: unknown): ChatMessage[] | null {
  if (!Array.isArray(input) || input.length === 0) return null;

  const messages: ChatMessage[] = [];
  for (const item of input.slice(-MAX_HISTORY_MESSAGES - 1) as unknown[]) {
    if (typeof item !== "object" || item === null) return null;
    const { role, content } = item as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;

    const text = content.trim();
    if (!text) return null;
    if (role === "user" && text.length > MAX_QUESTION_CHARS) return null;
    messages.push({ role, content: text.slice(0, MAX_REPLY_CHARS) });
  }

  while (messages[0]?.role === "assistant") messages.shift();
  return messages.at(-1)?.role === "user" ? messages : null;
}

/** Reads the text pieces out of a Workers AI event stream (both response formats it uses). */
export async function* readModelText(
  stream: ReadableStream<Uint8Array>,
  maxSilenceMs: number,
): AsyncGenerator<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await withTimeout(reader.read(), maxSilenceMs);
      buffer += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const text = readEventLine(line.trim());
        if (text) yield text;
      }
      if (done) return;
    }
  } finally {
    // Stops the model when the visitor closes the page. Harmless after a normal end.
    // Not awaited, because a stuck stream may never confirm it.
    reader.cancel().catch(() => {});
  }
}

function readEventLine(line: string): string {
  if (!line.startsWith("data:")) return "";
  const data = line.slice(5).trim();
  if (!data || data === "[DONE]") return "";
  const event = JSON.parse(data) as {
    response?: unknown;
    choices?: { delta?: { content?: unknown } }[];
  };
  const text = event.choices?.[0]?.delta?.content ?? event.response;
  return typeof text === "string" ? text : "";
}

export type ReplyEvent = { text: string } | { done: true; covered: boolean };

/** Removes the "not covered" marker from the start of a reply and reports it separately. */
export async function* toReplyEvents(pieces: AsyncIterable<string>): AsyncGenerator<ReplyEvent> {
  let start: string | null = "";
  let covered = true;
  let sentText = false;

  for await (const piece of pieces) {
    if (start === null) {
      yield { text: piece };
      continue;
    }
    start = (start + piece).trimStart();
    if (start.startsWith(UNKNOWN_MARKER)) {
      covered = false;
      start = start.slice(UNKNOWN_MARKER.length).trimStart();
      if (!start) continue;
    } else if (covered && UNKNOWN_MARKER.startsWith(start)) {
      continue; // Could still turn out to be the marker, so wait for more.
    }
    if (start) {
      yield { text: start };
      sentText = true;
      start = null;
    }
  }

  if (start) {
    yield { text: start };
    sentText = true;
  }
  if (!sentText) throw new Error("The model returned an empty reply");
  yield { done: true, covered };
}
