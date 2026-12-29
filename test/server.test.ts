import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import worker, { type Env } from "../src/index";
import { saveUnanswered, takeAllowance } from "../src/store";

// A real D1 database that runs in memory. Only the AI is replaced with a stand-in.
let db: D1Database;
let stop: () => Promise<void>;

beforeAll(async () => {
  const proxy = await getPlatformProxy<{ DB: D1Database }>({ environment: "local", persist: false });
  db = proxy.env.DB;
  stop = proxy.dispose;
  const sql = readFileSync("migrations/0001_init.sql", "utf8").replace(/^--.*$/gm, "");
  for (const statement of sql.split(";").filter((part) => part.trim())) await db.prepare(statement).run();
}, 30_000);
afterAll(() => stop?.());
beforeEach(async () => {
  for (const table of ["counters", "salts", "unanswered"]) await db.prepare(`DELETE FROM ${table}`).run();
});

const SITE = "https://expense-tracker-five-delta-26.vercel.app";
const CHAT = "https://guide.test/api/projects/expense-tracker/chat";

const modelStream = (text: string) =>
  new Response(`data: ${JSON.stringify({ response: text })}\n\ndata: [DONE]\n\n`).body!;

function setup(reply: () => unknown = () => modelStream("It tracks spending.")) {
  const run = vi.fn(async (_model: string, _input: Record<string, unknown>) => reply());
  const waiting: Promise<unknown>[] = [];
  const env = { AI: { run }, DB: db, DAILY_LIMIT: "5", VISITOR_DAILY_LIMIT: "2", MAX_SILENCE_MS: "50" } as unknown as Env;
  const ctx = { waitUntil: (task: Promise<unknown>) => waiting.push(task) } as unknown as ExecutionContext;
  const call = (url: string, init: RequestInit = {}) =>
    worker.fetch(new Request(url, init) as Parameters<typeof worker.fetch>[0], env, ctx);
  const ask = (question: string, headers: Record<string, string> = {}) =>
    call(CHAT, {
      method: "POST",
      headers: { Origin: SITE, "CF-Connecting-IP": "1.1.1.1", ...headers },
      body: JSON.stringify({ messages: [{ role: "user", content: question }] }),
    });
  return { env, run, waiting, call, ask };
}

const readEvents = async (response: Response) =>
  (await response.text()).trim().split("\n").map((line) => JSON.parse(line));

describe("access", () => {
  it("serves the public project info", async () => {
    const response = await setup().call("https://guide.test/api/projects/expense-tracker", { headers: { Origin: SITE } });
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe(SITE);
    expect(await response.json()).toMatchObject({ id: "expense-tracker", name: "Expense Tracker" });
  });

  it("answers preflight requests from allowed sites only", async () => {
    const { call } = setup();
    expect((await call(CHAT, { method: "OPTIONS", headers: { Origin: SITE } })).status).toBe(204);
    expect((await call(CHAT, { method: "OPTIONS", headers: { Origin: "https://other.test" } })).status).toBe(403);
  });

  it("refuses other sites, unknown projects and bad input without using the AI", async () => {
    const { ask, call, run } = setup();
    expect((await ask("Hi", { Origin: "https://other.test" })).status).toBe(403);
    expect((await call(CHAT, { method: "POST", body: "{}" })).status).toBe(403);
    expect((await call("https://guide.test/api/projects/nope")).status).toBe(404);
    for (const body of ["not json", "null", "{}"]) {
      expect((await call(CHAT, { method: "POST", headers: { Origin: SITE }, body })).status).toBe(400);
    }
    expect(run).not.toHaveBeenCalled();
  });
});

