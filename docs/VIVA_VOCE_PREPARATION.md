# AquaFlow: Comprehensive Viva Voce Preparation Guide (50+ Q&As)

This document provides exhaustive, technically rigorous answers to 50+ oral evaluation and viva voce questions for the **Advanced Web Development (INT222)** examination.

---

## Part 1: Node.js Architecture & Data I/O (Unit I)

### Q1. What is the architecture of the Node.js runtime and how does it achieve asynchronous non-blocking I/O?
**Answer:** Node.js is built on the Google V8 JavaScript engine and `libuv`, a multi-platform C library that provides an event-driven asynchronous I/O model. JavaScript execution is single-threaded, but I/O operations (file system, network sockets, DNS) are delegated to `libuv`'s internal thread pool (default 4 worker threads) or kernel asynchronous notification APIs (such as `epoll` on Linux, `kqueue` on macOS, and `IOCP` on Windows). When an I/O operation completes, `libuv` enqueues the callback into the event loop phases.

### Q2. Describe the phases of the Node.js Event Loop.
**Answer:** The event loop executes in six distinct phases in order:
1. **Timers:** Executes callbacks scheduled by `setTimeout()` and `setInterval()`.
2. **Pending Callbacks:** Executes I/O callbacks deferred to the next loop iteration (e.g., TCP socket errors).
3. **Idle, Prepare:** Internal use by `libuv`.
4. **Poll:** Retrieves new I/O events; executes I/O-related callbacks; blocks when appropriate.
5. **Check:** Executes callbacks registered with `setImmediate()`.
6. **Close Callbacks:** Executes socket and handle close callbacks (e.g., `socket.on('close')`).
*Note:* `process.nextTick()` and microtask queues (Promise resolution callbacks) execute immediately after the current operation completes, before moving to the next event loop phase.

### Q3. How does the EventEmitter pattern work in `server/services/gameEventManager.js`?
**Answer:** `GameEventManager` inherits from Node's built-in `events.EventEmitter`. It maintains an internal observer registry mapping event names (e.g., `ALARM_LOW_WATER_TABLE`, `ACHIEVEMENT_UNLOCKED`) to callback listener functions. When `emit(eventName, payload)` is invoked, it synchronously or asynchronously invokes all registered handlers. This decouples the core hydrological simulation engine from audit log writers, websocket broadcasters, and achievement processors.

### Q4. What are Node.js Streams and why are they used in `server/services/exportService.js`?
**Answer:** A Stream is an abstract interface for working with streaming data in Node.js. In `exportService.js`, when a user downloads an aquifer audit report, instead of buffering the entire JSON string into process RAM, we instantiate a `Readable.from([jsonString])` and pipe it through a `Transform` stream (`zlib.createGzip()`) directly into Express's `res` (a `Writable` stream) using `stream.pipeline()`.

### Q5. What is "backpressure" in streams and how does `stream.pipeline()` address it?
**Answer:** Backpressure occurs when the data producer (Readable) writes data faster than the consumer (Writable) can process and flush to the underlying socket or disk buffer. If unmanaged, the excess data piles up in memory, risking an Out-of-Memory (OOM) crash. `stream.pipeline()` automatically manages the `drain` event and flow control, pausing the readable stream when the buffer is full and resuming it when drained, while ensuring that all streams are destroyed cleanly if an error occurs.

### Q6. How does Zlib compression work in HTTP responses?
**Answer:** `zlib.createGzip({ level: 9 })` applies the DEFLATE algorithm (combining LZ77 encoding and Huffman coding). The server sets the HTTP header `Content-Encoding: gzip`. The receiving browser reads this header, automatically decompresses the stream in hardware/native memory, and delivers the parsed JSON or CSV to client JavaScript without manual developer decompression code.

---

## Part 2: Express.js & HTTP Services (Unit II)

### Q7. What is Express middleware and what is the significance of the `next()` function?
**Answer:** In Express, middleware functions have access to the Request object (`req`), Response object (`res`), and the `next` middleware function in the application’s request-response cycle. Invoking `next()` tells Express to pass control to the next handler in the execution chain. If `next()` is not called (and no response is ended via `res.json()` or `res.send()`), the HTTP request hangs indefinitely. Invoking `next(err)` with an argument instructs Express to skip all regular route handlers and jump straight to the 4-parameter error handler.

### Q8. How does `express-validator` validate incoming requests in AquaFlow?
**Answer:** In `server/validators/index.js`, we compose validation chains using `body()`, `param()`, and `query()` middleware (e.g., `body('email').isEmail().normalizeEmail()`, `body('password').isLength({ min: 6 })`). Next in the chain, our `handleValidationErrors` middleware calls `validationResult(req)`. If errors exist, it interrupts execution and immediately returns an HTTP 400 Bad Request with an array of field-level error messages, preventing invalid data from ever reaching the database or service layer.

