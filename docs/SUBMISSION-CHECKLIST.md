# Submission checklist – LHPK6019 Full-Stack Development (Assessment 2)

Checked against the assessment brief (pages 3–9). **[x]** = done and verified on 13 Dec 2026. **[ ]** = still to do.

## 0. Before anything else

- [ ] **Deadline:** the brief's deadline was **Fri 11 Dec 2026, 15:00 PKT**. Speak to Sir Zargham about late submission or extenuating circumstances.

## 1. Technical requirements (brief page 4)

- [x] Topic from the list: **Restaurant / Takeaway Ordering System**
- [x] At least 1 frontend built with HTML, CSS and JavaScript using **React** (`frontend/`)
- [x] At least 1 **Node.js** backend server (`backend/`, Express)
- [x] Database is **MongoDB** (no other database), data passed to the client through a **web-service API** (REST, `/api/...`)
- [x] No other server or language used: every server is Node.js (frontend web server and API) and the database is MongoDB (nginx was replaced on 14 Dec 2026)
- [x] **WebSockets** give live communication between clients (orders, menu, feedback; `backend/src/realtime/RealtimeServer.js`)
- [x] **Interactive** with keyboard and mouse
- [x] **Distributed**: 3 containers (frontend, api, mongo) with Docker Compose
  - [x] Containers build and run (tested on this PC and in the CI pipeline)
  - [x] Opened from a second machine on the network (M25–M26, 15 Dec 2026: client in a separate Docker container). Optional: also try it on your phone
- [x] **Security**: registration and login, bcrypt password hashes, JWT, role checks, rate limiting, server-side validation
- [x] **CRUD on 3+ entities**: menu items, categories and users (full CRUD); orders and feedback (partial)

## 2. Documentation and DevOps evidence (brief page 5)

- [x] Component architecture: `docs/architecture.md` (8 diagrams)
- [x] Code repository: https://github.com/AmanShahbaz/restaurant-ordering-system (**public**)
- [x] Unit tests: 55 backend + 48 frontend, all passing
- [x] Integration tests: 39 (real MongoDB and WebSockets), all passing
- [x] System tests: 13 Playwright browser tests, all passing (also in CI against Docker)
- [x] Manual test plan with results: `docs/test-plan.md`, 28 of 30 cases done, screenshots in `docs/test-evidence/`
  - [x] M25–M26 filled in (second machine = separate container)
  - [x] Defect **D1** (guest menu page didn't update live): fixed and retested on 14 Dec 2026
- [ ] **User acceptance testing (UAT)** with real people, using the kit in `docs/uat/`
  - [ ] 5 or more participants, each with a signed consent form
  - [ ] Tasks timed and notes taken (`docs/uat/tasks.md`)
  - [ ] Questionnaires collected; scores entered in `docs/uat/responses.csv`; `node scripts/sus-score.mjs docs/uat/responses.csv` run
  - [ ] `docs/uat/results.md` filled in, including changes made because of UAT
- [x] Static code analysis metrics: `docs/code-metrics.md` (0 lint problems, coverage 94% backend and 86% frontend logic), produced on every pipeline run
- [x] CI/CD pipeline: `.github/workflows/ci-cd.yml`, 5 jobs, latest run green

## 3. Repository (D2)

- [x] All code and tests are on GitHub; `node_modules` is not included
- [x] GitHub profile name set to your real name (Aman Shahbaz)
- [x] Repository visible to the marker (public)
- [x] Personal GitHub repository used, as instructed by Sir Zargham
- [ ] Replace the **example contact details** (phone, WhatsApp, Instagram, email, address) in `frontend/src/config.js`, then commit and push
- [ ] Keep making small commits with clear messages for every further change

## 4. Report (D1): one PDF, at most 2,000 words

Start from `Spice-Route-Report-Framework.docx` (in your Sir Zargham folder).

- [ ] First page: **GitHub link** and **YouTube link** (both working)
- [ ] Requirements (~400 words): target users, benefits over existing systems, planned and prioritised functionality per user type
- [ ] Design (~500 words): architecture (component diagram), data and code structures (class diagrams), design practices with real examples, why they fit
- [ ] Testing (~400 words): unit, integration and system tests with real code samples explained; which were manual and which automated; **usability testing** (participants, protocol, results, changes, ethics)
- [ ] DevOps (~400 words): pipeline code explained, how it was used, development environment
- [ ] Evaluation (~300 words): what worked and what didn't, delivered versus planned, usefulness of the techniques and technologies, lessons learned
- [ ] Screenshots, sketches and UML diagrams included
- [ ] Written in your own words (the brief allows AI only for structure and language suggestions)
- [ ] Word count at most 2,000
- [ ] References added and checked
- [ ] Exported to **PDF**

## 5. Video (D3)

- [ ] **4 minutes or less** (only the first 4 minutes are marked)
- [ ] Shows the screen, narrated in **your own voice** (no computer-generated speech)
- [ ] Shows the main functionality working: customer orders, kitchen updates live, admin CRUD
- [ ] Shows the **tests running** (`npm test`, `npm run test:e2e`)
- [ ] Shows the **CI/CD pipeline running** (GitHub → Actions)
- [ ] Uploaded to YouTube as **Unlisted**, and stays available for 2 months
- [ ] Only one video

Before recording: `docker compose down -v`, then `docker compose up -d` (clean demo data).

## 6. Academic integrity

- [ ] Generative-AI declaration completed on the brief's form (see `docs/AI-USE.md` for what AI did in this project)
- [ ] AI-generated parts mentioned honestly in the report
- [ ] You can explain every part of the code if asked

## 7. Submitting

- [ ] Report PDF uploaded to the DLE
- [ ] Downloaded it again from the DLE and checked that it opens and both links work
- [ ] Confirmation email received (no email = not submitted)
