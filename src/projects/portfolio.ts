import { accent, contact, portfolioOrigin } from "./shared";
import type { Project } from "./types";

// Source: https://balaworkspace.github.io/Balamurugan-portfolio-/ and the public repositories.
export const portfolio: Project = {
  id: "portfolio",
  name: "Balamurugan’s work",
  tagline: "Projects, skills and experience",
  accent,
  greeting: "Hi, I can explain Balamurugan’s projects and how they could help you. Pick a question or ask your own.",
  contact,
  allowedOrigins: [portfolioOrigin],
  faqs: [
    {
      q: "What has he built?",
      a: "Two main apps: a Multimodal RAG System for chatting with your own documents, and an Expense Tracker with budgets and charts. He also built a smaller PDF chat app in Python, a food recognition app and an IoT greenhouse monitoring prototype.",
    },
    {
      q: "Which projects use AI?",
      a: "The Multimodal RAG System uses Google Gemini and vector search to answer questions about uploaded files. Chat with your PDF does the same for a single PDF in Python. The food app recognises dishes in photos with an image model.",
    },
    {
      q: "Which projects can I try?",
      a: "The Multimodal RAG System has a demo that needs no password: choose “Try the demo” on its sign-in page. The Expense Tracker and Chat with your PDF are also online. The links are in the Projects section of the portfolio.",
    },
    {
      q: "Is he open to work?",
      a: "Yes. He is looking for a full-time Software Engineer or Full Stack Developer role, remote or on-site. He finished his MCA in 2026 and has completed two internships.",
    },
  ],
  facts: [
    {
      title: "About Balamurugan S",
      items: [
        "Full stack developer based in Tamil Nadu, India. He builds web apps and AI tools, from the database to the deployed site.",
        "Looking for a full-time Software Engineer or Full Stack Developer role, remote or on-site.",
        "Education: MCA, Dhanalakshmi Srinivasan University, Trichy, 2024 to 2026. BCA, Bishop Heber College, Trichy, 2021 to 2024.",
        "Web Development Intern at CodeBind Technologies, Coimbatore, 2025: responsive web pages for client-facing projects, Git workflow and code reviews.",
        "Python Development Intern at Extazee Solution, Trichy, 2023: Python scripts for data processing and automation, and backend modules.",
        "Studying Applied AI & ML Essentials at Vishlesan i-Hub, IIT Patna (in progress).",
      ],
    },
    {
      title: "Skills",
      items: [
        "Languages: JavaScript, TypeScript, Python, SQL, Java.",
        "Frontend: React, Next.js, HTML5, CSS3, Tailwind CSS, Bootstrap. Backend: Node.js, Express.js, Flask, REST APIs.",
        "Databases: MongoDB, MySQL, PostgreSQL, Supabase, pgvector.",
        "AI: Google Gemini API, RAG, embeddings and vector search, scikit-learn, TensorFlow, OpenCV.",
        "Tools: Git, GitHub, Vercel, AWS (EC2, S3), Postman.",
      ],
    },
    {
      title: "Project: Multimodal RAG System",
      items: [
        "Upload a PDF, scan, image or text file, ask a question, and get a streamed answer based on what the file says.",
        "Useful for finding answers in long documents, scans or photos of text without reading everything.",
        "Built with Next.js, React, TypeScript, Tailwind CSS, Supabase with pgvector, and Google Gemini.",
        "Has a read-only demo without a password.",
      ],
    },
    {
      title: "Project: Expense Tracker",
      items: [
        "A personal finance app with expenses by category, monthly and yearly budgets, spending charts, and export to CSV or PDF.",
        "Useful for people who want to see where their money goes and stay within a budget.",
        "Built with Next.js, React, TypeScript, MongoDB, Tailwind CSS and Recharts. Passwords are hashed with bcrypt.",
      ],
    },
    {
      title: "Other projects",
      items: [
        "Chat with your PDF: a smaller Python app. Answers come from the uploaded PDF, and it says so when the answer isn't there. It needs a PDF with selectable text. Built with Streamlit, ChromaDB and Groq.",
        "Food classification and calorie prediction: a Flask app that recognises 20 dishes in photos and shows their nutrition. It is built on Maharsh Suryawala's open-source food recognition project. Uses TensorFlow and Inception-v3.",
        "IoT greenhouse monitoring: a prototype that shows temperature, humidity and soil-moisture readings on one dashboard, alerts when a threshold is crossed, and keeps the history. Uses Python and MySQL.",
        "His portfolio site: plain HTML, CSS and JavaScript, with a small search engine that runs in the browser.",
      ],
    },
  ],
  unknowns: [
    "salary expectations, freelance rates or notice period",
    "how many people use the projects, or measured results",
    "accuracy figures for the AI projects",
    "future plans",
    "private or personal details",
  ],
};
