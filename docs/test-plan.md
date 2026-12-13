# Test plan

This plan covers every level of testing in the project: what is automated, what is tested by hand, and how to record results.

> **How to use the manual part:** carry out each test case yourself and fill in the **Actual result**, **Pass/Fail** and **Date** columns with what really happened. Leave nothing pre-filled: the results are your evidence.

## 1. Test levels and tools

| Level | What it checks | Tool | Where | How to run | Count |
|---|---|---|---|---|---|
| Unit (backend) | Order rules and input validation, with no database | Vitest | `backend/tests/unit/` | `npm run test:unit --prefix backend` | 44 |
| Unit (frontend) | Cart maths, order status, validation, user roles | Vitest | `frontend/src/**/*.test.js` | `npm test --prefix frontend` | 26 |
| Integration | HTTP request → Express → services → real MongoDB, and WebSockets with several real clients | Vitest + Supertest + ws | `backend/tests/integration/` | `npm run test:integration --prefix backend` | 28 |
| System (end to end) | The whole running system in real browsers, several users at once | Playwright | `e2e/ordering.spec.js` | Start the system, then `npm run test:e2e` | 6 |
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

**Before you start:** reset to demo data. Open two different browsers (or one normal and one private window), because each window keeps its own login.

### Customer

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M01 | Browse menu as a guest | Open the site, not logged in | 10 dishes with photos; "Log in to order" buttons; header shows the free-delivery bar | | | |
| M02 | Filter and search | Click "Desserts", then type "naan" in search | Only desserts shown; then only Garlic Naan | | | |
| M03 | Register | Sign up with a new email, password 6+ characters | Account created, logged in as Customer, menu shown | | | |
| M04 | Registration errors | Sign up with a used email; with passwords that differ | Clear error message each time, no account created | | | |
| M05 | Add to cart | Add 2 × Garlic Naan and 1 × Beef Biryani | Cart badge shows 3; cart lists both with correct totals | | | |
| M06 | Change quantities | In the cart press + and −, then Remove | Totals update at once; removing the last item shows "Your cart is empty" | | | |
| M07 | Free delivery | Choose Delivery with a Rs 1,190 cart, then add dishes until Rs 3,000+ | Rs 150 fee and "Add Rs … more" hint; at Rs 3,000+ fee is Rs 0 and "You get free delivery" | | | |
| M08 | Checkout validation | Delivery with no address; phone "123" | Errors under the address and phone fields; order not sent | | | |

### Live updates (WebSockets)

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M09 | New order reaches kitchen | Window 1: kitchen board. Window 2: customer places an order | Order appears on the kitchen board within about a second, with a pop-up, and **without refreshing** | | | |
| M10 | Status reaches customer | Kitchen clicks Start preparing → Mark ready → Complete | Customer's "My orders" progress bar and badge change after each click, without refreshing | | | |
| M11 | Sold out goes live | Admin switches a dish's "Available" off | Customer's menu shows "Sold out" at once; a cart containing it shows "Remove the sold out dishes" | | | |
| M12 | Reconnect | With the kitchen board open, stop the API (Ctrl+C or stop the `api` container), place no orders, then start it again | Navbar shows "● Offline", then "● Live" again within a few seconds | | | |

### Security

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M13 | Wrong password | Log in with a wrong password | "Incorrect email or password"; no hint whether the email exists | | | |
| M14 | Customer blocked from staff pages | As a customer, type `#/kitchen` and `#/admin/menu` in the address bar | "Access denied" page | | | |
| M15 | Kitchen blocked from admin | As kitchen staff, open `#/admin/users` | "Access denied" | | | |
| M16 | Logged-out user | Log out, then open `#/orders` | Login page with "Please log in to continue." | | | |
| M17 | Role change applies at once | Admin changes a logged-in customer to Kitchen staff | That user is logged out with "Please log in again"; after logging in they see the kitchen board | | | |
| M18 | Too many failed logins | Enter a wrong password 21 times | "Too many attempts. Please try again later." | | | |
| M19 | Password not stored in plain text | In MongoDB Compass or `mongosh`, open the `users` collection | Only a `passwordHash` (starting `$2`), never the password | | | |

### API and database

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M20 | Health check | Open `/api/health` | `{"status":"ok"}` | | | |
| M21 | Public menu API | Open `/api/menu` | JSON list of dishes with `id`, `price`, `imageUrl` | | | |
| M22 | Protected API | Open `/api/orders` in a browser (no token) | 401 with `{"message":"Please log in again"}` | | | |
| M23 | Data survives restart | Place an order, restart the API (and in Docker the containers), log in again | The order is still in "My orders" | | | |

### Distributed (several computers)

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M24 | Containers start | `docker compose up -d`, then `docker compose ps` | frontend, api and mongo are all "Up", and api and mongo are "healthy" | | | |
| M25 | Second computer | On another computer or phone on the same Wi-Fi, open `http://<host IP>:8080` (find the IP with `ipconfig`) | Site loads; can log in | | | |
| M26 | Live updates across computers | Kitchen board on computer 1; customer orders from computer 2 (or a phone) | Order appears on computer 1 without refreshing | | | |

### Admin (CRUD)

| ID | Test | Steps | Expected result | Actual result | Pass/Fail | Date |
|---|---|---|---|---|---|---|
| M27 | Menu item CRUD with photo | Add a dish with an uploaded photo; edit its price; delete it | Each change shows at once on the menu page (also in another window) | | | |
| M28 | Category CRUD | Add "Soups", rename it "Broths", delete it; try to delete "Mains" | Works; deleting a category that has dishes shows "Move or delete the dishes in this category first" | | | |
| M29 | User CRUD | Add a kitchen account, change its role, delete it; try to change your own role | Works; your own role selector is disabled | | | |
| M30 | Feedback | As a guest send 4★ feedback; as admin open Feedback, then delete it | Appears on the admin page live with a pop-up; average rating shown; deleted when asked | | | |

## 5. Entry and exit criteria

- **Start testing when:** the pipeline is green and the demo data has been reset.
- **Finished when:** all automated tests pass, every manual case has a result, and every Fail has either been fixed and retested or is listed as a known issue.

## 6. Defect log

Record anything that fails here, then fix it and retest.

| # | Test ID | What went wrong | Severity (high/medium/low) | Fixed in commit | Retest result |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
