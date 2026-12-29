export interface Faq {
  q: string;
  a: string;
}

/** Everything the guide may say about one project. Adding a project means adding one of these. */
export interface Project {
  /** Used in the embed code: data-project="id" */
  id: string;
  name: string;
  tagline: string;
  /** Button colour. White text must stay readable on it (checked by a test). */
  accent: string;
  greeting: string;
  contact: { name: string; label: string; url: string };
  /** Sites allowed to embed this guide, besides the server's own pages. */
  allowedOrigins: string[];
  /** Ready-made answers. They are shown as buttons and never use the AI. */
  faqs: Faq[];
  /** The only facts the AI may use. */
  facts: { title: string; items: string[] }[];
  /** Topics the AI must not guess about. */
  unknowns: string[];
}

/** The part of a project that is sent to the visitor's browser. */
export type PublicProject = Pick<
  Project,
  "id" | "name" | "tagline" | "accent" | "greeting" | "contact" | "faqs"
>;