describe("chat", () => {
  it("streams the answer and gives the model the project's facts", async () => {
    const { ask, run } = setup();
    expect(await readEvents(await ask("Who is it for?"))).toEqual([
      { text: "It tracks spending." },
      { done: true, covered: true },
    ]);
    const { messages } = run.mock.calls[0]![1] as { messages: { role: string; content: string }[] };
    expect(messages[0]).toMatchObject({ role: "system", content: expect.stringContaining("personal finance web app") });
    expect(messages[1]).toEqual({ role: "user", content: "Who is it for?" });
  });

  it("saves only questions the facts don't cover", async () => {
    const { ask, waiting } = setup(() => modelStream("[NOT_COVERED] I don't know the price."));
    expect(await readEvents(await ask("How much is it?"))).toEqual([
      { text: "I don't know the price." },
      { done: true, covered: false },
    ]);
    await Promise.all(waiting);
    const { results } = await db.prepare("SELECT project, question FROM unanswered").all();
    expect(results).toEqual([{ project: "expense-tracker", question: "How much is it?" }]);
  });

  it("reports a clear error when the AI fails or is switched off", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = setup(() => {
      throw new Error("free limit used up");
    });
    expect((await failing.ask("Hi")).status).toBe(503);
    expect((await setup(() => modelStream("")).ask("Hi")).status).toBe(503);
    const off = setup();
    off.env.AI = undefined;
    expect((await off.ask("Hi")).status).toBe(503);
    log.mockRestore();
  });

  it("gives up when the model never starts or goes silent", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await setup(() => new Promise(() => {})).ask("Hi")).status).toBe(503);
    expect((await setup(() => new ReadableStream()).ask("Hi")).status).toBe(503);

    const stuck = setup(
      () =>
        new ReadableStream({
          start: (controller) => controller.enqueue(new TextEncoder().encode('data: {"response":"It helps"}\n\n')),
        }),
    );
    expect(await readEvents(await stuck.ask("Hi", { "CF-Connecting-IP": "2.2.2.2" }))).toEqual([
      { text: "It helps" },
      { error: "ai_unavailable" },
    ]);
    log.mockRestore();
  });

  it("tells the visitor when an answer breaks off", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { ask } = setup(() => new Response('data: {"response":"It helps"}\n\ndata: {broken\n\n').body!);
    expect(await readEvents(await ask("Hi"))).toEqual([{ text: "It helps" }, { error: "ai_unavailable" }]);
    log.mockRestore();
  });
});

describe("limits", () => {
  it("stops one visitor at their limit but not others", async () => {
    const { ask, run } = setup();
    for (let i = 0; i < 2; i++) expect((await ask("Hi")).status).toBe(200);
    const blocked = await ask("Hi");
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({ error: "visitor_limit" });
    expect((await ask("Hi", { "CF-Connecting-IP": "2.2.2.2" })).status).toBe(200);
    expect(run).toHaveBeenCalledTimes(3);
  });

  it("stops everyone at the shared limit, even with requests at the same moment", async () => {
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, i) => takeAllowance(db, `10.0.0.${i}`, { visitor: 2, daily: 5 })),
    );
    expect(results.filter((result) => result === "ok")).toHaveLength(5);
    expect(results.filter((result) => result === "daily_limit")).toHaveLength(3);
  });

  it("starts again the next day, deletes old counters and never stores the IP address", async () => {
    const limits = { visitor: 1, daily: 5 };
    await saveUnanswered(db, "expense-tracker", "Very old", "2026-01-01");
    await saveUnanswered(db, "expense-tracker", "Recent", "2026-05-30");
    expect(await takeAllowance(db, "9.9.9.9", limits, "2026-06-01")).toBe("ok");
    expect(await takeAllowance(db, "9.9.9.9", limits, "2026-06-01")).toBe("visitor_limit");
    expect(await takeAllowance(db, "9.9.9.9", limits, "2026-06-02")).toBe("ok");

    const counters = await db.prepare("SELECT day, key FROM counters").all<{ day: string; key: string }>();
    expect(new Set(counters.results.map((row) => row.day))).toEqual(new Set(["2026-06-02"]));
    expect(JSON.stringify(counters.results)).not.toContain("9.9.9.9");
    const saved = await db.prepare("SELECT question FROM unanswered").all();
    expect(saved.results).toEqual([{ question: "Recent" }]);
  });
});
