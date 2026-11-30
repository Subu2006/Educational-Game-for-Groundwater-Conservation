# AquaFlow: Four-Member Team Work Distribution & Collaboration Plan

This document establishes the official division of responsibilities, deliverable ownership, RACI matrix, Git workflow, and individual viva defense guides for the four engineering students developing **AquaFlow**.

---

## 1. Team Role & Ownership Summary

```
┌──────────────────────────────────────────────────────────────────────────┐
│                             TEAM STRUCTURE                               │
├───────────────────┬───────────────────┬───────────────────┬──────────────┤
│     MEMBER 1      │     MEMBER 2      │     MEMBER 3      │   MEMBER 4   │
│  Frontend & UI/UX │   Backend & APIs  │  Database & Data  │ Sim & Engine │
│     Lead Dev      │     Lead Dev      │     Lead Dev      │   Lead Dev   │
└───────────────────┴───────────────────┴───────────────────┴──────────────┘
```

| Member | Primary Role | Core Ownership & Deliverables | Primary AWD Units |
| :--- | :--- | :--- | :--- |
| **Member 1** | **Frontend & UI/UX Engineer** | React application architecture, Tailwind CSS design system, responsive layouts, interactive Canvas/SVG `AquiferVisualizer`, student & teacher dashboards, quiz arena UI, and accessibility. | Unit II (HTTP Consumption), Unit III (Client Sockets) |
| **Member 2** | **Backend & API Engineer** | Node.js Express server setup, REST API routing (`/api/v1`), `express-validator` middleware chains, JWT authentication, RBAC authorization, and centralized error handling (`AppError`). | Unit I (Node.js Basics), Unit II (Express Services), Unit III (JWT/Security) |
| **Member 3** | **Database & Data Engineer** | Prisma ORM schema design (`schema.prisma`), relational modeling, SQLite/PostgreSQL configuration, Mongoose schemas (`AquiferTelemetry`, `WaterAudit`), database seeding (`seed.js`), and pagination queries. | Unit IV (MongoDB/Mongoose), Unit V (PostgreSQL/Prisma) |
| **Member 4** | **Game Mechanics, Simulation & AI Engineer** | Groundwater hydrological balance engine (`simulationEngine.js`), Darcy’s law calculations, Socket.IO real-time classroom service, AquaMentor AI assistant with heuristic fallback, and Zlib streaming export. | Unit I (Streams & Zlib, EventEmitters), Unit III (WebSockets), Unit VI (Testing & AI) |

---

## 2. Detailed Task Allocation & Deliverables

### Member 1: Frontend & UI/UX Engineer
- **Core Responsibilities:**
  1. Setup Vite + React application structure with Tailwind CSS, custom aquatic color palette, and glassmorphic styling.
  2. Implement the interactive **`AquiferVisualizer` component**: Canvas/SVG rendering sky weather, surface agriculture, urban buildings, check dams, vadose zone, animated water table line, cone of depression, and observation piezometer gauge.
  3. Build responsive pages: `Home.jsx`, `GameSimulator.jsx`, `Missions.jsx`, `QuizArena.jsx`, `LiveClassroom.jsx`, `StudentDashboard.jsx`, `TeacherDashboard.jsx`, `AIAdvisorPage.jsx`, and `WaterAuditPage.jsx`.
  4. Develop reusable components: `Navbar.jsx`, `Footer.jsx`, `MetricCard.jsx`, `PolicyCard.jsx`, `CGWBStatusBadge.jsx`, `AuthModal.jsx`, and `SyllabusModal.jsx`.
  5. Manage client state with React Context (`AuthContext.jsx`) and API communication wrapper (`api.js`).
- **Files Owned:**
  - `client/src/components/*`
  - `client/src/pages/*`
  - `client/src/context/AuthContext.jsx`
  - `client/src/services/api.js`
  - `client/src/index.css`, `client/tailwind.config.js`

---

