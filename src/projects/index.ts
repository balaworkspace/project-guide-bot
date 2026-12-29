import { expenseTracker } from "./expense-tracker";
import { multimodalRag } from "./multimodal-rag";
import { portfolio } from "./portfolio";
import type { Project, PublicProject } from "./types";

/** Add a new project here after creating its info file. */
export const projects: Project[] = [portfolio, multimodalRag, expenseTracker];

export function findProject(id: unknown): Project | undefined {
  return projects.find((project) => project.id === id);
}

export function toPublic(project: Project): PublicProject {
  const { id, name, tagline, accent, greeting, contact, faqs } = project;
  return { id, name, tagline, accent, greeting, contact, faqs };
}
