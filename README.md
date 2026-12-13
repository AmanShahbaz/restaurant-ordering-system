# Spice Route – Restaurant / Takeaway Ordering System

LHPK6019 Full-Stack Development project: a React frontend, a Node.js (Express) API with a WebSocket server, and a MongoDB database. Only JavaScript (Node.js) servers and MongoDB are used.

```
Browser ──HTTP /api──┐                    ┌── REST API ────┐
(React)              ├─ Node.js web ────► │    Node.js     ├──► MongoDB
                     │  server / Vite     │      API       │
Browser ──WS /ws─────┘                    └── WebSockets ──┘
```

## Run it

**Option A – Node.js** (needs Node.js 22 or later, and MongoDB running on this computer)

```bash
npm run setup        # first time only: installs everything
npm run dev          # starts the API and the website
```

Open http://localhost:5173

**Option B – Docker** (needs Docker Desktop to be running)

```bash
docker compose up --build
```

Open http://localhost:8080. Other computers on the same network can use `http://<your IP address>:8080`.

Demo accounts and a menu are added the first time it starts:

| Role     | Email             | Password    | Can do |
|----------|-------------------|-------------|--------|
| Customer | customer@demo.com | customer123 | Browse the menu, order, track orders live, cancel a placed order |
| Kitchen  | kitchen@demo.com  | kitchen123  | Move orders placed → preparing → ready → completed, reject a placed order |
| Admin    | admin@demo.com    | admin123    | Everything the kitchen can do, plus the **sales dashboard**, and managing the menu (with photos), categories, users and feedback |

Anyone can read the **Contact us** page and send **Feedback** (links in the footer).
Delivery is free on orders of Rs 3,000 or more; below that it costs Rs 150.
The phone number, WhatsApp, Instagram, email and address are **examples** – change them in `frontend/src/config.js`.
Dish photos are free Unsplash photos (see `frontend/public/images/dishes/CREDITS.md`); admins can upload their own.

**Seeing the live updates:** log in as the customer in one tab and as the kitchen in another (each tab has its own login), then place an order.

`npm run db:reset` deletes **all** data in the database used by option A and puts the demo data back.
`npm run db:add-demo-menu` adds any demo categories and dishes an older database is missing (for example Burgers, Pizza and Sandwiches) without deleting anything.

**What's on the site:** customers browse the menu by category (navbar **Categories** menu or the chips above the dishes), click any dish for its details, choose a quantity and add it to the cart. At checkout customers choose a **payment method**: cash or card on delivery/at pickup (marked paid when the order is completed), or online / card payment (a clearly labelled **demo**: no card details are collected and no money is taken; the order is marked paid with a `DEMO-…` reference and refunded if cancelled; see `backend/src/services/paymentService.js` to connect a real provider). Customers, the kitchen and admins can open and **print the bill** of any order (receipt-sized; only the bill is printed, or saved as PDF). Admins land on the **Sales dashboard** (today's and this month's sales, total orders, best sellers, daily and monthly charts, recent orders and a searchable order history), calculated live from the orders in MongoDB.

## Tests and code quality

| Command | What it runs | Needs |
|---------|--------------|-------|
| `npm test` | Backend unit + integration tests, frontend unit tests | MongoDB |
| `npm run test:coverage --prefix backend` | Backend tests with a coverage report | MongoDB |
| `npm run test:e2e` | System tests in a real browser (Playwright, uses Microsoft Edge) | The system running (`npm run dev`) |
| `npm run lint` | Static code analysis (ESLint) | – |

Integration tests use their own database (`spice_route_test`). System tests use the running system, so they leave a few test customers and orders behind.
To use another browser or address, set `E2E_BROWSER` (e.g. `chrome`) and `E2E_URL`.

## Documentation

| File | Contents |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Component, deployment and class diagrams; data model; design practices |
| [docs/test-plan.md](docs/test-plan.md) | Test levels, traceability and manual test cases |
| [docs/uat/](docs/uat/README.md) | User acceptance testing protocol, consent form, tasks, questionnaire, results template |
| [docs/code-metrics.md](docs/code-metrics.md) | Code size, complexity, lint and coverage (regenerate with `npm run test:coverage && npm run metrics`) |
| [docs/AI-USE.md](docs/AI-USE.md) | Record of generative AI use |
| [docs/SUBMISSION-CHECKLIST.md](docs/SUBMISSION-CHECKLIST.md) | What is done and what is left before submitting |

## CI/CD

`.github/workflows/ci-cd.yml` runs on every push:

