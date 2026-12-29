import { parseMessages, readModelText, toReplyEvents, type ChatMessage } from "./chat";
import { findProject, toPublic } from "./projects";
import type { Project } from "./projects/types";
import { buildSystemPrompt } from "./prompt";
import { saveUnanswered, takeAllowance } from "./store";
import { withTimeout } from "./timeout";

export interface Env {
  /** Missing in the "local" environment, where only ready-made answers work. */
  AI?: { run(model: string, input: Record<string, unknown>): Promise<unknown> };
  ASSETS: Fetcher;
  DB: D1Database;
  DAILY_LIMIT: string;
  VISITOR_DAILY_LIMIT: string;
  /** How long the model may stay silent before the visitor gets an error. */
  MAX_SILENCE_MS: string;
}

const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MAX_BODY_BYTES = 32_000;

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

    const projectId = url.pathname.match(/^\/api\/projects\/([a-z0-9-]+)(\/chat)?$/);
    const project = findProject(projectId?.[1]);
    if (!projectId || !project) return fail(404, "not_found");

    const origin = request.headers.get("Origin");
    const sameSite = origin === url.origin;
    if (origin && !sameSite && !project.allowedOrigins.includes(origin)) {
      return fail(403, "origin_not_allowed");
    }
    const cors: Record<string, string> = { Vary: "Origin" };
    if (origin) cors["Access-Control-Allow-Origin"] = origin;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          ...cors,
          "Access-Control-Allow-Methods": "GET, POST",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    const isChat = projectId[2] !== undefined;
    if (!isChat && request.method === "GET") return Response.json(toPublic(project), { headers: cors });
    if (!isChat || request.method !== "POST") return fail(405, "method_not_allowed", cors);
    // Browsers always send Origin with a POST, so a request without one isn't from an embedded guide.
    if (!origin) return fail(403, "origin_not_allowed");

    try {
      return await chat(request, env, ctx, project, cors);
    } catch (error) {
      console.error("chat failed", error);
      return fail(503, "ai_unavailable", cors);
    }
  },
} satisfies ExportedHandler<Env>;

async function chat(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  project: Project,
  cors: Record<string, string>,
): Promise<Response> {
  const messages = await readBody(request);
  if (!messages) return fail(400, "bad_request", cors);
  if (!env.AI) return fail(503, "ai_unavailable", cors);

  const allowance = await takeAllowance(env.DB, request.headers.get("CF-Connecting-IP") ?? "unknown", {
    visitor: Number(env.VISITOR_DAILY_LIMIT),
    daily: Number(env.DAILY_LIMIT),
  });
  if (allowance !== "ok") return fail(429, allowance, cors);

  const maxSilenceMs = Number(env.MAX_SILENCE_MS);
  const work = env.AI.run(MODEL, {
    messages: [{ role: "system", content: buildSystemPrompt(project) }, ...messages],
    stream: true,
    max_completion_tokens: 500,
    temperature: 0.2,
    chat_template_kwargs: { enable_thinking: false },
  });
  const stream = await withTimeout(work, maxSilenceMs);
  if (!(stream instanceof ReadableStream)) throw new Error("The model did not return a stream");

  const events = toReplyEvents(readModelText(stream, maxSilenceMs));
  // Wait for the first piece, so a model that fails at once gives a proper error status.
  let next = await events.next();
  const encoder = new TextEncoder();

  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        if (next.done) return controller.close();
        const event = next.value;
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        if ("done" in event && !event.covered) {
          const question = messages.at(-1)!.content;
          ctx.waitUntil(
            saveUnanswered(env.DB, project.id, question).catch((error) =>
              console.error("could not save the question", error),
            ),
          );
        }
        next = await events.next();
      } catch (error) {
        console.error("reply stopped early", error);
        controller.enqueue(encoder.encode(JSON.stringify({ error: "ai_unavailable" }) + "\n"));
        controller.close();
        next = { done: true, value: undefined };
      }
    },
    async cancel() {
      await events.return(undefined);
    },
  });

  return new Response(body, {
    headers: { ...cors, "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function readBody(request: Request): Promise<ChatMessage[] | null> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return null;
  try {
    const body = JSON.parse(text) as { messages?: unknown } | null;
    return parseMessages(body?.messages);
  } catch {
    return null;
  }
}

function fail(status: number, error: string, headers: Record<string, string> = {}): Response {
  return Response.json({ error }, { status, headers });
}
