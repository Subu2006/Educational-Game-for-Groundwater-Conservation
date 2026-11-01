# AquaFlow: Advanced Web Development (INT222) Syllabus-to-Feature Mapping

This document provides a comprehensive academic mapping connecting the prescribed **INT222 Advanced Web Development (AWD)** syllabus (Units I through VI) directly to the source code implementation, architecture decisions, and viva demonstration points of the **AquaFlow Groundwater Educational Game**.

---

## Academic Mapping Matrix

| Syllabus Unit | Core Concept | Implementation File(s) | Viva Demonstration Steps |
| :--- | :--- | :--- | :--- |
| **Unit I** | Node.js Fundamentals & Package Management | `package.json`, `server/package.json`, `client/package.json` | Show `package.json` scripts (`npm run dev`, `npm run seed`, `npm test`). Explain devDependencies vs dependencies. |
| **Unit I** | Core & Local Modules | `server/services/gameEventManager.js`, `server/services/exportService.js` | Demonstrate use of Node.js core modules: `events`, `zlib`, `stream`, `http`, `path`, `crypto`. |
| **Unit I** | EventEmitter Pattern | `server/services/gameEventManager.js` | Trigger `ALARM_LOW_WATER_TABLE` or `ACHIEVEMENT_UNLOCKED` and show decoupled asynchronous listener execution. |
| **Unit I** | Streams & Zlib Compression | `server/services/exportService.js`, `server/controllers/exportController.js` | Download `.json.gz` report from simulator. Inspect response headers: `Content-Encoding: gzip` and stream pipeline. |
| **Unit II** | Express.js Modular Routing & Architecture | `server/routes/api/v1/*.js`, `server/server.js` | Show modular route mounting under `/api/v1` (separation of auth, simulation, quizzes, classrooms, analytics). |
| **Unit II** | Request Validation with `express-validator` | `server/validators/index.js` | Send malformed payload (e.g. invalid email or negative water table); inspect standardized 400 Bad Request error array. |
| **Unit II** | Centralized Error Handling & Status Codes | `server/middleware/errorHandler.js` | Demonstrate custom `AppError`, handling Prisma `P2002` duplicate key (409), Mongoose `ValidationError` (422), and 404s. |
| **Unit III** | Real-Time WebSockets (Socket.IO) | `server/services/socketService.js`, `client/src/pages/LiveClassroom.jsx` | Open two browser tabs in `/classroom` (Room `AQUA42`). Trigger teacher crisis shock; observe live synchronized leaderboard update. |
| **Unit III** | JWT Authentication & Password Hashing | `server/middleware/auth.js`, `server/controllers/authController.js` | Inspect bcryptjs salt hashing (10 rounds) and JWT header/payload/signature verification. |
| **Unit III** | Role-Based Access Control (RBAC) | `server/middleware/rbac.js` | Attempt to access `/api/v1/classrooms` with student token; verify 403 Forbidden rejection. |
| **Unit III** | Security Headers (Helmet) & CORS | `server/server.js` | Verify Helmet CSP, X-Frame-Options, and CORS whitelist protecting the Express instance. |
| **Unit IV** | MongoDB & Mongoose Schemas/Models | `server/models/mongoose/*.js`, `server/config/mongo.js` | Inspect Mongoose schemas (`AquiferTelemetry`, `ScenarioDocument`, `WaterAudit`) with custom types and virtuals. |
| **Unit IV** | Mongoose Virtuals & Subdocuments | `server/models/mongoose/WaterAudit.js`, `AquiferTelemetry.js` | Inspect virtual getters `stressCategory` and `annualRwhPotentialLiters` computed dynamically without storage overhead. |
| **Unit IV** | Pagination & Query Optimization | `server/controllers/telemetryController.js` | Show `.skip()`, `.limit()`, `.countDocuments()`, and `.lean()` in paginated telemetry time-series endpoints. |
| **Unit V** | Relational Data Modeling & Constraints | `server/prisma/schema.prisma` | Inspect relational models (`User`, `Classroom`, `ClassroomStudent`, `GameSession`, `Quiz`, `QuizAttempt`) with foreign keys and cascade rules. |
| **Unit V** | Prisma ORM CRUD & Transactions | `server/controllers/simulationController.js` | Show Prisma Client transactional session creation, turn updates, and user score increments. |
| **Unit V** | Database Seeding & Migrations | `server/scripts/seed.js`, `server/prisma/schema.prisma` | Run `npm run seed`; show creation of default student, teacher, quizzes, and prebuilt scenarios in SQLite/Postgres. |
| **Unit VI** | Automated REST API Testing | `server/tests/api.test.js` | Run `npm test`; show Jest + Supertest executing 13 test suites across auth, validation, physics engine, and compression. |
| **Unit VI** | AI Learning Assistant (AquaMentor AI) | `server/services/aiAdvisorService.js`, `client/src/pages/AIAdvisorPage.jsx` | Ask a hydrogeology question in AquaMentor AI; show Gemini LLM integration with instant offline rule-based heuristic fallback. |
| **Unit VI** | Production Deployment & Build Automation | `Dockerfile`, `docker-compose.yml`, `client/vite.config.js` | Show single-command containerization and Vite static production build served directly via Express. |

---

## Detailed Unit Breakdowns