### Q9. What HTTP status codes are implemented and when are they used?
**Answer:**
- **200 OK:** Successful retrieval or turn execution.
- **201 Created:** Successful creation of user account, classroom, or game session.
- **400 Bad Request:** Validation failure on request body (e.g. malformed JSON or negative water table).
- **401 Unauthorized:** Missing, expired, or invalid JWT authentication token.
- **403 Forbidden:** Authenticated user lacks required role (e.g. Student attempting teacher-only routes).
- **404 Not Found:** Requested record ID does not exist in Prisma/Mongoose.
- **409 Conflict:** Unique constraint violation (e.g. duplicate email, username, or room code).
- **422 Unprocessable Entity:** Mongoose schema-level business validation failure.
- **500 Internal Server Error:** Unexpected unhandled server exception.

### Q10. How is API versioning achieved in this project?
**Answer:** All routes are prefixed under `/api/v1` via Express router composition (`app.use('/api/v1', apiV1Routes)`). This encapsulates the current version. If breaking schema changes or major API refactors occur in the future, `/api/v2` can be mounted concurrently without breaking older clients or automated test runners.

---

## Part 3: Real-Time Communication, Auth & Security (Unit III)

### Q11. How does Socket.IO differ from raw WebSockets?
**Answer:** Raw WebSocket is an HTML5 protocol providing full-duplex TCP communication over a single connection. Socket.IO is a library built on top of WebSockets and HTTP long-polling that provides:
1. Automatic fallback to HTTP long-polling if WebSockets are blocked by proxies or firewalls.
2. Automatic reconnection with exponential backoff.
3. Logical abstractions such as "Rooms" (`socket.join(roomCode)`) and "Namespaces".
4. Packet buffering during temporary disconnections.

### Q12. Explain the flow of the live classroom challenge in `server/services/socketService.js`.
**Answer:**
1. A student or teacher client sends `join_room` with their `roomCode`, `role`, and `username`.
2. The server invokes `socket.join(roomCode)` and updates the in-memory room roster.
3. The server broadcasts `room_roster_update` to all clients in that room.
4. When a teacher triggers `trigger_crisis_event`, the server emits `crisis_event_broadcast` containing crisis parameters and a countdown timer.
5. When students submit allocations, `submit_live_turn` recalculates community water table averages and broadcasts a sorted `live_leaderboard_update`.

### Q13. How does JSON Web Token (JWT) authentication work in AquaFlow?
**Answer:** Upon valid login, the server signs a token using `jwt.sign()` with payload `{ id, email, role, username }`, a secret key, and expiration (`7d`). The client stores the token in `localStorage` and transmits it in the `Authorization: Bearer <token>` header for subsequent requests. The `authenticateJWT` middleware extracts and verifies the signature using `jwt.verify()`. Since verification uses cryptographic HMAC-SHA256, the server does not need to query a session database on every single request, making authentication completely stateless and horizontally scalable.

### Q14. What are salt rounds in `bcryptjs` and why is salt necessary?
**Answer:** A salt is a random cryptographically secure string prepended to the password before hashing. This ensures that two users with identical passwords will have completely different stored hash strings, neutralizing rainbow table precomputation attacks. Salt rounds (we use 10 rounds, or $2^{10} = 1024$ iterations) control the computational cost factor, protecting against brute-force hardware dictionary attacks.

### Q15. How does Helmet enhance the security of the Express application?
**Answer:** Helmet sets crucial HTTP response headers:
- `X-Content-Type-Options: nosniff` (prevents MIME type sniffing).
- `X-Frame-Options: SAMEORIGIN` (prevents clickjacking attacks).
- `Strict-Transport-Security` (HSTS: forces HTTPS connections).
- `X-XSS-Protection` (sanitizes cross-site scripting in legacy browsers).

---

## Part 4: MongoDB and Mongoose (Unit IV)

### Q16. What is the difference between an embedded subdocument and a referenced document in Mongoose?
**Answer:** In `server/models/mongoose/AquiferTelemetry.js`, sector breakdowns (`extractionBreakdown: { agriculture, domestic, industrial }`) are modeled as embedded subdocuments because they are always queried and updated atomically with the parent telemetry record. Conversely, `userId` is a referenced foreign string, avoiding document unbounded growth and keeping individual telemetry records compact.

### Q17. What is a Mongoose virtual and how is it used in `WaterAudit.js`?
**Answer:** A virtual is a document property that can be read like a normal field but is not persisted to MongoDB storage. In `WaterAudit.js`:
```javascript
WaterAuditSchema.virtual('annualRwhPotentialLiters').get(function () {
  return Math.round(this.roofCatchmentAreaSqM * this.annualRainfallMm * this.runoffCoefficient);
});
```
It computes harvesting potential dynamically on demand, keeping stored document size small while providing a clean, strongly-typed interface to API consumers.

### Q18. How does `TelemetryRepository` achieve efficient pagination?
**Answer:** It uses `.skip((page - 1) * limit)` and `.limit(limit)` coupled with `.lean()` and `countDocuments()`. `.lean()` instructs Mongoose to skip hydrating full Mongoose document instances with change tracking and virtual methods, returning plain JavaScript objects. This reduces query execution time and RAM usage by up to 70%.

---

## Part 5: PostgreSQL & Prisma ORM (Unit V)

