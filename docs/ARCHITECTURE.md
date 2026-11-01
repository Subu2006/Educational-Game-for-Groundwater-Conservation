# AquaFlow: System Architecture & Technical Specifications

This document outlines the software engineering architecture, UML diagrams, entity relationships, and data flows of the **AquaFlow Groundwater Educational Game**.

---

## 1. High-Level System Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND CLIENT (React + Vite)                  │
│   Navbar  │  Aquifer Canvas (SVG)  │  Game HUD  │  Socket Client (WS)  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP REST & WebSocket (Port 5000)
┌───────────────────────────────────▼────────────────────────────────────┐
│                    NODE.JS EXPRESS APPLICATION SERVER                  │
│                                                                        │
│   Middleware: Helmet, CORS, Morgan, BodyParser, Auth (JWT), RBAC       │
│                                                                        │
│   API Versioning: /api/v1                                              │
│   ├── /auth           ├── /simulation     ├── /scenarios               │
│   ├── /quizzes        ├── /classrooms     ├── /analytics               │
│   ├── /ai-advisor     ├── /telemetry      ├── /export (Zlib)           │
│                                                                        │
│   Services & Domain Engines:                                           │
│   ├── SimulationEngine.js (Darcy Law, Hydrologic Balance Physics)      │
│   ├── GameEventManager.js (Node.js EventEmitter Pattern)               │
│   ├── SocketService.js (Real-time Multiplayer Cohorts & Leaderboard)   │
│   ├── AIAdvisorService.js (Gemini API + Heuristic Knowledge Engine)    │
│   └── ExportService.js (Node.js Streams + Zlib Gzip Compression)       │
└───────────────────────┬──────────────────────────┬─────────────────────┘
                        │                          │
        Prisma ORM Client                          Mongoose ODM Client
                        │                          │
┌───────────────────────▼──────────┐    ┌──────────▼─────────────────────┐
│    RELATIONAL DATABASE LAYER     │    │     DOCUMENT DATABASE LAYER    │
│  (SQLite Dev / PostgreSQL Prod)  │    │  (MongoDB Atlas / Memory Store)│
│                                  │    │                                │
│  - Users, Roles, Scores, XP      │    │  - High-frequency Piezometer   │
│  - Classrooms & Enrollments      │    │    Telemetry Time-Series       │
│  - GameSessions & Turn History   │    │  - Custom Scenario Documents   │
│  - Quizzes, Questions, Attempts  │    │  - Community Water Balance     │
│  - Badges, Achievements, Audits  │    │    Audits (RWH Potential)      │
└──────────────────────────────────┘    └────────────────────────────────┘
```

---

## 2. UML Sequence Diagram: Simulation Turn Execution

```mermaid
sequenceDiagram
    autonumber
    actor Player as Student / Player
    participant UI as React Client (Simulator)
    participant API as Express Router (/api/v1/simulation/turn)
    participant Auth as Auth Middleware (JWT)
    participant Engine as Hydrological Simulation Engine
    participant Events as GameEventManager (EventEmitter)
    participant Prisma as Prisma DB (GameSession)
    participant Mongo as Mongoose DB (AquiferTelemetry)

    Player->>UI: Selects Policy Interventions (e.g. Drip + Check Dams)
    Player->>UI: Clicks "Advance Hydrological Season"
    UI->>API: POST /api/v1/simulation/turn (sessionId, selectedPolicies)
    API->>Auth: Validate JWT & User Claims
    Auth-->>API: User Authorized
    API->>Prisma: Fetch Current Session State & Past History
    Prisma-->>API: Return Active GameSession Record
    API->>Engine: executeTurn(currentState, selectedPolicies)
    Note over Engine: Calculates Recharge (Infiltration + MAR)<br/>Calculates Extraction (Agri + Dom + Ind)<br/>Applies Darcy's Law: ΔHead = ΔS / (Area × Sy)<br/>Calculates SOE & Leaching TDS
    Engine-->>API: Return Updated Basin State
    API->>Prisma: Update GameSession (waterTable, SOE, budget, status)
    API->>Mongo: Record Turn Telemetry (Piezometer, Darcy, Soil Moisture)
    API->>Events: emit('ALARM_LOW_WATER_TABLE', { depth, turn })
    Note over Events: Asynchronously writes audit log<br/>and checks achievement triggers
    API-->>UI: 200 OK (updatedState, turnNarrative)
    UI-->>Player: Animated Water Table update + Result Modal
