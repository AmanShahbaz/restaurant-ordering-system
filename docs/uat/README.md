# User acceptance testing (UAT) kit

Everything you need to run usability and acceptance testing with real people. The brief asks for: **how many users took part, the protocol followed, the results, whether the system was changed, and whether University ethical requirements were followed.**

| File | Use it for |
|---|---|
| `README.md` (this file) | The protocol: what to do, step by step |
| [`consent-form.md`](consent-form.md) | Information sheet and consent form: each participant signs one before starting |
| [`tasks.md`](tasks.md) | Task sheet handed to each participant |
| [`questionnaire.md`](questionnaire.md) | Questions after the tasks (includes the standard System Usability Scale) |
| [`results.md`](results.md) | Where you record what actually happened |
| [`responses.csv`](responses.csv) | Questionnaire scores, one row per participant |
| `../../scripts/sus-score.mjs` | Works out each participant's SUS score and the average from `responses.csv` |

> Record only what really happened. Never invent participants, times or scores.

## Protocol

### Participants
- **Aim for 5 or more people.** Five users usually find most usability problems.
- Mix the roles: for example 3 people as **customers** and 2 as **kitchen staff or admin**.
- Use adults (18+) who agree to take part, such as classmates, friends or family. Do not use anyone who is vulnerable.
- Keep them **anonymous** in your records: call them P1, P2, P3 and so on. Do not record names next to results.

### Ethics (University requirements)
- Give each person the **information sheet** and get the **consent form** signed (or ticked) **before** they start.
- Tell them they can stop at any time without giving a reason, and that you are testing the **system, not them**.
- Collect no personal data apart from the signed consent form. Participants use demo accounts or invented details, not their real address or phone number.
- If you record the screen, ask first (it's on the consent form), and only record the screen, not faces.
- Store consent forms separately from results, and delete recordings after marking.
- Check your module's own ethics guidance or ask Sir Zargham whether this low-risk testing needs any extra approval.

### Setup (before each session)
1. Reset the data: `npm run db:reset` (or `docker compose down -v` then `docker compose up -d`).
2. Open the site on the test computer. For kitchen or admin participants, log in for them in a second browser window.
3. Have ready: a printed task sheet, the questionnaire, a timer (your phone), and `results.md` open for notes.

### During the session (about 15–20 minutes per person)
1. **Welcome (1 min):** read the introduction at the top of the task sheet.
2. **Consent (2 min):** information sheet and consent form.
3. **Tasks (10 min):** give the task sheet. Ask them to **think aloud**: say what they are looking for and what confuses them.
   - **Don't help** unless they are completely stuck for 2 minutes. If you help, write it down; that task counts as "completed with help".
   - For each task note: completed / completed with help / not completed, the time taken, the number of errors (wrong clicks, error messages), and anything they say.
4. **Questionnaire (3–5 min):** they fill it in on their own.
5. **Short interview (2 min):** "What did you like most? What was most annoying? Is there anything you expected but couldn't find?"
6. Thank them.

### After all sessions
1. Enter the questionnaire scores into `responses.csv` and run:
   ```powershell
   node scripts/sus-score.mjs docs/uat/responses.csv
   ```
   A SUS score above **68** is above average; above **80** is good.
2. Fill in the summary tables in `results.md`: completion rate per task, average time, SUS scores and the most common problems.
3. **Decide on changes:** list each problem, how serious it is, and what you changed in the system (with the commit). If possible, retest the changed parts with 1–2 people.
4. Use these real figures in your report's testing section.