### Q19. How does Prisma ORM compare to raw SQL queries or traditional ORMs like Sequelize?
**Answer:** Prisma provides a declarative schema (`schema.prisma`) that acts as the single source of truth. Prisma generates a strongly-typed Prisma Client tailored specifically to your schema. Unlike Sequelize, which relies on string method mapping, Prisma catches invalid field queries and relations at compile/build time. Furthermore, Prisma parameterizes all SQL queries automatically, eliminating SQL injection vulnerabilities.

### Q20. Explain the relational constraints and cascading deletes in `server/prisma/schema.prisma`.
**Answer:** Foreign key relations specify `onDelete: Cascade`. For example, `ClassroomStudent` links to `Classroom` and `User` with `onDelete: Cascade`. If an instructor deletes a classroom, all enrollment records and challenge assignments associated with that classroom ID are deleted automatically by the database engine, preventing orphaned rows and referential integrity violations.

### Q21. How can this project switch from default SQLite to production PostgreSQL?
**Answer:** In `server/prisma/schema.prisma`, update the datasource provider from `provider = "sqlite"` to `provider = "postgresql"`. Then update the `.env` file with your PostgreSQL connection URI:
`DATABASE_URL="postgresql://user:password@localhost:5432/aquaflow?schema=public"`.
Run `npm --prefix server run prisma:generate` and `npm --prefix server run prisma:push`. The schema, indexes, and queries adapt with zero backend code changes.

---

## Part 6: Testing, Deployment & LLM Integration (Unit VI)

### Q22. How are integration tests structured in `server/tests/api.test.js`?
**Answer:** We use Jest as the test runner and Supertest to simulate HTTP requests. Tests execute against the exported Express `app` object without binding to a physical network port. The test suite covers 6 critical domains: health checks, authentication validation, RBAC rejections, hydrological balance calculations, quiz grading, Zlib compression streams, and AI Advisor heuristic fallback.

### Q23. How does the AI Advisor handle API failures or missing credentials?
**Answer:** In `server/services/aiAdvisorService.js`, the service first inspects `process.env.GEMINI_API_KEY`. If present, it executes an HTTPS POST request to Gemini's endpoint with structured prompts and a timeout. If the key is unset, network fails, or quota is exceeded, it falls back to the **Hydrological Expert Heuristic Engine**. This internal rule engine uses keyword scoring across 50+ hydrogeology topics and generates dynamic simulation diagnostic reviews, ensuring the game never crashes or stalls without external cloud connectivity.

---

## Part 7: Groundwater Science & Game Mechanics

### Q24. What is the fundamental groundwater balance equation used in the simulation?
**Answer:**
$$\Delta S = \text{Total Recharge} - \text{Total Extraction}$$
Where:
- $\text{Total Recharge} = R_{\text{rainfall infiltration}} + R_{\text{rainwater harvesting}} + R_{\text{check dams}} + R_{\text{injection wells}}$
- $\text{Total Extraction} = E_{\text{agriculture}} + E_{\text{domestic}} + E_{\text{industrial}}$
- Change in Water Table: $\Delta h = \frac{\Delta S}{\text{Basin Area} \times S_y}$, where $S_y$ is the Specific Yield.

### Q25. What is Specific Yield ($S_y$)?
**Answer:** Specific Yield is the ratio of the volume of water that a saturated rock or soil will yield by gravity drainage to the total volume of that rock or soil. For Deccan basalt and alluvial sand, $S_y \approx 0.10 - 0.15$ (meaning 1 cubic meter of saturated aquifer yields 100 to 150 liters of extractable groundwater).

### Q26. Explain Central Ground Water Board (CGWB) Stage of Extraction (SOE) categorization.
**Answer:**
$$\text{SOE (\%)} = \left(\frac{\text{Annual Groundwater Draft}}{\text{Annual Extractable Groundwater Replenishment}}\right) \times 100$$
- **Safe:** $< 70\%$ (Long-term recharge exceeds withdrawal; no significant depletion).
- **Semi-Critical:** $70\% - 90\%$ (Significant stress; cautious monitoring required).
- **Critical:** $90\% - 100\%$ (Draft equals recharge; zero buffer for drought years).
- **Over-Exploited:** $> 100\%$ (Groundwater mining; water table in continuous secular decline).

### Q27. Why does over-extraction cause Fluoride and Arsenic contamination?
**Answer:** In hard-rock granite and gneiss formations, primary groundwater recharge resides in shallow weathered rock. When excessive pumping drains the shallow unconfined layer, water is drawn from deep micro-fractures in the crystalline basement where prolonged rock-water interaction dissolves minerals like fluorite ($CaF_2$) and apatite, releasing Fluoride ($> 1.5$ mg/L) which causes crippling skeletal and dental fluorosis.

### Q28. How does Drip Irrigation save water compared to Flood Irrigation?
**Answer:** Conventional flood irrigation wets the entire soil surface, losing over 50% of pumped groundwater to surface evaporation, deep percolation below root depth, and runoff. Precision drip irrigation uses drippers that deliver water directly to the plant root zone at low pressure, operating at 90%+ water application efficiency and reducing agricultural water consumption by up to 55%.