### Member 2: Backend & API Engineer
- **Core Responsibilities:**
  1. Initialize Express.js application architecture, middleware stack (Helmet, CORS, Morgan, Body Parsers), and HTTP server entrypoint (`server/server.js`).
  2. Implement modular API routing under `/api/v1` for authentication, simulation, scenarios, quizzes, classrooms, analytics, and audits.
  3. Implement declarative request validation using `express-validator` for all incoming POST/PUT request bodies (`server/validators/index.js`).
  4. Design and implement secure JWT authentication: token issuance, token verification middleware (`authenticateJWT`), and password hashing with `bcryptjs`.
  5. Implement Role-Based Access Control (`requireRole(['TEACHER', 'ADMIN'])`) protecting administrative routes.
  6. Implement centralized error handling middleware (`errorHandler.js`) with custom `AppError` and standard HTTP status code envelopes.
- **Files Owned:**
  - `server/server.js`
  - `server/routes/api/v1/*`
  - `server/controllers/authController.js`
  - `server/controllers/classroomController.js`
  - `server/controllers/analyticsController.js`
  - `server/middleware/auth.js`, `server/middleware/rbac.js`, `server/middleware/errorHandler.js`
  - `server/validators/index.js`

---

### Member 3: Database & Data Engineer
- **Core Responsibilities:**
  1. Architect the relational data model in Prisma ORM (`server/prisma/schema.prisma`): 11 relational entities including `User`, `Classroom`, `ClassroomStudent`, `GameSession`, `Quiz`, `QuizQuestion`, `QuizAttempt`, `Achievement`, and `AuditLog`.
  2. Configure SQLite for zero-dependency local execution and document 1-step switch to PostgreSQL for enterprise production.
  3. Implement Mongoose document models for high-frequency groundwater telemetry (`AquiferTelemetry.js`), custom scenarios (`ScenarioDocument.js`), and school water balance sheets (`WaterAudit.js`).
  4. Build unified data access repositories with Mongoose query optimization, `.lean()`, `.skip()`, and `.limit()` pagination.
  5. Create and execute database seeder (`server/scripts/seed.js`) populating default accounts (Student, Teacher, Admin), 10 achievements, 4 full quizzes, sample classroom, and initial game history.
- **Files Owned:**
  - `server/prisma/schema.prisma`
  - `server/config/prisma.js`
  - `server/config/mongo.js`
  - `server/models/mongoose/*`
  - `server/controllers/telemetryController.js`
  - `server/scripts/seed.js`

---

### Member 4: Game Mechanics, Simulation & AI Engineer
- **Core Responsibilities:**
  1. Formulate scientifically grounded hydrogeological simulation physics (`server/services/simulationEngine.js`): water balance equations, Darcy’s law, sector water consumption (Agriculture, Domestic, Industry), artificial recharge mechanisms, and CGWB aquifer stress classification.
  2. Implement Node.js core `EventEmitter` (`gameEventManager.js`) for asynchronous decoupled domain alerts (`ALARM_LOW_WATER_TABLE`, `ALARM_OVER_EXPLOITATION`, `ACHIEVEMENT_UNLOCKED`).
  3. Implement real-time Socket.IO service (`server/services/socketService.js`): classroom room management, live crisis broadcasts, and real-time synchronized leaderboard updates.
  4. Develop AquaMentor AI tutor (`aiAdvisorService.js`): integrating Gemini API with a deterministic 50+ topic hydrological heuristic knowledge base fallback.
  5. Implement Node.js streams and Zlib Gzip compression (`exportService.js`): streaming `.json.gz` audit reports and `.csv` telemetry.
  6. Author automated test suite (`server/tests/api.test.js`) verifying 13 test suites with Jest and Supertest.
- **Files Owned:**
  - `server/services/simulationEngine.js`
  - `server/services/gameEventManager.js`
  - `server/services/socketService.js`
  - `server/services/aiAdvisorService.js`
  - `server/services/exportService.js`
  - `server/controllers/simulationController.js`, `quizController.js`, `aiAdvisorController.js`, `exportController.js`
  - `server/tests/api.test.js`

---

## 3. RACI Responsibility Matrix

