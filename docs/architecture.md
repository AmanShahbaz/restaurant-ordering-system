# Architecture and design

Spice Route is a **distributed, three-tier system**: a React single-page app, a Node.js server that offers a REST API and WebSockets, and a MongoDB database. In Docker each tier runs in its own container.

The diagrams use [Mermaid](https://mermaid.js.org); GitHub draws them when you open this file. To save one as an image for a document, paste it into https://mermaid.live and export PNG or SVG.

## 1. Component diagram

```mermaid
flowchart LR
  subgraph Browser["Browser (React SPA)"]
    Pages["Pages<br/>Menu, Cart, MyOrders, Kitchen,<br/>AdminMenu, AdminCategories,<br/>AdminUsers, AdminFeedback,<br/>Contact, Feedback, Login, Register"]
    Ctx["Contexts<br/>Auth, Cart, Toast"]
    Api["services/api.js<br/>httpApi | mockApi"]
    RT["services/realtime.js<br/>WebSocket client"]
    Pages --> Ctx
    Pages --> Api
    Pages -->|useRealtime hook| RT
  end

  subgraph Web["frontend container (Node.js web server)"]
    Static["Static files<br/>(built React app, dish photos)"]
    Proxy["Pass-through<br/>/api and /ws"]
  end

  subgraph Server["api container (Node.js)"]
    Routes["Express routes<br/>auth, categories, menu,<br/>orders, users, images, feedback"]
    MW["Middleware<br/>requireAuth, requireRole,<br/>errorHandler, rate limit, helmet"]
    Services["Services<br/>auth, menu, order, user,<br/>image, feedback"]
    Events(["events.js<br/>EventEmitter"])
    WSS["RealtimeServer<br/>(ws library)"]
    Models["Mongoose models"]
    Routes --> MW --> Services
    Services --> Models
    Services -- emit --> Events
    Events -- listen --> WSS
  end

  DB[("mongo container<br/>MongoDB")]

  Browser -- "HTTP GET (page, images)" --> Static
  Api -- "REST / JSON + JWT" --> Proxy
  RT <-- "WebSocket /ws?token=" --> Proxy
  Proxy --> Routes
  Proxy <--> WSS
  WSS -- "check token" --> Services
  Models --> DB
```

**How the parts interact**

1. The browser loads the React app from the frontend container's Node.js web server (`frontend/web-server/server.js`, Express).
2. Pages call `api.*` methods. `httpApi` sends `fetch` requests with a JSON Web Token in the `Authorization` header to `/api/...`, and the web server passes them on to the API container. It also passes the `/ws` WebSocket connection through, and tells the API the visitor's real address (used for login rate limiting).
3. Express runs the request through middleware (login check, role check), then a service. The service validates the input, reads or writes MongoDB through Mongoose, and **emits an event** such as `order:created`.
4. `RealtimeServer` listens for those events and pushes JSON messages to the WebSocket clients that may see them. For example, an order goes to kitchen staff, admins and the customer who placed it.
5. In the browser, `realtime.js` receives the message and the `useRealtime` hook updates whichever pages are open, with no page reload.

## 2. Deployment diagram (Docker Compose)

```mermaid
flowchart LR
  U1["Customer's browser"] -->|":8080"| FE
  U2["Kitchen tablet"] -->|":8080"| FE
  U3["Admin's PC"] -->|":8080"| FE
  subgraph Host["Docker host"]
    FE["frontend<br/>node:22-alpine<br/>web server, port 8080"]
    API["api<br/>node:22-alpine<br/>port 4000 (internal)"]
    M[("mongo<br/>mongo:7<br/>port 27017 (internal)<br/>volume mongo-data")]
    FE -->|"/api, /ws"| API --> M
  end
```

- All three tiers run JavaScript on Node.js or MongoDB; no other server software is used.
- Only the frontend container is published, on port 8080. The API and the database can be reached only inside Docker's private network.
- Health checks start the containers in order: mongo is healthy → api is healthy → frontend starts (and is health-checked too).
- Data lives in the `mongo-data` volume, so it survives container restarts and rebuilds.
- Other computers on the same network open `http://<host IP>:8080`.

## 3. Backend layers

| Layer | Folder | Job | Knows about |
|---|---|---|---|
| Routes | `backend/src/routes` | URL, HTTP method, who may call it, status code | Services, middleware |
| Middleware | `backend/src/middleware` | Login and role checks, turning errors into JSON | Errors, auth service |
| Services | `backend/src/services` | Business rules and validation | Models, events, utils |
| Models | `backend/src/models` | MongoDB schemas | Mongoose only |
| Utils | `backend/src/utils` | Pure functions: order rules, input validation | Nothing (easy to unit test) |
| Realtime | `backend/src/realtime` | WebSocket connections | Events, auth service |

Services never touch `req` or `res`, and routes contain no business rules. This is the same separation as MVC: the models are the Model, the routes are the Controller, and React is the View.

## 4. Data model (MongoDB collections)

```mermaid
classDiagram
  direction LR
  class User {
    ObjectId _id
    String name
    String email «unique»
    String passwordHash
    String role «customer|staff|admin»
  }
  class Category {
    ObjectId _id
    String name «unique, case-insensitive»
  }
  class MenuItem {
    ObjectId _id
    String name
    String description
    Number price
    ObjectId categoryId
    String emoji
    String imageUrl
    Boolean available
  }
  class Order {
    ObjectId _id
    Number number «unique»
    ObjectId customerId
    String customerName
    OrderLine[] items
    String orderType «pickup|delivery»
    String address
    String phone
    String notes
    Number subtotal
    Number deliveryFee
    Number total
    String status
  }
  class OrderLine {
    ObjectId menuItemId
    String name
    Number price
    Number qty
  }
  class Feedback {
    ObjectId _id
    String name
    String email
    Number rating «1-5»
    String message
  }
  class Image {
    ObjectId _id
    Buffer data
    String contentType
  }
  class Counter {
    String _id
    Number value
  }
  Category "1" <-- "0..*" MenuItem : categoryId
  User "1" <-- "0..*" Order : customerId
  Order "1" *-- "1..*" OrderLine : embedded
  OrderLine ..> MenuItem : copy of name and price
  MenuItem ..> Image : uploaded photo
  Counter ..> Order : next order number
```

All documents also have `createdAt` and `updatedAt`, except `Counter`.

Design decisions:
- **Order lines are embedded copies.** An order keeps the name and price that were charged, even if the dish is renamed, repriced or deleted later.
- **Images are stored in MongoDB**, not on the API container's disk. Any API container can serve them, and nothing is lost when a container is replaced.
- **Order numbers come from an atomic `$inc` counter**, so two orders placed at the same moment never get the same number. An integration test checks this with 8 orders placed at once.

## 5. Order life cycle

```mermaid
stateDiagram-v2
  [*] --> placed : customer places order
  placed --> preparing : kitchen "Start preparing"
  placed --> cancelled : customer cancels / kitchen rejects
  preparing --> ready : kitchen "Mark ready"
  ready --> completed : kitchen "Complete"
  completed --> [*]
  cancelled --> [*]
```

Implemented once, in `isValidTransition()`, in both `backend/src/utils/orderRules.js` and `frontend/src/utils/orderStatus.js`. The server is the authority. It also updates with `findOneAndUpdate({ _id, status: <old status> })`, so if a customer cancels at the same moment the kitchen starts cooking, only one of them succeeds.

## 6. Class diagrams (inheritance and polymorphism)

### Frontend user roles: `frontend/src/models/User.js`

```mermaid
classDiagram
  class User {
    +id
    +name
    +email
    +role
    +allowedRoutes() string[]
    +canAccess(path) boolean
    +homeRoute string
    +roleLabel string
    +toJSON()
  }
  class Customer {
    +allowedRoutes() adds /cart, /orders
  }
  class Staff {
    +allowedRoutes() adds /kitchen
    +homeRoute = /kitchen
  }
  class Admin {
    +allowedRoutes() adds /admin/menu, /admin/categories, /admin/users, /admin/feedback
    +homeRoute = /admin/menu
  }
  User <|-- Customer
  User <|-- Staff
  Staff <|-- Admin
  note for User "createUser(data) is a factory that builds the right subclass from the API's JSON"
```

The router (`resolveRoute` in `App.jsx`) and the navigation bar only call `user.canAccess(path)`. Each subclass answers differently, which is polymorphism. `Admin` extends `Staff`, so admins inherit kitchen access.

### Backend errors: `backend/src/errors.js`

```mermaid
classDiagram
  class Error
  class AppError {
    +message
    +status
  }
  class ValidationError {
    status = 400
  }
  class UnauthorisedError {
    status = 401
  }
  class ForbiddenError {
    status = 403
  }
  class NotFoundError {
    status = 404
  }
  class ConflictError {
    status = 409
  }
  Error <|-- AppError
  AppError <|-- ValidationError
  AppError <|-- UnauthorisedError
  AppError <|-- ForbiddenError
  AppError <|-- NotFoundError
  AppError <|-- ConflictError
```

Services throw these without knowing anything about HTTP. One `errorHandler` middleware turns any `AppError` into `{ message }` with the right status code. Unexpected errors are logged on the server and never shown to the browser.

### WebSocket server: `backend/src/realtime/RealtimeServer.js`

```mermaid
classDiagram
  class RealtimeServer {
    -Map~WebSocket, Client~ clients
    -listeners
    +wss WebSocketServer
    +constructor(httpServer)
    -onConnection(socket, req)
    -sendOrder(type, order)
    -send(type, payload, isAllowed)
    -disconnectUser(userId)
    -checkConnections()
    +close()
  }
  class EventEmitter {
    +on(name, fn)
    +emit(name, data)
  }
  RealtimeServer ..> EventEmitter : listens to app events
```

The private (`#`) fields and methods keep the connection list inside the class (encapsulation).

## 7. Sequence: placing an order and following it live

```mermaid
sequenceDiagram
  actor C as Customer (browser)
  participant API as Express API
  participant OS as orderService
  participant DB as MongoDB
  participant EV as events
  participant WS as RealtimeServer
  actor K as Kitchen (browser)

  K->>WS: connect /ws?token=JWT
  WS->>DB: load user from token
  WS-->>K: connection:ready
  C->>API: POST /api/orders {items, orderType, phone}
  API->>API: requireAuth, requireRole('customer')
  API->>OS: createOrder(body, user)
  OS->>OS: cleanOrder() validation
  OS->>DB: find dishes (prices from DB, not browser)
  OS->>DB: $inc order counter, insert order
  OS->>EV: emit order:created
  EV->>WS: order:created
  WS-->>K: {type: order:created, payload: order}
  API-->>C: 201 order
  K->>API: PATCH /api/orders/:id/status {preparing}
  API->>OS: updateStatus()
  OS->>DB: findOneAndUpdate({_id, status: placed})
  OS->>EV: emit order:updated
  WS-->>C: {type: order:updated} → progress bar moves
```

## 8. Design practices, with real examples

| Practice | Where in the code |
|---|---|
| **Single responsibility (S)** | Routes only map URLs (`routes/orders.js`); rules live in `services/orderService.js`; checks live in `utils/validation.js`. |
| **Open/closed (O)** | A new role or page means a new `User` subclass or a new `allowedRoutes()` entry. The router code does not change. |
| **Liskov substitution (L)** | Any `Customer`, `Staff` or `Admin` can be used wherever a `User` is expected. `resolveRoute()` and `Navbar` only use the base-class methods. |
| **Interface segregation (I)** | Pages depend on the small `api` object, not on `fetch`; `useRealtime(types, handler)` gives a page only the event types it asks for. |
| **Dependency inversion (D)** | Pages depend on `api.js`, which chooses `httpApi` (real server) or `mockApi` (browser-only). Both have the same methods. Services emit events instead of calling the WebSocket server directly. |
| **DRY** | `FormField` component for every labelled input; shared `schemaOptions` (`models/jsonOptions.js`) turns `_id` into `id` for every model; `adminOnly` and `staffOnly` middleware arrays reused by every route. |
| **Observer / publish–subscribe** | `events.js` (server) and `realtime.js` with `useRealtime` (browser). |
| **Factory** | `createUser(data)` returns the right `User` subclass. |
| **MVC** | Mongoose models (Model), Express routes and services (Controller), React pages (View). |
| **Security by design** | bcrypt password hashes; JWT checked and the user reloaded on every request; prices only from the DB; input type checks against NoSQL injection; Helmet headers; rate limiting; photo uploads checked by their first bytes; only the frontend web server exposed. |