1. **backend** – lint, then unit and integration tests against a MongoDB container
2. **frontend** – lint, unit tests with coverage, production build
3. **code-metrics** – coverage for both parts and the metrics table, shown on the run's Summary page and downloadable
4. **system-test** – starts all containers with Docker Compose and runs the browser tests
5. **publish-images** – only on `main`, and only if everything passed: pushes the Docker images to GitHub Container Registry

## Folder structure

```
backend/src
├── server.js        # entry point: connects to MongoDB, starts HTTP + WebSocket
├── app.js           # builds the Express app
├── routes/          # URLs and permissions; no business logic
├── services/        # business logic
├── models/          # Mongoose schemas: User, Category, MenuItem, Order, Counter, Feedback, Image
├── middleware/      # login and role checks, error handling
├── realtime/        # RealtimeServer class (WebSockets)
├── events.js        # event emitter linking services to WebSockets
├── errors.js        # AppError and its subclasses
├── utils/           # order rules and input validation
└── seed.js          # demo data
backend/tests        # unit/ and integration/
frontend/src
├── pages/           # one component per page
├── components/      # shared UI parts
├── context/         # login, cart and pop-up messages (React Context)
├── hooks/           # useHashRoute, useRealtime
├── services/        # REST client, WebSocket client, mock versions of both
├── models/User.js   # User → Customer / Staff → Admin
└── utils/           # cart, order status, validation (+ tests)
e2e/                 # system tests
```

## REST API

Logged-in requests send `Authorization: Bearer <token>`. Errors return `{ "message": "..." }`.

| Method | Path | Who | Body / returns |
|--------|------|-----|----------------|
| GET | /api/health | public | `{status}` |
| POST | /api/auth/register | public | `{name,email,password}` → `{token,user}` |
| POST | /api/auth/login | public | `{email,password}` → `{token,user}` |
| GET | /api/categories | public | `[{id,name}]` |
| POST / PUT / DELETE | /api/categories(/:id) | admin | `{name}` |
| GET | /api/menu | public | `[{id,name,description,price,categoryId,emoji,available}]` |
| POST / PUT / DELETE | /api/menu(/:id) | admin | dish fields (PUT may be partial) |
| (orders) | | | `paymentMethod`: `cash`, `card_on_delivery`, `online` or `card`; each order returns `paymentMethod`, `paymentStatus` (`unpaid`/`paid`/`refunded`) and `paymentRef` |
| GET | /api/orders/mine | customer | that customer's orders |
| GET | /api/orders | staff, admin | all orders |
| POST | /api/orders | customer | `{items:[{menuItemId,qty}],orderType,address,phone,notes}` → order |
| PATCH | /api/orders/:id/status | staff, admin | `{status}` → order |
| PATCH | /api/orders/:id/cancel | owner | → order |
| GET | /api/users | admin | `[{id,name,email,role}]` |
| POST / PUT / DELETE | /api/users(/:id) | admin | POST `{name,email,password,role}`, PUT `{name,role}` (may be partial) |
| POST | /api/images | admin | the photo file itself (JPG/PNG/WebP, max 2 MB) → `{url}` |
| GET | /api/images/:id | public | the photo |
| GET | /api/stats/sales | admin | Sales dashboard figures: today, this month, totals, daily and monthly series, top items, recent orders |
| POST | /api/feedback | public | `{name,email,rating,message}` → feedback |
| GET / DELETE | /api/feedback(/:id) | admin | `[{id,name,email,rating,message,createdAt}]` |

## WebSocket messages

The browser connects to `/ws?token=<jwt>`, or to `/ws` with no token for a visitor who is not logged in. The server sends JSON:

| Type | Sent to | Payload |
|------|---------|---------|
| `connection:ready` | the browser that connected | `{}` (login accepted) |
| `order:created`, `order:updated` | staff, admins and the customer who placed it | the order |
| `menu:updated` | everyone, including visitors who are not logged in | `{}` |
| `feedback:created` | admins | the feedback |

The server closes the connection with code 4401 if the login is invalid, the account is deleted or its role changes. The browser then logs out.

## Security

- Passwords are hashed with bcrypt. Logins are JSON Web Tokens that last 8 hours.
- The role is read from the database on every request, so changes apply at once.
- All input is checked on the server, which also blocks NoSQL injection. Prices always come from the database.
- Failed logins are rate limited, and Helmet sets safe HTTP headers.
- In Docker, only the website is reachable from outside; the API and database are not.
- The demo accounts and demo `JWT_SECRET` in `docker-compose.yml` must be changed before any real use.
