# AquaQuest / AquaFlow — Complete Faculty Presentation, Architecture & Dual-Database Traceability Guide

This handbook explains **every connection** across Frontend, Backend APIs, PostgreSQL (Prisma ORM), and MongoDB (Mongoose ODM), with an exact step-by-step live demonstration script for faculty examination.

---

## 1. Dual-Database Architecture: Why Both PostgreSQL & MongoDB Exist

Per **INT222 Units IV & V**, the platform applies **polyglot persistence**—each database handles the workload suited to its engine:

| Layer | Technology & Files | What Data Lives Here | Why This Database? |
| :--- | :--- | :--- | :--- |
| **Relational DB (Primary Core)** | **PostgreSQL 18** (`aquaflow` DB) via **Prisma ORM** (`server/prisma/schema.prisma`, `server/config/prisma.js`, `server/prisma/postgres_init.sql`) | Users, 1:1 `UserProfile`, `RefreshToken` hashes, `GameSession`, `SimulationTurn`, `Quiz`, `QuizQuestion`, `QuizAttempt`, `XPTransaction`, `Challenge`, `ChallengeParticipation`, `Classroom`, `ClassroomStudent`, `ConservationPledge`, `DropByDropProgress`, `SanctuaryRun`, `AuditLog` | Strict ACID transactions (`prisma.$transaction`), Foreign Keys with `ON DELETE CASCADE`, unique keys preventing XP farming, and `version` column Optimistic Concurrency Control (`409` on stale concurrent turns). |
| **Document DB (Telemetry & Logs)** | **MongoDB** (`aquaflow_telemetry` DB) via **Mongoose ODM** (`server/config/mongo.js`, `server/models/mongoose/*.js`) | `aquifertelemetries` (high-frequency turn sensor series: Darcy gradient, EC, TDS, fluoride, nitrate), `wateraudits` (BIS 1172 rooftop RWH surveys + virtuals), `scenariodocuments` (nested custom levels + events), `knowledgecards` | Semi-structured time-series physics readings, nested fixture/event arrays, and computed Mongoose virtual properties (`annualRwhPotentialLiters`, `stressCategory`) without altering fixed SQL columns. Automatically falls back to `local_document_store.json` if external MongoDB is offline. |

### Environment Configuration Files
- **`server/.env`** (private, gitignored):
  - `DATABASE_URL="postgresql://postgres:<password>@localhost:5432/aquaflow?schema=public"` (or `"file:./dev.db"` for zero-config SQLite).
  - `MONGODB_URI="mongodb://localhost:27017/aquaflow_telemetry"`
  - `JWT_SECRET`, `JWT_REFRESH_SECRET` (SHA-256 hashed tokens in `RefreshToken` table), `CLIENT_URL="http://localhost:5173"`.
- **`server/config/prisma.js`** exports the shared `PrismaClient` singleton connected to `DATABASE_URL`.
- **`server/config/mongo.js`** connects Mongoose via `connectMongoDB()` when the server (`server/server.js`) or seed (`server/scripts/seed.js`) starts.

---

## 2. Exact Frontend → API → Backend → Database Trace Map

Every UI interaction follows the pipeline:
**React Page → `client/src/services/api.js` (`fetch` + JWT + auto-refresh) → Express Router (`server/routes/api/v1/*.routes.js`) → Middleware (`auth.js`, `rbac.js`, `validators/index.js`) → Controller (`server/controllers/*.js`) → Prisma (`PostgreSQL`) / Mongoose (`MongoDB`)**

| Feature / Page | React UI Action | Backend Route & Controller | Database Table / Collection Written |
| :--- | :--- | :--- | :--- |
| **Register** (`AuthModal.jsx`) | Submit registration form | `POST /api/v1/auth/register` -> `AuthController.register` | Postgres: `User` + `UserProfile` (1:1) + `RefreshToken` + `AuditLog` (`USER_REGISTER`) inside `prisma.$transaction` |
| **Login** (`AuthModal.jsx`) | Sign in with email/username | `POST /api/v1/auth/login` -> `AuthController.login` | Postgres: verifies bcrypt digest in `User`, inserts SHA-256 `RefreshToken` + `AuditLog` (`USER_LOGIN`), sets HTTP-only cookies |
| **Profile Preferences** (`StudentDashboard.jsx`) | Change District / Basin / LPCD -> **Save** | `PUT /api/v1/auth/profile` -> `AuthController.updateProfile` | Postgres: updates `UserProfile` (`userId` `@unique` FK) |
| **Watershed Simulator** (`GameSimulator.jsx`) | **Start / Advance Turn** | `POST /api/v1/simulation/start` & `/turn` -> `SimulationController` | **Both!** Postgres: `GameSession` (increments `version` OCC) + `SimulationTurn` (`1:N`) + `AuditLog`; MongoDB: `aquifertelemetries` |
| **Drop-by-Drop** (`DropByDropPage.jsx`) | Win watershed level | `POST /api/v1/learning/drop-by-drop/complete` -> `LearningController` | Postgres: `DropByDropProgress` + `User.totalXp` + `XPTransaction` (`DROP_BY_DROP`) |
| **PRANA: Living Oasis** (`AquaSanctumPage.jsx`) | Complete wave / game run | `POST /api/v1/learning/sanctuary/complete` -> `LearningController` | Postgres: `SanctuaryRun` + `XPTransaction` (`SANCTUARY`) |
| **Quizzes** (`QuizArena.jsx`) | Submit quiz answers | `POST /api/v1/quizzes/submit` -> `QuizController.submitQuiz` | Postgres: `QuizAttempt` + `User` + `XPTransaction` (`QUIZ` / `QUIZ_PRACTICE`) + `AuditLog` |
| **Challenges** (`StudentDashboard.jsx`) | **Join** -> **Verify & Claim XP** | `POST /api/v1/learning/challenges/:id/join` & `/verify` | Postgres: `ChallengeParticipation` (M:N) + queries `GameSession`/`SanctuaryRun`/`DropByDropProgress` + `XPTransaction` (`CHALLENGE`) |
| **RWH Campus Audit** (`WaterAuditPage.jsx`) | **Save Audit Record** | `POST /api/v1/telemetry/audits` -> `TelemetryController.createWaterAudit` | MongoDB: `wateraudits` (persisted via Mongoose with BIS 1172 virtuals) |
| **Custom Scenarios** (`Missions.jsx`) | **Publish Scenario** | `POST /api/v1/scenarios/custom` -> `ScenarioController.createCustom` | MongoDB: `scenariodocuments` |
| **Teacher Center** (`TeacherDashboard.jsx`) | Verify pledge / Create classroom / Export CSV | `PATCH /api/v1/learning/pledges/:id/verify`, `POST /api/v1/classrooms`, `GET /api/v1/export/classrooms/:id/csv` | Postgres: `ConservationPledge`, `Classroom`, `ClassroomStudent` (M:N), `XPTransaction`, Zlib/CSV Stream |
| **Admin Console** (`AdminDashboard.jsx`) | Inspect live DB tables / Change role / Backup DB | `GET /api/v1/admin/tables/:tableName`, `PATCH /api/v1/admin/users/:id/role`, `GET /api/v1/admin/backup` | Inspects all 24 PostgreSQL tables & 4 MongoDB collections live over HTTPS, updates `User.role`, writes `AuditLog`, streams sanitized Gzip JSON backup |

