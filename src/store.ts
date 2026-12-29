export type Allowance = "ok" | "visitor_limit" | "daily_limit";

const today = () => new Date().toISOString().slice(0, 10);

/** Counts one question against the visitor's limit and the shared daily limit. */
export async function takeAllowance(
  db: D1Database,
  ip: string,
  limits: { visitor: number; daily: number },
  day = today(),
): Promise<Allowance> {
  const visitor = await visitorKey(db, ip, day);
  if ((await increment(db, day, visitor)) > limits.visitor) return "visitor_limit";

  const total = await increment(db, day, "total");
  if (total === 1) await deleteOldRows(db, day);
  return total > limits.daily ? "daily_limit" : "ok";
}

export async function saveUnanswered(
  db: D1Database,
  project: string,
  question: string,
  day = today(),
): Promise<void> {
  await db
    .prepare("INSERT INTO unanswered (day, project, question) VALUES (?, ?, ?)")
    .bind(day, project, question)
    .run();
}

async function increment(db: D1Database, day: string, key: string): Promise<number> {
  const count = await db
    .prepare(
      `INSERT INTO counters (day, key, count) VALUES (?, ?, 1)
       ON CONFLICT (day, key) DO UPDATE SET count = count + 1
       RETURNING count`,
    )
    .bind(day, key)
    .first<number>("count");
  if (count === null) throw new Error("Counter update returned nothing");
  return count;
}

async function visitorKey(db: D1Database, ip: string, day: string): Promise<string> {
  await db
    .prepare("INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)")
    .bind(day, crypto.randomUUID())
    .run();
  const salt = await db.prepare("SELECT salt FROM salts WHERE day = ?").bind(day).first<string>("salt");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ip}`));
  return `visitor:${[...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

async function deleteOldRows(db: D1Database, day: string): Promise<void> {
  await db.batch([
    db.prepare("DELETE FROM counters WHERE day < ?").bind(day),
    db.prepare("DELETE FROM salts WHERE day < ?").bind(day),
    db.prepare("DELETE FROM unanswered WHERE day < date(?, '-90 days')").bind(day),
  ]);
}
