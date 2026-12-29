# project-guide-bot

An AI guide you can add to any project site with one line of code. Visitors ask what the project does and how it could help them, in their own language. The guide is told to answer only from that project's info file, and to say so when the file has no answer.

**Live demo:** https://project-guide-bot.balaworkspace1.workers.dev

**Status:** live since 2026-12-29 on the free plan. On 2026-12-29, 16 of 17 accuracy checks passed. The other got no reply in time; the server now gives up on a silent model after 15 seconds, and that question was answered in all 5 repeats.

```html
<script src="https://project-guide-bot.balaworkspace1.workers.dev/widget.js" data-project="portfolio" defer></script>
```

## How it works

```
Any site ── widget.js ──> Cloudflare Worker ──> Workers AI (Gemma 4 26B)
                             │      │
             info file ──────┘      └── D1: daily limits, unanswered questions
```

- **Ready-made answers first.** Common questions are answered from the info file in the browser and never use the AI.
- **No vector database.** One project's facts fit in the prompt, so there is no retrieval step to get wrong. Search becomes worth adding when an info file outgrows the prompt.
- **Gaps are visible.** When the facts don't cover a question, the model marks its reply. The server removes the mark, offers a contact link and saves the question, so it's clear what to add next.
- **Built for a free plan.** There is a daily limit per visitor and one for everyone. If the AI is unavailable, ready-made answers keep working.
- **Little visitor data.** IP addresses are stored only as salted hashes. They and the salt are deleted when the first question of a later day arrives. Unanswered questions are removed after 90 days in the same way.

## Run it

Needs Node.js 22 or later.

```sh
npm install
npm run dev      # http://localhost:8787, no account needed, AI answers off
npm run check    # type check and tests
```

To try real AI answers, sign in to a free Cloudflare account. These calls count towards its daily free limit.

```sh
npx wrangler login
npm run dev:ai
npm run eval -- http://localhost:8787    # in a second terminal
```

The accuracy checks in `evals/` ask the real model questions in English, Hindi and Tamil. They include questions it must not answer, such as the price, and attempts to make it break its rules.

## Add a project

1. Copy `src/projects/expense-tracker.ts`, then change the facts, ready-made answers and allowed sites.
2. Add it to the list in `src/projects/index.ts`.
3. Run `npm run check`. It also checks the new file.
4. Add questions for it to `evals/cases.mjs`.

| Guide | `data-project` |
| --- | --- |
| Balamurugan's whole portfolio | `portfolio` |
| Multimodal RAG System | `multimodal-rag` |
| Expense Tracker | `expense-tracker` |

## Publish and maintain

```sh
npx wrangler deploy                                       # publish changes
npx wrangler d1 migrations apply DB --remote              # after adding a migration
npx wrangler d1 execute DB --remote --command "SELECT day, project, question FROM unanswered ORDER BY id DESC"
```

The last command lists the questions the guides could not answer.

## Limits worth knowing

- A prompt can't guarantee that a model never makes a mistake. The accuracy checks measure it, and the chat window warns visitors.
- The allowed-sites list stops other websites from embedding the guide. It doesn't stop scripts that fake the header; the daily limits cap what those can use.

Built by [Balamurugan S](https://balaworkspace.github.io/Balamurugan-portfolio-/). The info files use only what is public on his portfolio and in his repositories. The demo page uses the Figtree and Gabarito fonts under the licences in `public/fonts/`.
