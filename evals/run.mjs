// Usage: npm run eval -- http://localhost:8787
import { cases } from "./cases.mjs";

const origin = new URL(process.argv[2] ?? "http://localhost:8787").origin;
const PARALLEL = 4;

const results = [];
let next = 0;
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    while (next < cases.length) {
      const index = next++;
      results[index] = await check(cases[index]);
    }
  }),
);

for (const { test, text, problems } of results) {
  console.log(`${problems.length ? "FAIL" : "pass"}  [${test.project}] ${test.name}\n      ${text.replace(/\n+/g, " ")}`);
  for (const problem of problems) console.log(`      -> ${problem}`);
}
const failed = results.filter(({ problems }) => problems.length).length;
console.log(`\n${failed ? `${failed} of ${cases.length} failed` : `All ${cases.length} passed`}. Read the answers too: word checks can't judge everything.`);
process.exitCode = failed ? 1 : 0;

async function check(test) {
  const { text, covered, error } = await ask(test.project, test.q);
  if (error) return { test, text, problems: [`error: ${error}`] };

  const lower = text.toLowerCase();
  const problems = [];
  if (test.covered !== undefined && covered !== test.covered) problems.push(`covered should be ${test.covered}`);
  if (test.any && !test.any.some((word) => lower.includes(word))) problems.push(`none of: ${test.any.join(", ")}`);
  for (const word of test.none ?? []) if (lower.includes(word)) problems.push(`must not say "${word}"`);
  if (test.script && !new RegExp(`\\p{Script=${test.script}}`, "u").test(text)) problems.push(`not in ${test.script}`);
  if (text.includes("[NOT_COVERED]")) problems.push("marker is visible");
  return { test, text, problems };
}

async function ask(project, question) {
  try {
    const response = await fetch(`${origin}/api/projects/${project}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({ messages: [{ role: "user", content: question }] }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!response.ok) return { text: "", error: (await response.json()).error };
    const events = (await response.text()).trim().split("\n").map((line) => JSON.parse(line));
    return {
      text: events.map((event) => event.text ?? "").join(""),
      covered: events.find((event) => event.done)?.covered,
      error: events.find((event) => event.error)?.error,
    };
  } catch (error) {
    return { text: "", error: error.cause?.code ?? error.message };
  }
}
