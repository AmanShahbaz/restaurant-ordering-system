# Record of generative AI use

A factual list of what a generative AI tool (Claude, made by Anthropic, used through the Claude desktop app) did in this project. Its purpose is to help with an honest declaration under the brief's "Acceptable levels of AI use" table.

> **The student must read and complete this.** The brief allows **assisted** use only, and says AI-generated code must not be submitted as the student's own (A7) and that students must write, test and debug their own code (A8). Much of the work below goes beyond that. Discuss with the module leader before submitting.

## Starting point

The project zip given to the AI already contained the **React frontend** (pages, components, contexts, mock API, unit tests for `utils` and `models`), the frontend Dockerfile and a frontend CI workflow. It had no backend, database, WebSocket server, integration tests, system tests or full pipeline.

## What the AI did

Dates are from the commit history and the session.

| Date | Work | Kind of use |
|---|---|---|
| 8 Dec 2026 | Wrote the whole **Node.js backend**: Express API, Mongoose models, services, validation, JWT login, role checks, error handling, WebSocket server (`RealtimeServer`), demo seed data | Code generation |
| 8 Dec 2026 | Wrote backend **unit and integration tests** and the **Playwright system tests** | Code and test generation |
| 8 Dec 2026 | Changed the frontend: real API mode, Vite/nginx proxy, session expiry and logout, reconnect handling, live price sync in the cart, **Users** admin page, kitchen reject button and delivery details | Code generation |
| 8 Dec 2026 | Wrote `docker-compose.yml` (3 containers with health checks), backend Dockerfile, nginx proxy config, and the **GitHub Actions CI/CD** workflow | Code generation |
| 13 Dec 2026 | Added the free-delivery header and rule, the footer, the **Contact us** and **Feedback** pages, the admin **Feedback** page, dish photos (free Unsplash images) and **photo upload**, and upgraded Mongoose for a security fix | Code generation |
| 13 Dec 2026 | Installed WSL, Git and GitHub CLI on the student's PC (with their approval), ran Docker, created the GitHub repository and pushed the code | Technical setup |
| 13 Dec 2026 | Added coverage and the code-metrics report (`scripts/code-metrics.mjs`), and refactored `httpApi.request` | Code generation (A9 testing support) |
| 13 Dec 2026 | Wrote `docs/architecture.md` (diagrams and design practices), `docs/test-plan.md` and the UAT kit in `docs/uat/` | Documentation and architecture (A2, A3, A9) |
| 13 Dec 2026 | Built a Word **report framework** (headings, word budgets, evidence: screenshots, diagrams, code excerpts, metrics). The paragraphs were left for the student to write | Structure (A2) |
| 13 Dec 2026 | **Carried out the 30 manual test cases** in `docs/test-plan.md` by controlling Microsoft Edge with Playwright, recorded the observed results and screenshots (`docs/test-evidence/`), and logged defect D1 | Testing (A9) |
| 14 Dec 2026 | Added the admin **sales dashboard** (statistics API using MongoDB aggregation, charts, order history), the centred responsive navbar with a **Categories** menu, clickable dishes with a **details pop-up** and quantity picker, the Burgers, Pizza and Sandwiches demo categories (free Unsplash photos), and fixed defect D1; wrote their tests | Code generation |
| 14 Dec 2026 | Added **print the bill** (receipt preview and print-only view) to My orders, the kitchen board and the dashboard's order history, with tests | Code generation |
| 14 Dec 2026 | Added **payment methods** at checkout (cash, card on delivery, and demo online/card payment with no real money), payment status on orders, kitchen tickets, bills and the dashboard; fixed the phone layout of two-column pages; with tests | Code generation |
| 14 Dec 2026 | Replaced nginx with a Node.js web server (`frontend/web-server/`) so that only Node.js servers and MongoDB are used, with tests | Code generation |
| 15 Dec 2026 | Re-ran all automated tests (155 passed) and **carried out manual tests M25–M26** using a client in a separate Docker container as the second machine; drafted the full report text and appendices | Testing (A9), report drafting |
| Throughout | Explained how to run and use the system, and explained errors | Guidance (A8) |

## What the AI did **not** do

- It did not record the video.
- It did not run user acceptance testing or produce any results for `docs/uat/results.md`. Those must come from real sessions with real people.
- It did not test with a real phone; M25–M26 used a separate container as the second machine.
- It did not sign in to GitHub; the student approved the sign-in.

## To complete (student)

- [ ] Tick the right categories on the brief's AI-use form, and describe the use in your own words.
- [ ] Mention in the report which parts were AI-generated.
- [ ] Make sure you can explain every part of the code you submit.
