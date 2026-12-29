import { accent, contact, portfolioOrigin } from "./shared";
import type { Project } from "./types";

// Source: the code at https://github.com/balaworkspace/multimodal-rag-system, read on 2026-12-29.
export const multimodalRag: Project = {
  id: "multimodal-rag",
  name: "Multimodal RAG System",
  tagline: "Chat with your documents",
  accent,
  greeting: "Hi, I can explain what this app does and how it could help you. Pick a question or ask your own.",
  contact,
  allowedOrigins: ["https://multimodal-rag-system-gold.vercel.app", portfolioOrigin],
  faqs: [
    {
      q: "What does this app do?",
      a: "It lets you chat with documents. Upload a PDF, a scan, an image or a text file, ask a question, and get an answer based on what the file says.",
    },
    {
      q: "How could it help me?",
      a: "It saves you reading a whole document to find one answer. For example, you could ask about a long report, a scanned letter or a photo of printed notes.",
    },
    {
      q: "Can I try it?",
      a: "Yes. Choose “Try the demo” on the sign-in page; no password is needed. The demo answers questions about sample files. Uploading your own files needs the owner’s password.",
    },
    {
      q: "How does it work?",
      a: "The app reads the text from your file, splits it into short passages and stores each one as a vector. When you ask something, it finds the closest passages and Google Gemini writes an answer from them.",
    },
  ],
  facts: [
    {
      title: "What it is",
      items: [
        "An AI web app for asking questions about your own documents, built by Balamurugan S.",
        "RAG means retrieval-augmented generation: the app first finds the relevant passages, then the AI writes an answer from them.",
        "Multimodal means it reads images and scans as well as text.",
      ],
    },
    {
      title: "Features",
      items: [
        "Accepts PDF, PNG, JPG, WebP, .txt and .md files, up to 4 MB each.",
        "Google Gemini turns images and scanned PDFs into text.",
        "If only some pages of a PDF are scans, those pages are skipped and the app says so.",
        "Answers appear as they are written.",
        "The AI is told to answer only from the uploaded documents and to say when they don't contain the answer.",
        "Files can be deleted, which also removes what the chat knows from them.",
      ],
    },
    {
      title: "Access",
      items: [
        "The app has one owner password. There are no separate user accounts, and the owner's questions search all uploaded files.",
        "Anyone can use the demo without a password. It is read-only, covers sample files only, and allows 15 questions an hour per visitor.",
        "The code is public on GitHub. To use it with your own files, you can set up your own copy with Supabase and a Gemini API key.",
      ],
    },
    {
      title: "Technology",
      items: [
        "Next.js, React, TypeScript, Tailwind CSS, Supabase with pgvector, Google Gemini, hosted on Vercel.",
        "Text is split at natural breaks into passages of at most 1,000 characters. Each becomes a 3,072-dimension vector.",
        "For each question, up to 5 of the closest passages go to Gemini.",
      ],
    },
    {
      title: "Who it can help (examples, not customer stories)",
      items: [
        "Students with long notes or textbook chapters in PDF.",
        "Office staff looking for one detail in a report or policy.",
        "Anyone with scanned papers or photos of text they can't search.",
        "Developers who want to see a complete RAG app in TypeScript.",
      ],
    },
  ],
  unknowns: [
    "price or paid plans",
    "accuracy figures or number of users",
    "Word, Excel, audio or video files, which are not in the list of accepted files",
    "privacy certifications, or how long files are kept",
    "which languages it handles well",
    "future plans",
  ],
};