```

---

## 3. UML Sequence Diagram: Live Classroom Multiplayer Crisis

```mermaid
sequenceDiagram
    autonumber
    actor Teacher as Faculty / Instructor
    actor Student as Classroom Student
    participant WS as Socket.IO Real-Time Server
    participant Room as Room Channel (e.g. AQUA42)

    Teacher->>WS: join_room ({ roomCode: "AQUA42", role: "TEACHER" })
    Student->>WS: join_room ({ roomCode: "AQUA42", role: "STUDENT" })
    WS->>Room: broadcast room_roster_update (participantCount: 2)

    Teacher->>WS: trigger_crisis_event ("EL_NINO_DEFICIT", 45s)
    WS->>Room: broadcast crisis_event_broadcast (countdown: 45)
    Note over Student: Crisis banner appears on student screen!

    Student->>WS: submit_live_turn (score, waterTable, SOE)
    WS->>WS: Recalculate average community water table
    WS->>WS: Sort students by sustainability score
    WS->>Room: broadcast live_leaderboard_update (rankedList, avgWaterTable)
    Note over Teacher, Student: Live leaderboard updates in real-time on all screens!
```

---

## 4. Entity-Relationship (ER) Diagram (Prisma Relational Data Model)

```mermaid
erDiagram
    USER ||--o{ GAME_SESSION : plays
    USER ||--o{ QUIZ_ATTEMPT : submits
    USER ||--o{ USER_ACHIEVEMENT : unlocks
    USER ||--o{ CLASSROOM_STUDENT : enrolls
    USER ||--o{ CLASSROOM : teaches
    USER ||--o{ AUDIT_LOG : generates

    CLASSROOM ||--o{ CLASSROOM_STUDENT : contains
    CLASSROOM ||--o{ CLASSROOM_CHALLENGE : assigns

    QUIZ ||--o{ QUIZ_QUESTION : includes
    QUIZ ||--o{ QUIZ_ATTEMPT : records

    ACHIEVEMENT ||--o{ USER_ACHIEVEMENT : awarded_in

    USER {
        string id PK
        string email UK
        string username UK
        string password
        string fullName
        string role
        int waterConservationScore
        int totalXp
        int level
        datetime createdAt
    }

    CLASSROOM {
        string id PK
        string name
        string code UK
        string description
        string teacherId FK
        datetime createdAt
    }

    CLASSROOM_STUDENT {
        string id PK
        string classroomId FK
        string studentId FK
        datetime joinedAt
    }

    GAME_SESSION {
        string id PK
        string userId FK
        string mode
        string scenarioId
        string season
        int currentTurn
        int maxTurns
        float initialWaterTable
        float currentWaterTable
        float annualExtraction
        float annualRecharge
        float stageOfExtraction
        float waterQualityTds
        float citizenHappiness
        float foodSecurityIndex
        float budget
        float sustainabilityScore
        string status
        string decisionsHistory
        datetime createdAt
    }

    QUIZ {
        string id PK
        string title
        string topic
        string difficulty
        string description
    }

    QUIZ_QUESTION {
        string id PK
        string quizId FK
        string question
        string options
        int correctOptionIndex
        string explanation
        string practicalTip
        int xpReward
    }

    QUIZ_ATTEMPT {
        string id PK
        string userId FK
        string quizId FK
        int score
        int totalQuestions
        boolean passed
        string answers
        datetime createdAt
    }

    ACHIEVEMENT {
        string id PK
        string code UK
        string title
        string description
        string badgeIcon
        int xpReward
    }

    USER_ACHIEVEMENT {
        string id PK
        string userId FK
        string achievementId FK
        datetime unlockedAt
    }

    AUDIT_LOG {
        string id PK
        string userId FK
        string action
        string details
        string ipAddress
        datetime createdAt
    }
```

---

## 5. Document Data Architecture (Mongoose Document Store)

### 1. `AquiferTelemetry` Document
- **Purpose:** High-frequency, time-series logging of physical aquifer strata parameters.
- **Schema:**
  ```json
  {
    "_id": "ObjectId",
    "sessionId": "UUID",
    "userId": "UUID",
    "turn": 3,
    "piezometerReadingMbgl": 21.8,
    "darcyHydraulicGradient": 0.002,
    "soilMoisturePercentage": 42.5,
    "electricalConductivityUsCm": 620.0,
    "fluorideConcentrationMgL": 0.72,
    "nitrateConcentrationMgL": 14.8,
    "extractionBreakdown": { "agriculture": 65.0, "domestic": 18.0, "industrial": 10.0 },
    "rechargeBreakdown": { "naturalInfiltration": 90.0, "rainwaterHarvesting": 15.0, "checkDams": 20.0 },
    "stressCategory": "SAFE",
    "createdAt": "2026-11-01T20:00:00Z"
  }
  ```

### 2. `WaterAudit` Document
- **Purpose:** Community and school water balance sheets based on BIS 1172 standards.
- **Virtuals:** `annualRwhPotentialLiters`, `rwhSelfSufficiencyPercentage`.
