# PROJECT DOCUMENTATION — AquaQuest: Educational Game for Groundwater Conservation

**Project Title:** Educational Game for Groundwater Conservation (*AquaQuest / AquaFlow*)
**Live Deployed Application:** https://aquaquest-groundwater-conservation.onrender.com
**GitHub Repository:** https://github.com/Subu2006/Educational-Game-for-Groundwater-Conservation
**Academic Course Alignment:** INT222 — Advanced Web Development (Units I–VI)

> **Security Note:** Never commit private passwords, database URIs with embedded credentials, JWT secrets, or LLM API keys to version control. Configure secrets only inside your private gitignored `server/.env` file locally and in Render Dashboard **Environment** in production.

---

## 1. Project Overview & Real-World Purpose

**AquaQuest** transforms abstract subsurface hydrogeology into an interactive, science-backed learning game where students balance extraction, rainwater harvesting, crop policy, and pollution remediation across realistic river basins.

### Key Capabilities
- **PRANA: Living Oasis (`/sanctuary`):** Real-time 60fps ecosystem simulation with Web Audio soundscape (`sanctumAudio.js`), drifting monsoon clouds, leak-fixing streaks, 5 progressively blooming landmarks, downloadable PNG posters, and global leaderboard (`SanctuaryRun`).
- **Phaser 3 2.5D Split X-Ray Watershed Simulator (`/simulator`):** Switch live between Surface View and Subsurface Aquifer X-Ray View (`PhaserWatershedGame.jsx`), inspect cones of depression, enact conservation policies, run **+20-year Future Vision**, and log multi-season turns with Optimistic Concurrency Control (`version`).
- **Drop-by-Drop Soil Carver Physics Game (`/drop-by-drop`):** 60fps HTML5 particle-grid game across 5 Indian watersheds with soil carving, clay dams, bio-filtration, Dewdrop Stars (`DropByDropProgress`), and standalone portable HTML5 editions (`/standalone/*.html`).
- **Three.js 3D Village & Subsurface X-Ray Explorer (`/village-3d`):** WebGL 3D basin digital twin synced live with volumetric mass-balance physics (`watershedBalanceService.js`).
- **Hydro-Lab, Pollution Detective & CGWB 2025 Explorer (`/hydro-lab`):** Cutaway aquifer physics sandbox (Darcy's Law, Specific Yield, Ghyben-Herzberg), 4 contamination forensics cases (`DetectiveAttempt`), India CGWB 2025 assessment data, and 5-pillar Sustainability Engine.
- **Open-Access BIS 1172 Rooftop RWH & Campus Audit Tool (`/water-audit`):** Institutional harvesting calculation, leakage estimation, live climate rainfall lookup, and persistent `WaterAudit` records.
- **Shared Basin Real-Time Co-Op Classroom (`/classroom`):** Multi-role Socket.IO room (`Farmer`, `Mayor`, `Industrialist`, `Hydrologist`) with live teacher-triggered drought/chemical crises.
- **AquaMentor (Neer AI) Grounded Tutor (`/ai-advisor`):** Vector Embeddings + Cosine Similarity Retrieval-Augmented Generation supporting Google Gemini (`gemini-3.5-flash-lite`), OpenAI (`gpt-4o-mini`), and a zero-key deterministic TF-IDF Vector engine over `server/data/hydrologyCorpus.json`.
- **Three Role-Based Dashboards:** Student Learning Cockpit (`/dashboard`), Teacher Command Center with Misconception Heatmap & AI Quiz Authoring (`/teacher`), and Admin Governance & Backup Console (`/admin`).

---

## 2. System Architecture

```mermaid
flowchart TD
    User["Student / Teacher / Admin Browser"]
    Client["Frontend React SPA (client/src/) - React 18, Phaser 3, Three.js, Tailwind CSS"]
    Services["API & Realtime Clients (client/src/services/api.js & socket.js)"]
    Server["Backend Node.js + Express + Socket.IO Server (server/server.js)"]
    MW["Middleware Layer: Helmet, CORS, Rate Limit, auth.js (JWT), rbac.js, validators/index.js"]
    Ctrl["11 Controllers (server/controllers/*.js) & 8 Services (server/services/*.js)"]
    PG[("PostgreSQL via Prisma ORM - Structured Accounts, Sessions, Quizzes, XP Ledger")]
    Mongo[("MongoDB Atlas via Mongoose ODM - Telemetry Series, Audits, Scenarios, Cards")]
    AI["AI RAG Pipeline: TF-IDF / OpenAI Embeddings -> Gemini 3.5 / GPT-4o-mini / Offline Engine"]

    User --> Client --> Services
    Services -->|HTTPS REST + Cookies| Server
    Services -->|WebSockets| Server
    Server --> MW --> Ctrl
    Ctrl --> PG
    Ctrl --> Mongo
    Ctrl --> AI
```

---

## 3. Repository Structure & Folder Evaluation

### Folder Retention Rationale
We evaluated restructuring top-level directories (`client/` → `frontend/`, `server/` → `backend/`, extracting `database/`). Retaining the clean monorepo layout (`client/`, `server/`, `standalone/`, `docs/`) is technically stronger here because:
1. Build and deployment scripts (`package.json`, `render.yaml`, `Dockerfile`, `.github/workflows/ci.yml`) depend directly on `npm --prefix server` and `npm --prefix client`.
2. Prisma CLI resolves `@prisma/client` inside `server/node_modules` cleanly alongside `server/prisma/schema.prisma`.
3. Every concern is already clearly isolated into dedicated subdirectories inside `client/`, `server/`, and `docs/`.

### Exact File-by-File Map

```text
Educational-Game-for-Groundwater-Conservation/
├── client/                        # FRONTEND (React 18 + Vite + Tailwind + Phaser 3 + Three.js)
│   ├── index.html                 # Root HTML shell, manifest & responsive meta
│   ├── public/                    # manifest.webmanifest & sw.js (PWA service worker)
│   ├── vite.config.js             # Vite build chunking & /api + /socket.io dev proxy
│   └── src/
│       ├── main.jsx               # React root + BrowserRouter + AuthProvider + SW registration
│       ├── App.jsx                # Route definitions for all 14 application views
│       ├── index.css              # Tailwind setup & aquatic glassmorphism utilities
│       ├── context/AuthContext.jsx# Authentication session provider
│       ├── services/
│       │   ├── api.js             # Fetch wrapper, Bearer + HTTP-only cookies, 401 refresh rotation
│       │   └── socket.js          # Socket.IO client singleton
│       ├── components/            # Reusable UI (Navbar, Footer, AuthModal, PhaserWatershedGame, FutureVisionModal, etc.)
│       ├── pages/                 # All 14 screen components (Home, GameSimulator, AquaSanctumPage, DropByDropPage, Village3DPage, HydroLabPage, Missions, QuizArena, LiveClassroom, AIAdvisorPage, WaterAuditPage, StudentDashboard, TeacherDashboard, AdminDashboard)
│       └── utils/                 # Client guest simulation & procedural Web Audio synthesis
│
├── server/                        # BACKEND, DATABASE & GAME ENGINE (Node.js + Express + Prisma + Mongoose)
│   ├── server.js                  # HTTP server, Express middleware stack, Socket.IO, SPA serving
│   ├── config/
│   │   ├── prisma.js              # PrismaClient singleton (PostgreSQL / SQLite)
│   │   └── mongo.js               # Mongoose Atlas connector + local_document_store.json fallback
│   ├── prisma/
│   │   ├── schema.prisma          # Normalized relational schema (24 models)
│   │   ├── postgres_init.sql      # Reference PostgreSQL DDL script
│   │   └── dev.db                 # Local SQLite file for CI / offline tests (gitignored)
│   ├── models/mongoose/           # MongoDB Mongoose schemas & repository wrappers
│   │   ├── AquiferTelemetry.js    # Time-series piezometer & geochemistry telemetry
│   │   ├── WaterAudit.js          # Campus BIS 1172 RWH audits + computed virtuals
│   │   ├── ScenarioDocument.js    # Teacher/community custom scenarios (slug + ObjectId lookup)
│   │   └── KnowledgeCard.js       # Unlockable Hydro-Journal science cards
│   ├── routes/api/
│   │   ├── v1/index.js            # Mounts 11 modular REST routers + GET /api/v1/health
│   │   └── v2/index.js            # Multi-horizon simulation forecast API (/api/v2/*)
│   ├── middleware/                # auth.js (JWT + cookies), rbac.js (roles), errorHandler.js
│   ├── validators/index.js        # express-validator request payload rules
│   ├── controllers/               # 11 route controllers handling HTTP + Prisma transactions / Mongoose calls
│   ├── services/                  # SimulationEngine, watershedBalanceService, aiAdvisorService, socketService, rawWsService, exportService, gameEventManager, httpTelemetryMicroservice
│   ├── data/                      # hydrologyCorpus.json, scenariosCatalog.js, cgwbData2025.js, detectiveCases.js
│   ├── scripts/
│   │   ├── syncPrismaProvider.js  # Auto-aligns schema.prisma provider with DATABASE_URL (postgresql vs sqlite)
│   │   ├── seed.js                # Full database initializer (PostgreSQL + MongoDB)
│   │   └── ensureSeed.js          # Non-destructive startup bootstrap for Render/Docker
│   └── tests/                     # 7 automated Jest + Supertest + Socket.IO + WS suites (52 tests)
│
├── standalone/                    # Self-contained offline HTML5 game editions
├── docs/                          # Deep-dive engineering guides (Architecture, API, Viva, Syllabus, Team)
├── .github/workflows/ci.yml       # GitHub Actions CI test & build pipeline
├── Dockerfile & docker-compose.yml# Containerized deployment configuration
├── render.yaml                    # Render Blueprint (aquaquest-postgres + Node web service)
├── .env.example & server/.env.example
├── PROJECT_DOCUMENTATION.md       # This master project handbook
└── README.md
```

---

## 4. Dual-Database Architecture & Inspection Guide

Why both **PostgreSQL** and **MongoDB** are intentionally used:

| Aspect | PostgreSQL (`aquaflow` / Render `aquaquest-postgres`) | MongoDB Atlas (`aquaflow_telemetry`) |
| :--- | :--- | :--- |
| **Role** | **Relational Core Ledger** | **Flexible Telemetry & Document Store** |
| **ODM/ORM** | Prisma ORM (`server/prisma/schema.prisma`) | Mongoose ODM (`server/models/mongoose/*.js`) |
| **Stored Data** | `User`, `UserProfile` (1:1), `RefreshToken`, `GameSession` + `SimulationTurn` (1:N), `DropByDropProgress`, `SanctuaryRun`, `Quiz` + `QuizQuestion` + `QuizAttempt`, `LearningAssessment`, `ConservationPledge`, `KnowledgeDiscovery`, `DetectiveAttempt`, `Achievement` + `UserAchievement` (M:N), `Classroom` + `ClassroomStudent` + `ClassroomChallenge`, `Challenge` + `ChallengeParticipation`, `Notification`, `AuditLog`, `XPTransaction`. | `aquifertelemetries` (high-frequency depth, Darcy gradient, TDS, extraction/recharge sub-objects), `wateraudits` (BIS 1172 catchment surveys + virtual tank sizing), `scenariodocuments` (custom community levels with nested events), `knowledgecards` (unlockable scientific cards). |
| **Why Used** | Enforces strict foreign-key referential integrity (`ON DELETE CASCADE`), unique keys preventing duplicate XP claims, atomic `prisma.$transaction()`, and `version` column Optimistic Concurrency Control (`409` on concurrent session turns). | Stores variable time-series physics telemetry and nested JSON documents without rigid schema migrations; computes Mongoose virtual fields dynamically (`annualRwhPotentialLiters`, `rwhSelfSufficiencyPercentage`). |
| **Graceful Fallback** | Automatically switches between `postgresql://` (local/Render) and `file:./dev.db` (CI/Docker) via `syncPrismaProvider.js`. | If `MONGODB_URI` is unreachable, falls back transparently to `PERSISTENT_FS_DOCUMENT_STORE` (`server/data/local_document_store.json`). |

### How to Inspect Live Records
1. **PostgreSQL (`aquaflow`) via pgAdmin 4 or Prisma Studio:**
   - **pgAdmin 4:** Expand *Servers → PostgreSQL 18 → Databases → `aquaflow` → Schemas → `public` → Tables* → Right-click `"User"`, `"GameSession"`, `"SimulationTurn"`, `"XPTransaction"`, or `"AuditLog"` → *View/Edit Data → All Rows*.
   - **Prisma Studio:** Run `npm run studio` locally to open the visual editor at `http://localhost:5555`.
2. **MongoDB Atlas (`aquaflow_telemetry`) via Atlas UI or MongoDB Compass:**
   - Open Atlas Cluster **Browse Collections** (or MongoDB Compass) → open database **`aquaflow_telemetry`** → view collections `aquifertelemetries`, `wateraudits`, `scenariodocuments`, and `knowledgecards`.

---

## 5. API Endpoints Reference

Base URL: `/api/v1` (plus `/api/v2` forecasting).

| Module | Endpoint | Method | Access | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **System** | `/health` | `GET` | Public | Live PostgreSQL (`SELECT 1`) & MongoDB Atlas status check |
| **Auth** | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` | `POST` | Public | User creation (1:1 profile), JWT + HTTP-only cookies, SHA-256 token rotation |
| **Auth** | `/auth/me`, `/auth/profile` | `GET`/`PUT` | JWT | Load user session; update `UserProfile` preferences |
| **Simulation** | `/simulation/policies`, `/simulation/water-balance`, `/simulation/future-vision` | `GET`/`POST` | Public | Catalog, volumetric balance, +20-year trajectory projections |
| **Simulation** | `/simulation/start`, `/simulation/active`, `/simulation/turn`, `/simulation/my-sessions` | `GET`/`POST` | JWT | Stateful aquifer simulation with OCC turn locking & telemetry writes |
| **Scenarios** | `/scenarios/prebuilt`, `/scenarios/prebuilt/:id`, `/scenarios/cgwb-data` | `GET` | Public | 8 story campaign chapters & CGWB 2025 statistics |
| **Scenarios** | `/scenarios/custom`, `/scenarios/custom/:id` | `GET`/`POST`/`PUT`/`DELETE` | Public GET / JWT Write | Custom community scenario CRUD in MongoDB (`ScenarioDocument`) |
| **Telemetry** | `/telemetry/sessions/:sessionId`, `/telemetry/audits`, `/telemetry/audits/my`, `/telemetry/audits/:id` | `GET`/`POST`/`DELETE` | JWT | Piezometer time-series & Campus BIS 1172 Water Audits in MongoDB |
| **AI Advisor** | `/ai-advisor/status`, `/ai-advisor/ask`, `/ai-advisor/hint`, `/ai-advisor/explain` | `GET`/`POST` | Public | AI provider status, RAG Q&A (Gemini / OpenAI / Local TF-IDF), Socratic hints |
| **AI Authoring** | `/ai-advisor/generate-quiz` | `POST` | Teacher/Admin | AI-assisted MCQ quiz draft builder |
| **Quizzes** | `/quizzes`, `/quizzes/:id`, `/quizzes/submit`, `/quizzes/custom` | `GET`/`POST` | Public/JWT/Teacher | Quizzes, grading, XP awards (`XPTransaction`), teacher quiz publishing |
| **Learning** | `/learning/knowledge-cards`, `/learning/detective-cases`, `/learning/detective-cases/solve`, `/learning/assessment`, `/learning/pledges`, `/learning/challenges`, `/learning/drop-by-drop/complete`, `/learning/sanctuary/complete`, `/learning/climate-rainfall` | `GET`/`POST`/`PATCH` | Public/JWT | Cards, Detective lab, Pre/Post Impact, Pledges, Challenges, Drop-by-Drop, Oasis, Open-Meteo rainfall |
| **Classrooms** | `/classrooms`, `/classrooms/join`, `/classrooms/my`, `/classrooms/challenges` | `GET`/`POST` | JWT/Teacher | Cohort creation with PINs, student enrollment, assigned scenarios |
| **Analytics** | `/analytics/leaderboard`, `/analytics/dashboard`, `/analytics/teacher`, `/analytics/xp-ledger` | `GET` | Public/JWT/Teacher | Student radar/impact, Teacher misconception heatmap, XP ledger |
| **Exports** | `/export/sessions/:id/{gzip,csv,html}`, `/export/classrooms/:id/csv`, `/export/certificates/:name.svg` | `GET` | JWT (Cert: Public) | Zlib Gzip streams, CSV cohort reports, A4 HTML summaries, SVG certificates |
| **Admin** | `/admin/overview`, `/admin/users`, `/admin/users/:id/role`, `/admin/audit-logs`, `/admin/tables`, `/admin/tables/:tableName`, `/admin/scenarios/:id`, `/admin/backup` | `GET`/`PATCH`/`DELETE` | Admin Only | System telemetry, RBAC role control, Live Database Explorer (24 PostgreSQL tables + 4 MongoDB collections), moderation, full Gzipped DB backup |

*(Additional detailed references are available in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).)*

---

## 6. Environment Variables & Deployment Configuration

Copy [server/.env.example](server/.env.example) to `server/.env` locally (never commit `server/.env`):

| Variable | Requirement | Purpose |
| :--- | :--- | :--- |
| `PORT` | Default `5000` | Express server port (`5000` locally, auto-injected by Render in production) |
| `NODE_ENV` | `development` / `production` | Controls cookie handling, build mode, and logging |
| `DATABASE_URL` | **Required** | PostgreSQL URI (`postgresql://USER:PASSWORD@HOST:5432/aquaflow?schema=public`) or SQLite (`file:./dev.db`) |
| `MONGODB_URI` | Recommended | MongoDB Atlas SRV URI (`mongodb+srv://USER:PASSWORD@CLUSTER/aquaflow_telemetry?retryWrites=true&w=majority`) |
| `JWT_SECRET` | **Required** | Secret signing access JWTs (`generateValue: true` on Render) |
| `JWT_REFRESH_SECRET` | **Required** | Secret signing refresh JWTs (`generateValue: true` on Render) |
| `SESSION_SECRET` | **Required** | Express session signing secret (`generateValue: true` on Render) |
| `GEMINI_API_KEY` | Optional | Google AI Studio key enabling `gemini-3.5-flash-lite` RAG answers & quiz drafts |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite` with automatic fallback chain |
| `OPENAI_API_KEY` | Optional | OpenAI key enabling `gpt-4o-mini` & `text-embedding-3-small` |
| `CLIENT_URL` | Local Dev | Frontend origin (`http://localhost:5173`) for CORS |
| `RENDER_EXTERNAL_URL` | Auto on Render | Production service origin |

### Cloud Deployment (GitHub -> Render)
Configured in [render.yaml](render.yaml):
- **Managed Database:** `aquaquest-postgres` (`aquaflow` PostgreSQL DB) wired via `fromDatabase` to `DATABASE_URL`.
- **Build Command:** `NODE_ENV=development npm run build:deploy` (installs packages, runs `syncPrismaProvider.js && prisma generate`, builds React + Phaser + Three.js into `client/dist/`).
- **Start Command:** `npm run start:deploy` (runs `prisma db push --accept-data-loss`, `ensureSeed.js` to bootstrap relational + MongoDB collections non-destructively, then boots `server/server.js`).

---

## 7. Local Setup & Verification Commands

```powershell
# 1. Install dependencies across root, server, and client
npm run install:all

# 2. Push schema & seed PostgreSQL + MongoDB Atlas
npm --prefix server run prisma:push
npm run seed

# 3. Verify automated tests (7 suites, 52 tests) & client production build
npm test
npm run build

# 4. Run full-stack development server (Backend :5000 + Frontend :5173)
npm run dev
```

### Pre-Seeded Demo Accounts
- **Student:** `student@aquaflow.edu` / `Student@123`
- **Teacher:** `teacher@aquaflow.edu` / `Teacher@123`
- **Admin:** `admin@aquaflow.edu` / `Admin@123`
- **Shared Classroom PIN:** `AQUA42`

---

## 8. Step-by-Step Faculty Practical Demonstration Sequence

Follow this exact flow to prove live Frontend → API → Backend → PostgreSQL/MongoDB → Frontend updates:

1. **Register & Verify PostgreSQL Record:**
   - Open Sign In → **Register**, create a fresh Student account -> `POST /api/v1/auth/register` runs `prisma.$transaction()` creating rows in `"User"`, `"UserProfile"`, `"RefreshToken"`, and `"AuditLog"`.
   - Show the new student row immediately in **pgAdmin 4** (`public."User"`) or **Admin Console (`/admin`)**.
2. **Start & Complete Simulation Turn (Writes BOTH PostgreSQL & MongoDB):**
   - Navigate to `/missions` -> Launch Chapter 2 (**Sunderpur Village**) -> `POST /api/v1/simulation/start` creates a PostgreSQL `"GameSession"`.
   - Toggle Underground X-Ray view, select **Precision Drip Irrigation** + **Rooftop RWH**, click **Advance Season** -> `POST /api/v1/simulation/turn` increments `version` (OCC) in `"GameSession"`, inserts a `"SimulationTurn"` in PostgreSQL, and saves a telemetry reading in MongoDB `aquifertelemetries`.
3. **Campus Water Audit (MongoDB Atlas CRUD + Challenge Verification):**
   - Open `/water-audit`, select **Pune**, adjust roof area, click **Save Water Audit Report** -> `POST /api/v1/telemetry/audits` inserts a `wateraudits` document in MongoDB Atlas. Show the document in **Atlas Collections** (or Saved Audits list below the form).
4. **Verify Dashboard Persistence & Student Report:**
   - Open **Student Cockpit (`/dashboard`)** -> verify saved simulation session, Competency Radar, Weekly Watershed Challenge verification (`Verify & Claim XP` checks PostgreSQL + MongoDB `wateraudits`), and **Immutable XP Audit Ledger**.
5. **Show Real-Time Socket.IO & AI Pipeline:**
   - Open `/classroom` in two tabs (Teacher + Student, PIN `AQUA42`), trigger an **El Niño Drought Shock** from Teacher, submit conservation in Student -> show instant WebSocket broadcast.
   - Open `/ai-advisor`, show the live **AI Pipeline** indicator (Google Gemini / Grounded Vector RAG) and ask *"Explain Darcy's Law"* in both **Detailed** and **Dr. Jal Socratic** modes.

*(See also [docs/FACULTY_DEMO_AND_DB_GUIDE.md](docs/FACULTY_DEMO_AND_DB_GUIDE.md) and [docs/VIVA_VOCE_PREPARATION.md](docs/VIVA_VOCE_PREPARATION.md) for 50+ detailed INT222 oral exam questions.)*
