import { accent, contact, portfolioOrigin } from "./shared";
import type { Project } from "./types";

// Source: the code at https://github.com/balaworkspace/Expense-Tracker, read on 2026-12-29.
export const expenseTracker: Project = {
  id: "expense-tracker",
  name: "Expense Tracker",
  tagline: "See where your money goes",
  accent,
  greeting: "Hi, I can explain what Expense Tracker does and how it could help you. Pick a question or ask your own.",
  contact,
  allowedOrigins: ["https://expense-tracker-five-delta-26.vercel.app", portfolioOrigin],
  faqs: [
    {
      q: "What does this app do?",
      a: "It is a personal finance app. You record your expenses by category, set budgets, see charts of your spending, and export your data to CSV or PDF.",
    },
    {
      q: "How could it help me?",
      a: "It shows where your money goes each month and how close you are to the budgets you set, so you can notice overspending early.",
    },
    {
      q: "How do I start?",
      a: "Create an account with a username and a password, then add your first expense. After that, set a budget for the categories you want to watch.",
    },
    {
      q: "Is my password safe?",
      a: "Passwords are hashed with bcrypt, so the app never stores the password itself. Your login is kept in a signed cookie that scripts on the page can’t read.",
    },
  ],
  facts: [
    {
      title: "What it is",
      items: ["A personal finance web app built by Balamurugan S.", "It is online, and anyone can register with a username and password."],
    },
    {
      title: "Features",
      items: [
        "Add, view and delete expenses with a description, amount, category and date, plus optional tags and notes.",
        "Categories: Food & Dining, Transportation, Shopping, Entertainment, Bills & Utilities, Healthcare, Travel, Education, Other.",
        "Monthly or yearly budgets for each category, with progress bars and a count of budgets that need attention.",
        "Charts: spending by category, monthly spending and daily spending for the last 30 days.",
        "A dashboard with the total, the average expense and this month's top category.",
        "Amounts are shown in Indian rupees.",
        "Export to CSV or PDF.",
        "Works on desktop and mobile browsers.",
      ],
    },
    {
      title: "Security",
      items: [
        "Passwords are hashed with bcrypt. Sessions use a signed JWT in an httpOnly cookie.",
        "Users can change their password while signed in.",
      ],
    },
    {
      title: "Technology",
      items: [
        "Next.js, React, TypeScript, MongoDB, Tailwind CSS, shadcn/ui and Recharts.",
        "The interface and REST API are deployed together as one Next.js project on Vercel. The code is public on GitHub.",
      ],
    },
    {
      title: "Who it can help (examples, not customer stories)",
      items: [
        "Students or young professionals who want to keep to a monthly budget.",
        "Anyone who wants a record of spending they can open in a spreadsheet.",
        "Developers who want to see a full-stack Next.js app with login and MongoDB.",
      ],
    },
  ],
  unknowns: [
    "price or paid plans",
    "linking bank accounts, UPI or cards, or importing bank statements",
    "shared or family accounts",
    "a phone app or offline use",
    "resetting a forgotten password",
    "income, savings, tax or investment tracking",
    "number of users, or future plans",
  ],
};
