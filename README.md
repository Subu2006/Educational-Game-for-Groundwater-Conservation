# 🌊 AquaFlow: Educational Game for Groundwater Conservation, Management, and Sustainable Water Usage

[![Build Status](https://img.shields.io/badge/Build-Passing-emerald?style=for-the-badge&logo=github)](https://github.com)
[![Automated Tests](https://img.shields.io/badge/Tests-13%2F13%20Passed-teal?style=for-the-badge&logo=jest)](https://jestjs.io)
[![Course](https://img.shields.io/badge/Course-AWD%20INT222-blue?style=for-the-badge)](docs/SYLLABUS_MAPPING.md)
[![Node.js](https://img.shields.io/badge/Node.js-v24.19-green?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![Database](https://img.shields.io/badge/Prisma%20ORM-PostgreSQL%20%7C%20SQLite-indigo?style=for-the-badge&logo=prisma)](https://prisma.io)
[![Document Store](https://img.shields.io/badge/Mongoose-MongoDB-emerald?style=for-the-badge&logo=mongodb)](https://mongoosejs.com)
[![Real-Time](https://img.shields.io/badge/Socket.IO-Real--Time-black?style=for-the-badge&logo=socket.io)](https://socket.io)

---

## 📌 Executive Summary & Problem Statement

Groundwater is the hidden lifeline of global civilization, accounting for over **85% of rural drinking water** and **64% of agricultural irrigation** in arid and semi-arid regions. However, unmetered agricultural electricity subsidies, water-intensive monoculture cropping (flooded paddy, sugarcane), rapid urban concretization, and unmonitored industrial effluent discharges have precipitated an unprecedented underground crisis. Over **1,200 administrative blocks** are currently categorized as *Over-Exploited* or *Critical* by the **Central Ground Water Board (CGWB)**, facing irreversible land subsidence, dry observation wells, and geogenic fluoride and arsenic poisoning.

**AquaFlow** transforms dry hydrological textbooks into an engaging, high-fidelity full-stack educational simulation platform. Players step into the role of a Watershed Conservation Commissioner managing a 100 km² basin across seasonal hydrological cycles. By balancing agricultural demand, municipal distribution leaks, and industrial effluent treatments against artificial recharge infrastructure (check dam cascades, rooftop rainwater harvesting, recharge shafts), students observe the immediate physical, chemical, and economic consequences of their decisions.

---

## ✨ Key Features & Highlights

### 1. Dynamic Hydrogeological Cross-Section Simulator
- **Visual Physical Stratigraphy:** Interactive SVG/Canvas cross-section rendering the vadose zone, unconfined aquifer, impermeable bedrock, observation piezometers, and farm tube wells.
- **Physics-Grounded Balance:** Direct implementation of Darcy’s Law, unconfined Specific Yield ($S_y = 0.12$), and CGWB extraction formulas.
- **Dynamic Cone of Depression:** Visualizes localized water table depression cones around heavy agricultural borewell pumping.
- **Hydrochemical Quality Dynamics:** Simulates deep mineral dissolution (Total Dissolved Solids and Fluoride spikes) when the water table sinks below 30 mbgl.

### 2. Story-Driven Scenario Missions
- **Mission 1: The Vanishing Wells of Sunderpur (Rural Agriculture):** Combat a borewell race and transition farmers from flood-irrigated sugarcane to climate-hardy nutri-millets (Ragi, Bajra) and check dams.
- **Mission 2: The Concrete Sponge of Neer City (Urban Infrastructure):** Transform impermeable asphalt into an urban sponge city with rooftop rainwater harvesting and acoustic pipe leak detection.
- **Mission 3: The Toxic Plume of Udyog Nagar (Industrial Pollution):** Enforce industrial Zero Liquid Discharge (ZLD) effluent treatment to drop aquifer TDS below 500 mg/L.
- **Mission 4: The 1000-Day Drought of Maru Pradesh (Climate Crisis):** Survive consecutive deficit monsoon years through traditional stepwells (baolis) and community water rationing.

### 3. Interactive Quiz Arena & Knowledge Checks
- Categorized by topic: *Aquifers & Darcy Hydraulics*, *Rainwater Harvesting Engineering*, *Micro-Irrigation & Crop Footprints*, and *Groundwater Law & Pollution*.
- Instant scientific feedback with field practical tips, score rewards, XP level advancement, and unlockable achievement badges.

### 4. Real-Time Multiplayer Classroom Cohorts (Socket.IO)
- Instructors create synchronized live classroom challenge rooms (e.g., Room PIN: `AQUA42`).
- Instructors broadcast synchronized climate shocks (e.g., "El Niño 45% Rainfall Deficit Emergency").
- Students submit allocations within a live countdown; the server recalculates the average community water table and broadcasts a real-time sorted leaderboard to all screens.
- Live classroom communication chat channel.

### 5. AquaMentor AI Learning Assistant
- Natural language hydrogeology mentor integrating the **Google Gemini API**.
- Includes an internal **Hydrological Expert Heuristic Engine fallback** (50+ domain topics + dynamic simulation diagnosis), ensuring 100% functionality even without internet connectivity or paid API keys.

### 6. Institutional & Domestic Water Audit Calculator
- Bureau of Indian Standards (BIS 1172) compliant calculator for schools and residential campuses.
- Sizes rooftop catchment areas, calculates annual rainwater harvesting potential, analyzes plumbing fixture leakage losses, and calculates a Water Self-Sufficiency Index.

### 7. Unit I Streams & Zlib Compression
- 1-click download of `.json.gz` audit reports streamed through `zlib.createGzip()` with `Content-Encoding: gzip`.
- CSV telemetry streaming via Node.js Transform streams.

---

## 🎓 Academic Alignment: AWD INT222 Syllabus Mapping

AquaFlow is engineered to demonstrate every unit of the **Advanced Web Development (INT222)** syllabus:

- **Unit I (Node.js Fundamentals & Data I/O):**
  - Core modules (`events`, `zlib`, `stream`, `http`, `path`, `crypto`).
  - Decoupled `EventEmitter` in `server/services/gameEventManager.js` for low water table alarms and achievement unlocks.
  - Streams & Zlib Gzip compression in `server/services/exportService.js` streaming `.json.gz` reports.
- **Unit II (Express & HTTP Services):**
  - Modular routers mounted under `/api/v1`.
  - Declarative request validation with `express-validator` (`server/validators/index.js`).
  - Centralized error handling middleware with custom `AppError` and standard HTTP status envelopes (`400`, `401`, `403`, `404`, `409`, `422`, `500`).
- **Unit III (Real-Time Communication, Auth & Security):**
  - Socket.IO multiplayer classroom service (`server/services/socketService.js`).
  - Stateless JWT authentication and bcrypt password hashing (10 salt rounds).
  - Role-Based Access Control (`requireRole(['TEACHER', 'ADMIN'])`).
  - Security headers via `helmet` and CORS protection.
- **Unit IV (MongoDB & Mongoose):**
  - Mongoose document schemas (`AquiferTelemetry`, `ScenarioDocument`, `WaterAudit`).
  - Virtual properties (`stressCategory`, `annualRwhPotentialLiters`).
  - Optimized pagination using `.skip()`, `.limit()`, and `.lean()`.
- **Unit V (PostgreSQL & Prisma ORM):**
  - Multi-table relational schema with cascade deletes, foreign keys, and indexes (`server/prisma/schema.prisma`).
  - Configured by default for SQLite for zero-config portable local execution, with a 1-step switch to PostgreSQL (`DATABASE_URL=postgresql://...`).
- **Unit VI (Testing, Deployment & LLM Integration):**
  - Automated test suite with 13 tests passing using `Jest` and `Supertest` (`server/tests/api.test.js`).
  - AquaMentor AI assistant with Gemini LLM integration and deterministic heuristic fallback.

*For detailed code file mappings and viva voce answers, refer to [docs/SYLLABUS_MAPPING.md](docs/SYLLABUS_MAPPING.md) and [docs/VIVA_VOCE_PREPARATION.md](docs/VIVA_VOCE_PREPARATION.md).*

---

## 🛠️ Technology Stack

| Layer | Technology | Justification |
| :--- | :--- | :--- |
| **Frontend UI** | React 18, Vite, Tailwind CSS, Lucide Icons | High-performance reactive UI with responsive glassmorphic aquatic design system. |
| **Simulation Canvas** | Scalable Vector Graphics (SVG) + CSS Animations | Crisp resolution-independent rendering of earth strata, water tables, and piezometers. |
| **Backend Runtime** | Node.js v24, Express.js | Event-driven non-blocking asynchronous architecture with modular routing. |
| **Relational DB** | Prisma ORM (SQLite local / PostgreSQL prod) | Strongly-typed client, automated migrations, relational integrity, and cascade rules. |
| **Document Store** | Mongoose / MongoDB Atlas | High-frequency telemetry time-series and flexible custom community scenario trees. |
| **Real-Time** | Socket.IO | Sub-100ms bidirectional WebSocket communication with room channel isolation. |
| **Testing** | Jest, Supertest | Automated integration and unit testing verifying APIs, physics, and validation rules. |
| **AI Integration** | Google Gemini API + Expert Rule Engine | Hybrid natural language tutor with zero-dependency offline deterministic fallback. |

---

## 👥 Four-Member Team Work Breakdown

| Member | Primary Role | Core Ownership & Deliverables |
| :--- | :--- | :--- |
| **Member 1** | **Frontend & UI/UX Lead** | React architecture, Tailwind design system, interactive Canvas/SVG `AquiferVisualizer`, student and teacher dashboards, responsive navigation, and client accessibility. |
| **Member 2** | **Backend & API Lead** | Express server architecture, modular routing (`/api/v1`), `express-validator` chains, JWT authentication, RBAC authorization, and centralized error handling (`AppError`). |
| **Member 3** | **Database & Data Lead** | Prisma schema design (`schema.prisma`), relational modeling, SQLite/PostgreSQL configuration, Mongoose schemas, database seeder (`seed.js`), and pagination queries. |
| **Member 4** | **Simulation & AI Lead** | Hydrogeological balance physics (`simulationEngine.js`), Darcy’s law, Socket.IO classroom service, AquaMentor AI assistant with heuristic fallback, Zlib streams, and Jest test suite. |

*Detailed RACI matrix and Git branching workflow are documented in [docs/TEAM_WORK_DISTRIBUTION.md](docs/TEAM_WORK_DISTRIBUTION.md).*

---

## 🚀 Quick Start & Installation Guide

### Prerequisites
- **Node.js:** v18.x or v20.x or v24.x installed
- **npm:** v9.x or later

### Step 1: Clone and Install Dependencies
```bash
# Clone the repository
git clone https://github.com/your-username/aquaflow-groundwater-game.git
cd aquaflow-groundwater-game

# Install root, backend, and frontend dependencies
npm run install:all
```

### Step 2: Initialize Database & Seed Sample Data
```bash
# Generates Prisma client, creates database tables, and seeds default users/quizzes
npm run seed
```

### Step 3: Run Application
```bash
# Starts both Express backend (Port 5000) and Vite frontend (Port 5173) concurrently:
npm run dev
```

Open your browser and navigate to:
👉 **`http://localhost:5173`** (or `http://localhost:5000` for production build)

---

## 🔑 Default Evaluator & Demo Accounts

AquaFlow provides pre-configured accounts seeded with realistic historical game data, scores, and badges for instant demonstration:

| Role | Email | Password | Full Name | Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **Student** | `student@aquaflow.edu` | `Student@123` | Aarav Sharma | Play simulator, attempt quizzes, join live cohorts, view competency radar. |
| **Teacher** | `teacher@aquaflow.edu` | `Teacher@123` | Prof. Ananya Iyer | Create classroom PINs, broadcast climate crisis events, inspect student cohorts. |
| **Admin** | `admin@aquaflow.edu` | `Admin@123` | Dr. Ramesh Chandra | Superuser access to all routes, audit logs, and custom scenario publishing. |

*Pro-Tip: Click the "1-Click Evaluator Demo Accounts" button in the Sign In modal to automatically fill credentials.*

---

## 🧪 Running Automated Tests

To execute the 13-test automated test suite covering authentication, validation rejections, hydrological equations, quiz grading, and Zlib streaming:

```bash
npm test
```

Expected output:
```text
PASS tests/api.test.js
  AquaFlow Full-Stack Integration & Unit Test Suite
    1. System Health & Core Modules (Unit I & II)
      ✓ GET /api/v1/health returns 200 OK and service metadata
    2. Authentication, Validation, and RBAC (Unit II & III)
      ✓ POST /api/v1/auth/register fails with 400 when invalid email is provided
      ✓ POST /api/v1/auth/login fails with 401 when password is incorrect
      ✓ GET /api/v1/auth/me returns authenticated user profile
      ✓ POST /api/v1/classrooms enforces RBAC: Student receives 403 Forbidden
    3. Groundwater Hydrological Simulation Engine (Core Game)
      ✓ GET /api/v1/simulation/policies returns all available policy interventions
      ✓ POST /api/v1/simulation/start creates a new game session and initial state
      ✓ POST /api/v1/simulation/turn advances turn, updates water balance, and persists state
    4. Interactive Quizzes & Knowledge Checks
      ✓ GET /api/v1/quizzes returns educational quizzes
      ✓ POST /api/v1/quizzes/submit grades student answers and awards XP
    5. Node.js Streams and Zlib Compression Export (Unit I)
      ✓ GET /api/v1/export/sessions/:id/gzip streams compressed audit report
      ✓ GET /api/v1/export/sessions/:id/csv streams CSV telemetry records
    6. AI Learning Assistant & Heuristic Knowledge Base (Unit VI)
      ✓ POST /api/v1/ai-advisor/ask returns grounded hydrological guidance

Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
```

---

## 🐳 Docker Deployment

The application includes a production-ready `Dockerfile` and `docker-compose.yml`:

```bash
# Build and run containerized application
docker compose up --build
```
Access the application at `http://localhost:5000`.

---

## 📁 Repository Directory Structure

```text
├── client/                     # Frontend Application (React + Vite + Tailwind)
│   ├── src/
│   │   ├── components/         # Reusable UI & Canvas components
│   │   │   ├── AquiferVisualizer.jsx # Dynamic Hydrogeological Cross-Section
│   │   │   ├── CGWBStatusBadge.jsx   # Official CGWB extraction category badge
│   │   │   ├── MetricCard.jsx        # Stat metric display widget
│   │   │   ├── PolicyCard.jsx        # Decision card with scientific rationale
│   │   │   ├── Navbar.jsx            # Responsive navigation & XP bar
│   │   │   ├── Footer.jsx            # Academic attribution footer
│   │   │   ├── AuthModal.jsx         # Login/register modal with 1-click demo fill
│   │   │   └── SyllabusModal.jsx     # Interactive AWD syllabus navigator
│   │   ├── context/
│   │   │   └── AuthContext.jsx       # Global authentication state
│   │   ├── pages/
│   │   │   ├── Home.jsx              # Landing page & quick RWH calculator
│   │   │   ├── GameSimulator.jsx     # Core simulation screen & policy console
│   │   │   ├── Missions.jsx          # Story campaign scenarios
│   │   │   ├── QuizArena.jsx         # Interactive knowledge assessment center
│   │   │   ├── LiveClassroom.jsx     # Real-time Socket.IO multiplayer cohort
│   │   │   ├── StudentDashboard.jsx  # Radar chart competency & achievements
│   │   │   ├── TeacherDashboard.jsx  # Classroom management & cohort analytics
│   │   │   ├── AIAdvisorPage.jsx     # AquaMentor AI interactive chat
│   │   │   └── WaterAuditPage.jsx    # Institutional RWH audit tool
│   │   ├── services/
│   │   │   ├── api.js                # Fetch wrapper with auto JWT injection
│   │   │   └── socket.js             # Socket.IO client singleton
│   │   ├── App.jsx                   # Route declarations
│   │   ├── main.jsx                  # React DOM root mounting
│   │   └── index.css                 # Custom glassmorphism & aquatic utilities
│   ├── index.html                    # HTML5 entrypoint
│   ├── vite.config.js                # Vite build & proxy configuration
│   └── package.json                  # Frontend dependencies
├── server/                     # Backend API & Simulation Engine (Node.js + Express)
│   ├── config/
│   │   ├── prisma.js                 # Prisma client singleton
│   │   └── mongo.js                  # Mongoose connection & memory store fallback
│   ├── controllers/
│   │   ├── authController.js         # User registration, login, profile
│   │   ├── simulationController.js   # Session lifecycle & turn execution
│   │   ├── scenarioController.js     # Prebuilt & custom scenarios
│   │   ├── quizController.js         # Quiz retrieval & grading
│   │   ├── classroomController.js    # Cohort management & challenges
│   │   ├── analyticsController.js    # Leaderboard & competency radar data
│   │   ├── aiAdvisorController.js    # AquaMentor AI tutoring endpoint
│   │   ├── telemetryController.js    # Mongoose telemetry & water audit CRUD
│   │   └── exportController.js       # Zlib Gzip & CSV streaming
│   ├── middleware/
│   │   ├── auth.js                   # JWT verification middleware
│   │   ├── rbac.js                   # Role-Based Access Control middleware
│   │   └── errorHandler.js           # Centralized error handler & status codes
│   ├── models/
│   │   ├── mongoose/                 # Mongoose schemas (Unit IV)
│   │   │   ├── AquiferTelemetry.js   # Piezometer readings & Darcy gradients
│   │   │   ├── ScenarioDocument.js   # Custom community crisis trees
│   │   │   └── WaterAudit.js         # Community water balance calculations
│   │   └── prisma/
│   │       └── schema.prisma         # Relational schema (Unit V)
│   ├── routes/api/v1/                # Modular Express routers (Unit II)
│   ├── scripts/
│   │   └── seed.js                   # Database seeder (Users, Quizzes, Badges)
│   ├── services/
│   │   ├── simulationEngine.js       # Groundwater hydrologic balance physics
│   │   ├── gameEventManager.js       # Node.js EventEmitter domain alerts (Unit I)
│   │   ├── socketService.js          # Socket.IO multiplayer service (Unit III)
│   │   ├── aiAdvisorService.js       # Gemini API + Heuristic knowledge engine
│   │   └── exportService.js          # Streams & Zlib compression (Unit I)
│   ├── tests/
│   │   └── api.test.js               # Jest & Supertest integration suite (Unit VI)
│   ├── validators/                   # express-validator request rules (Unit II)
│   ├── server.js                     # Main server entrypoint (Express + Sockets)
│   └── package.json                  # Backend dependencies
├── docs/                             # Academic & Presentation Deliverables
│   ├── SYLLABUS_MAPPING.md           # AWD INT222 syllabus mapping matrix
│   ├── TEAM_WORK_DISTRIBUTION.md     # 4-member breakdown, RACI, Git workflow
│   ├── VIVA_VOCE_PREPARATION.md      # 50+ oral defense questions & answers
│   ├── ARCHITECTURE.md               # UML sequence & ER diagrams
│   └── API_DOCUMENTATION.md          # REST API specifications
├── Dockerfile                        # Multi-stage production container
├── docker-compose.yml                # Docker compose orchestration
├── package.json                      # Monorepo root orchestration
└── README.md                         # Comprehensive documentation
```

---

## 📜 Academic Integrity & License

This project was designed, developed, and tested for the **Advanced Web Development (INT222)** course. It is released under the [MIT License](LICENSE).