---

## 3. How to Open & Inspect Both Databases Live

### A. Inspect PostgreSQL (`aquaflow`) in pgAdmin 4 (or Prisma Studio)
1. Open **pgAdmin 4** -> Expand **Servers -> PostgreSQL 18 -> Databases -> `aquaflow` -> Schemas -> `public` -> Tables**.
2. Right-click **`User`**, **`GameSession`**, **`SimulationTurn`**, **`XPTransaction`**, or **`AuditLog`** -> **View/Edit Data -> All Rows**.
3. Alternatively run `npm run studio` to inspect the exact active Prisma database visually at **`http://localhost:5555`**.

### B. Inspect MongoDB (`aquaflow_telemetry`) in MongoDB Compass
1. Open **MongoDB Compass** -> Connect to **`mongodb://localhost:27017/aquaflow_telemetry`**.
2. Expand database **`aquaflow_telemetry`** -> inspect collections:
   - **`aquifertelemetries`** (Darcy gradient, TDS, fluoride, nitrate, piezometer readings)
   - **`knowledgecards`** (8 Hydro-Journal scientific cards)
   - **`wateraudits`** (saved campus RWH calculations with virtual fields)
   - **`scenariodocuments`** (teacher/community custom scenarios)

---

## 4. 8-Step End-to-End Faculty Demonstration Script

1. **Boot & Health Proof:** Run `npm run dev`. Show Vite (`http://localhost:5173`), Express (`http://localhost:5000/api/v1/health`), and `[MongoDB] Connected successfully to Mongoose datasource.` in Terminal 1.
2. **Create a Fresh Student & Prove Insert:** Open DevTools **Network** tab -> click **Sign In -> Register** -> create `demo_student@aquaflow.edu`. Show `201 Created` on `POST /api/v1/auth/register`. Switch to **pgAdmin 4** -> press `F5` on **`User`**, **`UserProfile`**, **`RefreshToken`**, and **`AuditLog`** to show all 4 related records created inside a single ACID `$transaction`.
3. **Update Profile & Prove 1:1 Relationship:** On `/dashboard`, change District to `"Jaipur"` -> click **Save** (`PUT /api/v1/auth/profile`). Refresh **`UserProfile`** in pgAdmin 4 to verify update via `userId` foreign key.
4. **Play Simulator & Prove Dual-DB Write:** On `/simulator`, choose *Precision Drip Irrigation* and click **Advance Turn** (`POST /api/v1/simulation/turn`). Refresh page (`F5`) to prove database persistence. Show new rows in pgAdmin 4 (**`GameSession`**, **`SimulationTurn`**) **AND** refresh **MongoDB Compass** (`aquaflow_telemetry -> aquifertelemetries`) to show the physical telemetry document added for that turn.
5. **Save a Water Audit & Prove MongoDB Persistence:** On `/water-audit`, fill details -> **Save Audit Record** (`POST /api/v1/telemetry/audits`). Refresh **`wateraudits`** in MongoDB Compass to prove document insertion.
6. **Verify Anti-Cheat Challenges & XP Ledger:** On `/dashboard`, click **Join** -> **Verify & Claim XP** on *"Daily Drip & Efficiency Steward"*. Trying again returns `409 Conflict`; trying an uncompleted challenge returns `400`. Show the append-only row in **`XPTransaction`** (`CHALLENGE`) in pgAdmin 4.
7. **Prove RBAC & Export Streams:** Log in as Teacher (`teacher@aquaflow.edu`), approve a student pledge (`VERIFIED`), and show a student trying `/admin/overview` receives **`403 Forbidden`**. Download a simulator session's **A4 Report** or **`.json.gz`**.
8. **Run Automated Proof Suite:** Run `npm test` to show **6 Jest suites / 45 integration tests** pass live (covering SQL injection prevention via Prisma parameterization, IDOR blocks `403`, OCC `409`, refresh token reuse attack revocation `401`, and concurrent classroom joins).
