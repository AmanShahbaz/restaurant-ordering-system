# Test plan

This plan covers every level of testing in the project: what is automated, what is tested by hand, and how to record results.

> **How to use the manual part:** carry out each test case yourself and fill in the **Actual result**, **Pass/Fail** and **Date** columns with what really happened. Leave nothing pre-filled: the results are your evidence.

## 1. Test levels and tools

| Level | What it checks | Tool | Where | How to run | Count |
|---|---|---|---|---|---|
| Unit (backend) | Order rules, input validation and sales-date helpers, with no database | Vitest | `backend/tests/unit/` | `npm run test:unit --prefix backend` | 55 |
| Unit (frontend) | Cart maths, order status, validation, user roles, menu filtering, chart axes, hash router, payment, bill; plus the frontend web server (with a fake API) | Vitest | `frontend/src/**/*.test.js` | `npm test --prefix frontend` | 48 |
| Integration | HTTP request → Express → services → real MongoDB (including sales statistics), and WebSockets with several real clients | Vitest + Supertest + ws | `backend/tests/integration/` | `npm run test:integration --prefix backend` | 39 |
| System (end to end) | The whole running system in real browsers, several users at once | Playwright | `e2e/ordering.spec.js` | Start the system, then `npm run test:e2e` | 13 |
| Static analysis | Lint errors, complexity, coverage | ESLint + Vitest coverage | `scripts/code-metrics.mjs` | `npm run test:coverage && npm run metrics` | – |
| Manual system tests | Things best judged by a person: layout, multi-computer use, error messages | Browser | This document, section 4 | By hand | 30 |
| User acceptance (UAT) | Whether real users can do real tasks | Volunteers | `docs/uat/` | By hand | – |

All automated tests run in the CI/CD pipeline on every push (`.github/workflows/ci-cd.yml`).

## 2. Test environment

| Item | Value |
|---|---|
| Option A | `npm run dev` → http://localhost:5173 (MongoDB on this PC) |
| Option B | `docker compose up -d` → http://localhost:8080 |
| Browsers | Microsoft Edge and Google Chrome (latest), plus one phone browser |
| Data | Start from demo data: `npm run db:reset` (option A) or `docker compose down -v` then `up -d` (option B) |
| Accounts | customer@demo.com / customer123, kitchen@demo.com / kitchen123, admin@demo.com / admin123 |

## 3. Requirements traceability

| ID | Requirement (from the brief) | Automated tests | Manual cases |
|---|---|---|---|
| R1 | React frontend, dynamic and interactive | e2e (all) | M01–M08 |
| R2 | Node.js backend with web-service API | integration `api.test.js` | M20–M22 |
| R3 | MongoDB stores the data | integration (all, real MongoDB) | M23 |
| R4 | WebSockets between multiple clients | integration `realtime.test.js`; e2e 1, 2, 5 | M09–M12 |
| R5 | Distributed, runs on several computers | e2e in CI against Docker Compose | M24–M26 |
| R6 | Security: registration and login | integration "authentication", "role permissions"; unit validation | M13–M19 |
| R7 | CRUD on at least 3 entities (menu items, categories, users; also orders, feedback) | integration "category and menu CRUD", "user management", "feedback" | M05, M06, M27–M30 |

## 4. Manual test cases