### Unit I: Node.js Fundamentals and Data I/O

#### 1. EventEmitter Architecture (`server/services/gameEventManager.js`)
- **Code Reference:**
  ```javascript
  const EventEmitter = require('events');
  class GameEventManager extends EventEmitter { ... }
  ```
- **How it works:** When a student executes a turn that drops the water table below 35 mbgl or raises the Stage of Extraction past 100%, the simulation engine emits `ALARM_LOW_WATER_TABLE` or `ALARM_OVER_EXPLOITATION`. Decoupled listeners asynchronously write to the audit log and trigger alerts without blocking HTTP response cycles.
- **Viva Point:** Demonstrates non-blocking event-driven programming and loose coupling in enterprise architectures.

#### 2. Streams & Zlib Gzip Compression (`server/services/exportService.js`)
- **Code Reference:**
  ```javascript
  const readable = Readable.from([jsonString]);
  const gzip = zlib.createGzip({ level: 9 });
  pipeline(readable, gzip, res, (err) => { ... });
  ```
- **How it works:** When exporting audit logs (`/api/v1/export/sessions/:id/gzip`), telemetry data is streamed through a Gzip transform stream into the HTTP response socket, setting `Content-Encoding: gzip`.
- **Viva Point:** Explains why streaming prevents Node.js process heap exhaustion when exporting large datasets.

---

### Unit II: Express and HTTP Services

#### 1. Modular Routing & REST Architecture (`server/routes/api/v1/`)
- Express `Router` instances split across 9 dedicated route files (`auth`, `simulation`, `scenarios`, `quizzes`, `classrooms`, `analytics`, `aiAdvisor`, `telemetry`, `export`).
- Uniform JSON response envelope: `{ success: boolean, message?: string, data... }`.

#### 2. Declarative Request Validation (`server/validators/index.js`)
- Uses `express-validator` chains checking email syntax, password lengths, UUID formats, and policy arrays. Returns structured 400 Bad Request responses with field-level details.

#### 3. Centralized Error Handling (`server/middleware/errorHandler.js`)
- Intercepts uncaught errors, custom `AppError` instances, Prisma constraint errors (`P2002` duplicate key), and Mongoose `ValidationError` instances, mapping each to appropriate HTTP status codes (400, 401, 403, 404, 409, 422, 500).

---

### Unit III: Real-Time Communication, Authentication, and Security

#### 1. Real-Time Socket.IO Multiplayer (`server/services/socketService.js`)
- Manages virtual classroom rooms via `socket.join(roomCode)`.
- Synchronizes live participant rosters, teacher-triggered climate crises, and real-time student leaderboard broadcasts.

#### 2. JWT Authentication & Password Security (`server/middleware/auth.js`)
- Passwords hashed using `bcryptjs` with 10 salt rounds.
- Stateless authentication using JSON Web Tokens containing user claims (`id`, `email`, `role`). Verified in Express middleware before reaching protected endpoints.

#### 3. Role-Based Access Control (`server/middleware/rbac.js`)
- `requireRole(['TEACHER', 'ADMIN'])` guards classroom creation and teacher analytics routes.

---

### Unit IV: MongoDB and Mongoose

#### 1. Document Data Modeling (`server/models/mongoose/`)
- Mongoose schemas for flexible, high-frequency telemetry data:
  - `AquiferTelemetry`: Stores Darcy hydraulic gradient, soil moisture, piezometer depths, electrical conductivity, and fluoride levels.
  - `WaterAudit`: Stores institution water balance calculations with virtual properties `annualRwhPotentialLiters` and `rwhSelfSufficiencyPercentage`.
  - `ScenarioDocument`: Stores custom community watershed crisis scenarios.

#### 2. Query Optimization & Pagination
- Uses `.skip()`, `.limit()`, and `.lean()` in `TelemetryRepository` to paginate large telemetry streams without inflating Node.js heap memory.

---

### Unit V: PostgreSQL and Prisma ORM

#### 1. Relational Schema & Modeling (`server/prisma/schema.prisma`)
- Normalized schema modeling 11 relational tables: `User`, `Classroom`, `ClassroomStudent`, `ClassroomChallenge`, `GameSession`, `Quiz`, `QuizQuestion`, `QuizAttempt`, `Achievement`, `UserAchievement`, `AuditLog`.
- Configured by default for SQLite for portable, zero-dependency local execution, with a documented 1-step switch to PostgreSQL (`DATABASE_URL=postgresql://...`).

#### 2. Prisma Client Query Operations
- Relational joins using `include`, cascade deletes on parent relations, and atomic score increments using `{ increment: xp }`.

---

### Unit VI: Testing, Deployment & LLM Integration

#### 1. Automated Testing Suite (`server/tests/api.test.js`)
- 13 comprehensive integration and unit tests using `Jest` and `Supertest`.
- Verifies authentication, validation rejections, hydrological balance formulas, quiz grading, and Zlib streaming.

#### 2. AquaMentor AI Integration (`server/services/aiAdvisorService.js`)
- Integrates Google Gemini API for real-time natural language tutoring.
- Built-in deterministic **Hydrological Heuristic Expert System** fallback containing 50+ domain answers and simulation scenario diagnostics, guaranteeing 100% functionality without paid API keys.