| Deliverable / Workstream | Member 1 (Frontend) | Member 2 (Backend) | Member 3 (Database) | Member 4 (Simulation) |
| :--- | :---: | :---: | :---: | :---: |
| **UI/UX Design System & Theme** | **Accountable / Responsible** | Consulted | Informed | Consulted |
| **Aquifer Cross-Section Visualizer** | **Responsible** | Informed | Informed | **Accountable** |
| **Express Server Architecture & Routes** | Consulted | **Accountable / Responsible** | Consulted | Consulted |
| **Request Validation & Security Middleware** | Informed | **Accountable / Responsible** | Consulted | Consulted |
| **Prisma Relational Database Schema** | Informed | Consulted | **Accountable / Responsible** | Consulted |
| **Mongoose Telemetry & Document Store** | Informed | Consulted | **Accountable / Responsible** | Consulted |
| **Hydrological Simulation Physics** | Consulted | Informed | Informed | **Accountable / Responsible** |
| **Socket.IO Real-Time Classroom Service** | **Responsible (Client)** | Informed | Informed | **Accountable (Server)** |
| **AquaMentor AI Assistant & Fallback** | Consulted | Informed | Informed | **Accountable / Responsible** |
| **Streams & Zlib Compression Export** | Informed | Informed | Informed | **Accountable / Responsible** |
| **Automated Testing Suite (Jest/Supertest)**| Consulted | Consulted | Consulted | **Accountable / Responsible** |
| **Database Seeding & Initial Datasets** | Informed | Consulted | **Accountable / Responsible** | Consulted |

*RACI Legend: R = Responsible for doing the work; A = Accountable for the final quality; C = Consulted for inputs; I = Informed of progress.*

---

## 4. GitHub Branching and Pull Request Workflow

1. **Branch Naming Standard:**
   - `feat/frontend-aquifer-canvas` (Member 1)
   - `feat/backend-auth-middleware` (Member 2)
   - `feat/database-prisma-models` (Member 3)
   - `feat/simulation-hydrology-physics` (Member 4)
2. **Pull Request Protocol:**
   - Every PR must pass all 13 automated Jest tests (`npm test`) before merge.
   - Code must follow ES6+ and standard project conventions.
   - At least one cross-functional team member must review and approve each PR.
3. **Integration Milestones:**
   - **Sprint 1:** Database models (Member 3) + Express scaffolding (Member 2).
   - **Sprint 2:** Simulation engine (Member 4) + Frontend layout & Canvas (Member 1).
   - **Sprint 3:** API integration, Auth Context, Quizzes, and Socket.IO.
   - **Sprint 4:** Automated testing, Zlib streaming, AI Advisor, and final documentation.

---

## 5. Individual Member Viva Defense Guides

### Member 1 (Frontend):
- **Q:** *How does the `AquiferVisualizer` component dynamically calculate the water table position?*
- **A:** It maps the hydrogeological depth in meters below ground level (`currentWaterTable`, 2m to 50m) to SVG coordinate Y-offsets (110px to 320px). When pumping over-draft occurs, it modifies the quadratic bezier curve path to render a cone of depression under the agricultural borewell.

### Member 2 (Backend):
- **Q:** *How does your centralized error middleware distinguish between operational errors and system crashes?*
- **A:** We created a custom `AppError` class that tags expected errors with `isOperational: true` and an HTTP status code. The middleware checks for Prisma codes (`P2002` duplicate key), Mongoose validation errors, and token errors, formatting them into clean JSON without leaking stack traces in production.

### Member 3 (Database):
- **Q:** *Why did you choose Prisma ORM alongside Mongoose instead of storing everything in one database?*
- **A:** Relational data (users, role memberships, classroom enrollment, quiz grading records) requires ACID transactions, foreign key constraints, and relational integrity—best handled by Prisma. Telemetry time-series and custom scenario trees are flexible, high-frequency JSON documents—ideal for Mongoose with virtual getters and lean queries.

### Member 4 (Simulation & AI):
- **Q:** *Explain the scientific equation used in the simulation engine to update water table depth.*
- **A:** It is based on the unconfined aquifer water balance formula: $\Delta S = \text{Annual Recharge} - \text{Annual Extraction}$. The change in hydraulic head is given by $\Delta Head = \Delta S / (\text{Basin Area} \times S_y)$, where $S_y$ is the Specific Yield (set to 0.12 for Deccan basalt alluvium).

