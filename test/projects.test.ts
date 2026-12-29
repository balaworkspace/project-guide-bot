import { describe, expect, it } from "vitest";
import { projects, toPublic } from "../src/projects";
import { buildSystemPrompt } from "../src/prompt";

function contrastWithWhite(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

it("gives every project its own id", () => {
  expect(new Set(projects.map((project) => project.id)).size).toBe(projects.length);
});

describe.each(projects)("info file: $id", (project) => {
  it("has a valid id, colour, contact and origins", () => {
    expect(project.id).toMatch(/^[a-z0-9-]+$/);
    expect(project.accent).toMatch(/^#[0-9a-f]{6}$/i);
    expect(contrastWithWhite(project.accent)).toBeGreaterThanOrEqual(4.5);
    expect(new URL(project.contact.url).protocol).toBe("https:");
    for (const origin of project.allowedOrigins) expect(new URL(origin).origin).toBe(origin);
  });

  it("has ready-made answers, facts and topics it must not guess about", () => {
    expect(project.faqs.length).toBeGreaterThan(0);
    expect(project.facts.length).toBeGreaterThan(0);
    expect(project.unknowns.length).toBeGreaterThan(0);
  });

  it("puts every fact in the prompt and stays small enough for the free plan", () => {
    const prompt = buildSystemPrompt(project);
    for (const item of project.facts.flatMap((group) => group.items)) expect(prompt).toContain(item);
    expect(prompt.length).toBeLessThan(12_000);
  });

  it("does not send the AI's facts to the browser", () => {
    expect(toPublic(project)).not.toHaveProperty("facts");
    expect(toPublic(project)).not.toHaveProperty("allowedOrigins");
  });
});