**Test run, 13 Dec 2026:** all cases were carried out on the Docker version (http://localhost:8080) by **Claude (AI) controlling Microsoft Edge with Playwright**, following each step as written and recording what actually happened. Screenshots are in [test-evidence/](test-evidence/). Result: **26 Pass, 1 Pass after correcting the test step (M02), 1 Partial with a defect logged (M27)**. M25–M26 (second machine) were run on 15 Dec 2026 using a client in a separate Docker container as the second computer: **both Pass**. In total: **28 Pass, 1 Pass after correcting the step, 1 Partial (defect D1, since fixed and retested)**.

**Update, 14 Dec 2026:** defect D1 was fixed and retested (see the defect log). The demo menu now has 16 dishes in 7 categories (Burgers, Pizza and Sandwiches were added), so M01 and M21 would now show 16 dishes.

**Before you start:** reset to demo data. Open two different browsers (or one normal and one private window), because each window keeps its own login.

### Customer

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M01 | Browse menu as a guest | Open the site, not logged in | 10 dishes with photos; "Log in to order" buttons; header shows the free-delivery bar | 10 dishes shown, 10 photos loaded, 9 "Log in to order" buttons (+1 "Sold out": Kheer), header bar: "🛵 Free delivery on orders of Rs 3,000 or more!" [evidence](test-evidence/M01.jpg) | Pass | 13 Dec 2026 |
| M02 | Filter and search | Click "Desserts"; then click "All" and type "naan" in search | Only desserts shown; then only Garlic Naan | As first written (Desserts still selected, then "naan"): "No dishes match your search." because category and search filters combine; the expected result assumed they did not (test-plan defect T1). Desserts filter: Gulab Jamun (2 pcs), Kheer. Corrected step ("All", then "naan"): only Garlic Naan [evidence](test-evidence/M02.jpg) | Pass after correcting the test step | 13 Dec 2026 |
| M03 | Register | Sign up with a new email, password 6+ characters | Account created, logged in as Customer, menu shown | Account created; landed on #/menu; navbar shows "Manual Tester (Customer)" [evidence](test-evidence/M03.jpg) | Pass | 13 Dec 2026 |
| M04 | Registration errors | Sign up with a used email; with passwords that differ | Clear error message each time, no account created | Used email: "An account with this email already exists"; Different passwords: "Passwords do not match"; still on #/register [evidence](test-evidence/M04.jpg) | Pass | 13 Dec 2026 |
| M05 | Add to cart | Add 2 × Garlic Naan and 1 × Beef Biryani | Cart badge shows 3; cart lists both with correct totals | Cart badge "3"; rows: Garlic Naan Rs 120 2 + Rs 240 Remove / Beef Biryani Rs 950 1 + Rs 950 Remove; subtotal Rs 1,190 [evidence](test-evidence/M05.jpg) | Pass | 13 Dec 2026 |
| M06 | Change quantities | In the cart press + and −, then Remove | Totals update at once; removing the last item shows "Your cart is empty" | + → subtotal Rs 240; − → Rs 120; Remove → "Your cart is empty" [evidence](test-evidence/M06.jpg) | Pass | 13 Dec 2026 |
| M07 | Free delivery | Choose Delivery with a Rs 1,190 cart, then add dishes until Rs 3,000+ | Rs 150 fee and "Add Rs … more" hint; at Rs 3,000+ fee is Rs 0 and "You get free delivery" | Rs 1,190 delivery: fee Rs 150, hint "Add Rs 1,810 more for free delivery 🛵"; After raising Beef Biryani to 3 (subtotal Rs 3,090): fee Rs 0, hint "🎉 You get free delivery!" [evidence](test-evidence/M07.jpg) | Pass | 13 Dec 2026 |
| M08 | Checkout validation | Delivery with no address; phone "123" | Errors under the address and phone fields; order not sent | Errors shown: "Enter a delivery address / Enter a valid phone number"; stayed on #/cart [evidence](test-evidence/M08.jpg) | Pass | 13 Dec 2026 |

### Live updates (WebSockets)

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M09 | New order reaches kitchen | Window 1: kitchen board. Window 2: customer places an order | Order appears on the kitchen board within about a second, with a pop-up, and **without refreshing** | Order #1001 appeared on the kitchen board 148 ms after clicking "Place order"; page not reloaded (same URL, no navigation); ticket: "#1001 🛵 Delivery Manual Tester · 07:08 pm 📍 12 Mall Road, Lahore 📞 03001234567 2× Garlic Naan 1× Beef Biryani Start p…"; pop-up: "Welcome back, Kamran Kitchen! / New order #1001 from Manual Tester" [evidence](test-evidence/M09.jpg) | Pass | 13 Dec 2026 |
| M10 | Status reaches customer | Kitchen clicks Start preparing → Mark ready → Complete | Customer's "My orders" progress bar and badge change after each click, without refreshing | "Start preparing" → customer badge "Preparing", progress 33% (75 ms); "Mark ready" → customer badge "Ready", progress 67% (90 ms); "Complete" → order moved to "Past orders" as Completed (69 ms); customer page never reloaded [evidence](test-evidence/M10.jpg) | Pass | 13 Dec 2026 |
| M11 | Sold out goes live | Admin switches a dish's "Available" off | Customer's menu shows "Sold out" at once; a cart containing it shows "Remove the sold out dishes" | Admin switched Dahi Bhalla off: customer's open cart showed "Sold out" + "Remove the sold out dishes to continue." after 28 ms, Place order disabled: true; menu page shows "Sold out" [evidence](test-evidence/M11.jpg) | Pass | 13 Dec 2026 |
| M12 | Reconnect | With the kitchen board open, stop the API (Ctrl+C or stop the `api` container), place no orders, then start it again | Navbar shows "● Offline", then "● Live" again within a few seconds | API container stopped → kitchen navbar showed "● Offline" after 4 ms; API container started → "● Live" again after 2 s, without refreshing the page [evidence](test-evidence/M12.jpg) | Pass | 13 Dec 2026 |

### Security

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M13 | Wrong password | Log in with a wrong password | "Incorrect email or password"; no hint whether the email exists | Wrong password: "Incorrect email or password"; unknown email: "Incorrect email or password" (same message, so no hint whether an email exists) [evidence](test-evidence/M13.jpg) | Pass | 13 Dec 2026 |
| M14 | Customer blocked from staff pages | As a customer, type `#/kitchen` and `#/admin/menu` in the address bar | "Access denied" page | #/kitchen → "Access denied"; #/admin/menu → "Access denied" [evidence](test-evidence/M14.jpg) | Pass | 13 Dec 2026 |
| M15 | Kitchen blocked from admin | As kitchen staff, open `#/admin/users` | "Access denied" | Kitchen staff opening #/admin/users → "Access denied" [evidence](test-evidence/M15.jpg) | Pass | 13 Dec 2026 |
| M16 | Logged-out user | Log out, then open `#/orders` | Login page with "Please log in to continue." | After logging out, #/orders shows the login form (true) with "Please log in to continue." [evidence](test-evidence/M16.jpg) | Pass | 13 Dec 2026 |
| M17 | Role change applies at once | Admin changes a logged-in customer to Kitchen staff | That user is logged out with "Please log in again"; after logging in they see the kitchen board | Admin changed the test customer to Kitchen staff → their browser showed "Please log in again" and logged out after 35 ms; Logged in again → taken straight to the Kitchen board [evidence](test-evidence/M17.jpg) | Pass | 13 Dec 2026 |
| M18 | Too many failed logins | Enter a wrong password 21 times | "Too many attempts. Please try again later." | Blocked on the 21st wrong password with "Too many attempts. Please try again later." (limit: 20 failed attempts per 15 minutes). Note: logins from that computer stay blocked for 15 minutes, or until the API restarts [evidence](test-evidence/M18.jpg) | Pass | 13 Dec 2026 |
| M19 | Password not stored in plain text | In MongoDB Compass or `mongosh`, open the `users` collection | Only a `passwordHash` (starting `$2`), never the password | users document fields: _id, name, email, passwordHash, role, createdAt, updatedAt, __v; passwordHash starts "$2b$10$…" (bcrypt); no password field | Pass | 13 Dec 2026 |

### API and database

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M20 | Health check | Open `/api/health` | `{"status":"ok"}` | /api/health → {"status":"ok"} | Pass | 13 Dec 2026 |
| M21 | Public menu API | Open `/api/menu` | JSON list of dishes with `id`, `price`, `imageUrl` | /api/menu → JSON array of 10 dishes; first: id 6b1ea66ebbed7cb99f355980, price 350, imageUrl /images/dishes/chicken-samosa.jpg; no _id field: true | Pass | 13 Dec 2026 |
| M22 | Protected API | Open `/api/orders` in a browser (no token) | 401 with `{"message":"Please log in again"}` | /api/orders without a token → HTTP 401 {"message":"Please log in again"} | Pass | 13 Dec 2026 |
| M23 | Data survives restart | Place an order, restart the API (and in Docker the containers), log in again | The order is still in "My orders" | Restarted the API container; logged in again; order #1001 is still listed under "Past orders" (Completed) [evidence](test-evidence/M23.jpg) | Pass | 13 Dec 2026 |

### Distributed (several computers)

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M24 | Containers start | `docker compose up -d`, then `docker compose ps` | frontend, api and mongo are all "Up", and api and mongo are "healthy" | docker compose ps: api=Up 10 seconds (healthy); frontend=Up 2 minutes; mongo=Up 2 minutes (healthy) | Pass | 13 Dec 2026 |
| M25 | Second computer | On another computer or phone on the same Wi-Fi, open `http://<host IP>:8080` (find the IP with `ipconfig`) | Site loads; can log in | Second machine: a client in a separate Docker container (host 505470edb5c9, address 172.17.0.2) opened http://172.20.10.2:8080, this PC's Wi-Fi address: page HTTP 200 (the React app); logged in as Sara Customer (HTTP 200). A phone was not used. | Pass | 15 Dec 2026 |
| M26 | Live updates across computers | Kitchen board on computer 1; customer orders from computer 2 (or a phone) | Order appears on computer 1 without refreshing | Kitchen board open in Edge on this PC through http://172.20.10.2:8080. The second-machine client placed order #1005 (2× Zinger Burger, note "Sent from the second computer"); it appeared on the kitchen board without reloading, about 5 s after the container was started (this includes the container start-up) [evidence](test-evidence/M26.jpg) | Pass | 15 Dec 2026 |

### Admin (CRUD)

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M27 | Menu item CRUD with photo | Add a dish with an uploaded photo; edit its price; delete it | Each change shows at once on the menu page (also in another window) | Created "Mango Lassi (test)" Rs 300 with an uploaded photo (/api/images/6b1ea76d643fd763bba8eb62); it appeared at once in a logged-in customer's menu window; A logged-out (guest) menu window did NOT update by itself (not shown after 3 s); it showed the dish only after a page refresh (shown); Edited the price to Rs 320 → the logged-in window updated live; Deleted → it disappeared from the logged-in window; the uploaded photo now returns HTTP 404 [evidence](test-evidence/M27.jpg) | Partial (defect D1) | 13 Dec 2026 |
| M28 | Category CRUD | Add "Soups", rename it "Broths", delete it; try to delete "Mains" | Works; deleting a category that has dishes shows "Move or delete the dishes in this category first" | Added "Soups", renamed it to "Broths", then deleted it; Deleting "Mains" (it has dishes) → "Move or delete the dishes in this category first" and it was not deleted [evidence](test-evidence/M28.jpg) | Pass | 13 Dec 2026 |
| M29 | User CRUD | Add a kitchen account, change its role, delete it; try to change your own role | Works; your own role selector is disabled | Added "Test Cook" as staff, changed the role to admin, then deleted the account; own role selector disabled: true; own Delete button shown: false [evidence](test-evidence/M29.jpg) | Pass | 13 Dec 2026 |
| M30 | Feedback | As a guest send 4★ feedback; as admin open Feedback, then delete it | Appears on the admin page live with a pop-up; average rating shown; deleted when asked | A guest sent 4★ feedback → it appeared on the admin page live with the pop-up "New 4★ feedback from Guest Tester"; summary "Average 4.0 ★ from 1 review"; deleted on request [evidence](test-evidence/M30.jpg) | Pass | 13 Dec 2026 |

## 5. Entry and exit criteria

- **Start testing when:** the pipeline is green and the demo data has been reset.
- **Finished when:** all automated tests pass, every manual case has a result, and every Fail has either been fixed and retested or is listed as a known issue.

## 6. Defect log

Record anything that fails here, then fix it and retest.

| # | Test ID | What went wrong | Severity (high/medium/low) | Fixed in commit | Retest result |
|---|---|---|---|---|---|
| D1 | M27 | A menu page open in a **logged-out** (guest) browser does not update live when the admin changes the menu; it needs a refresh. Logged-in users do get the update. Cause: the browser only opens a WebSocket after login, and the server only accepts logged-in connections. | Fixed 14 Dec 2026: the server now accepts WebSocket connections without a token as "guest" (menu events only, never orders), and the browser always connects | Retested 14 Dec 2026: Pass (integration test "lets visitors who are not logged in receive menu changes, but no orders"; browser test "a visitor who is not logged in sees menu changes live") |
| T1 | M02 | Defect in the **test case**, not the system: the steps kept "Desserts" selected while searching for "naan", but the filters combine, so "No dishes match your search." is correct behaviour. Step corrected to click "All" first. | Low | test plan updated | Pass |
