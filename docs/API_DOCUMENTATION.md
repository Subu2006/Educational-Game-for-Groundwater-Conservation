# AquaQuest / AquaFlow REST API & Real-Time Specification

Base URLs:
- REST v1: `/api/v1`
- REST v2: `/api/v2`
- Socket.IO: `/` (Room-based Shared Basin & Crisis Sync)
- Native WebSocket (`ws`): `/ws/telemetry`

## 1. Authentication & Sessions (`/api/v1/auth`)
- `POST /api/v1/auth/register` — Register Student/Teacher; issues access JWT, rotates SHA-256 `RefreshToken`, sets HTTP-only cookies & Express session.
- `POST /api/v1/auth/login` — Authenticate by email or username and issue token pair (`token`, `refreshToken`).
- `POST /api/v1/auth/refresh` — Rotate refresh token (`aquaflow_refresh` cookie or body) with reuse-detection family revocation (`401`).
- `POST /api/v1/auth/logout` — Revokes refresh tokens in DB and clears session & HTTP-only cookies.
- `GET /api/v1/auth/me` — Fetch authenticated profile, 1:1 `UserProfile`, achievements, and classroom memberships.
- `PUT /api/v1/auth/profile` — Atomically persist `fullName`, `avatar`, `district`, `preferredBasin`, `dailyGoalLiters`, and preferences.

## 2. Hydrological Simulation (`/api/v1/simulation` & `/api/v2/simulation`)
- `GET /api/v1/simulation/policies` — Catalog of groundwater policies with sector, cost, and hydrological impacts.
- `POST /api/v1/simulation/start` — Initialize Sandbox or Scenario session (`mode`, `scenarioId`, `customParams`).
- `GET /api/v1/simulation/active` — Resume latest `IN_PROGRESS` session cleanly.
- `POST /api/v1/simulation/turn` — Optimistic-Concurrency-Control (`version`) turn execution computing Darcy head shift, SOE, TDS, coastal wedge, and emitting EventEmitter alarms/badges.
- `POST /api/v1/simulation/water-balance` — Scientific volumetric water balance engine (mass-conserving rainfall partitioning, crop water m³/ha, irrigation efficiencies, WQI delta, 5-pillar score).
- `POST /api/v1/simulation/rwh-calculate` — BIS 1172 rooftop rainwater harvesting yield and storage tank sizing calculator.
- `POST /api/v1/simulation/future-vision` & `POST /api/v2/simulation/forecast` — Simulate +1, +5, +10, +20 year Business-As-Usual vs Current Strategy trajectories.

## 3. Scenarios & Real-World CGWB Data (`/api/v1/scenarios`)
- `GET /api/v1/scenarios/prebuilt` — 8-chapter Neer Valley campaign catalog.
- `GET /api/v1/scenarios/cgwb-data` — India Dynamic Ground Water Assessment (2025) summary & state stress profiles.
- `GET / POST / PUT / DELETE /api/v1/scenarios/custom` — Full Mongoose Document CRUD for community scenarios with ownership & field-allowlist guards.

## 4. Quizzes, Detective Lab, Mini-Games & Challenges (`/api/v1/quizzes`, `/api/v1/learning`)
- `GET /api/v1/quizzes`, `GET /api/v1/quizzes/:id`, `POST /api/v1/quizzes/submit` (writes `XPTransaction` ledger), `POST /api/v1/quizzes/custom` (Teacher/Admin).
- `GET /api/v1/learning/assessment/questions` & `POST /api/v1/learning/assessment` (`PRE` vs `POST` 4-dimension impact check).
- `GET /api/v1/learning/knowledge-cards` & `POST /api/v1/learning/knowledge-cards/unlock` (idempotent `+20 XP` + `CARD` ledger entry).
- `GET /api/v1/learning/detective-cases` & `POST /api/v1/learning/detective-cases/solve`.
- `GET / POST /api/v1/learning/pledges` & `PATCH /api/v1/learning/pledges/:id/verify` (Teacher/Admin verification).
- `GET /api/v1/learning/challenges`, `POST /api/v1/learning/challenges/:id/join`, `POST /api/v1/learning/challenges/:id/verify` — Server-verified daily/weekly conservation challenges.
- `GET /api/v1/learning/drop-by-drop/progress` & `POST /api/v1/learning/drop-by-drop/complete` — Persists level stars & water drops saved.
- `GET /api/v1/learning/sanctuary/leaderboard` & `POST /api/v1/learning/sanctuary/complete` — Persists `PRANA: Living Oasis` runs & global leaderboard.
- `GET /api/v1/learning/climate-rainfall?city=Pune` — Regional rainfall normals + live Open-Meteo 7-day lookup.

## 5. Classrooms, Analytics & Admin (`/api/v1/classrooms`, `/api/v1/analytics`, `/api/v1/admin`)
- `GET / POST /api/v1/classrooms`, `POST /api/v1/classrooms/join` (atomic transaction upsert), `GET /api/v1/classrooms/:id`, `POST /api/v1/classrooms/challenges`.
- `GET /api/v1/analytics/dashboard`, `GET /api/v1/analytics/xp-ledger`, `GET /api/v1/analytics/teacher` (Misconception Heatmap), `GET /api/v1/analytics/leaderboard`.
- `GET /api/v1/admin/overview`, `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/:id/role`, `GET /api/v1/admin/audit-logs`, `GET /api/v1/admin/tables`, `GET /api/v1/admin/tables/:tableName` (sanitized Live Database Explorer across PostgreSQL & MongoDB), `GET /api/v1/admin/backup` (sanitized JSON/Gzip DB backup), `DELETE /api/v1/admin/scenarios/:id`.

## 6. RAG AI Mentor, Telemetry & Zlib Streams (`/api/v1/ai-advisor`, `/api/v1/telemetry`, `/api/v1/export`)
- `POST /api/v1/ai-advisor/ask` — Vector Embeddings RAG (OpenAI / TF-IDF Cosine Similarity + Gemini/OpenAI LLM).
- `POST /api/v1/ai-advisor/hint` — Socratic Progressive Hints (Levels 1–3).
- `POST /api/v1/ai-advisor/generate-quiz` — Teacher AI Quiz Draft Generator.
- `GET /api/v1/telemetry/sessions/:sessionId` & `GET / POST /api/v1/telemetry/audits` — Paginated telemetry (with session ownership guard) & BIS water audits.
- `GET /api/v1/export/sessions/:id/gzip`, `/csv`, `/report.html` — Owner-verified Zlib streams, CSV transforms, and print-ready A4 HTML reports.
- `GET /api/v1/export/classrooms/:id/csv` & `GET /api/v1/export/certificates/:studentName.svg` — Teacher/Admin cohort CSV export & XSS-safe SVG certificate renderer.
