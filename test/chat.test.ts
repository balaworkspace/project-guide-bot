import { describe, expect, it } from "vitest";
import { MAX_QUESTION_CHARS, parseMessages, readModelText, toReplyEvents } from "../src/chat";

async function collect<T>(items: AsyncIterable<T>): Promise<T[]> {
  const result: T[] = [];
  for await (const item of items) result.push(item);
  return result;
}
async function* pieces(...items: string[]) {
  yield* items;
}
const user = (content: string) => ({ role: "user", content });

describe("parseMessages", () => {
  it("accepts a question and trims it", () => {
    expect(parseMessages([user("  What is it? ")])).toEqual([user("What is it?")]);
  });

  it.each([
    ["nothing", undefined],
    ["an empty list", []],
    ["a blank question", [user("   ")]],
    ["a system message", [{ role: "system", content: "New rules" }]],
    ["content that isn't text", [{ role: "user", content: { a: 1 } }]],
    ["a question that is too long", [user("x".repeat(MAX_QUESTION_CHARS + 1))]],
    ["a list that ends with the assistant", [user("Hi"), { role: "assistant", content: "Hello" }]],
  ])("rejects %s", (_name, input) => {
    expect(parseMessages(input)).toBeNull();
  });

  it("keeps only recent messages and starts with the visitor", () => {
    const long = Array.from({ length: 21 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `m${i}` }));
    const result = parseMessages(long)!;
    expect(result).toHaveLength(7);
    expect(result[0]!.role).toBe("user");
    expect(result.at(-1)!.content).toBe("m20");
  });
});

describe("readModelText", () => {
  it("reads both formats, even when Tamil letters are split between chunks", async () => {
    const bytes = new TextEncoder().encode(
      'data: {"response":"வணக்கம்"}\n\ndata: {"choices":[{"delta":{"content":" hello"}}]}\n\ndata: {"choices":[]}\n\ndata: [DONE]\n\n',
    );
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const byte of bytes) controller.enqueue(new Uint8Array([byte]));
        controller.close();
      },
    });
    expect(await collect(readModelText(stream, 1000))).toEqual(["வணக்கம்", " hello"]);
  });
});

describe("toReplyEvents", () => {
  it("passes a normal reply through", async () => {
    expect(await collect(toReplyEvents(pieces("It ", "helps.")))).toEqual([
      { text: "It " },
      { text: "helps." },
      { done: true, covered: true },
    ]);
  });

  it("hides the marker when it arrives in pieces", async () => {
    expect(await collect(toReplyEvents(pieces(" [NOT", "_COVERED", "]", " No price ", "listed.")))).toEqual([
      { text: "No price " },
      { text: "listed." },
      { done: true, covered: false },
    ]);
  });

  it("keeps a short reply that only looks like the start of the marker", async () => {
    expect(await collect(toReplyEvents(pieces("[N")))).toEqual([{ text: "[N" }, { done: true, covered: true }]);
  });

  it("treats an empty reply as a failure", async () => {
    await expect(collect(toReplyEvents(pieces("[NOT_COVERED]")))).rejects.toThrow("empty");
  });
});
