# AquaQuest: Guardians of the Hidden Aquifer (Educational Game for Groundwater Conservation)

**Tagline:** *Every Drop Has a Story. Every Decision Shapes the Future.*

A complete, end-to-end full-stack educational gaming and hydrogeology simulation platform aligned with the **INT222: Advanced Web Development** syllabus (Units I–VI).

---

## Core Experience & Innovations

1. **Phaser 3 2.5D Watershed Simulator (`Surface` ↔ `Split X-Ray` ↔ `Subsurface`):**
   - Interactive terrain zones (Farms, Stream Ravine, Neer Township, Udyog Corridor, Coast/Wetland) with animated rain percolation, borewell cones of depression, Darcy streamlines, toxic plume migration, and coastal Ghyben-Herzberg saltwater wedges.
   - **Future Vision Mode:** Deterministic +1, +5, +10, and +20-year scenario trajectory visualizer comparing *Business As Usual* vs *Your Current Strategy*.
   - **Hidden Knowledge Discovery:** Discover the forgotten stone *Baoli* (stepwell) in the ravine to unlock Heritage Hydro-Journal cards.
2. **8-Chapter Neer Valley Story Campaign & Interactive World Map:**
   - Progress across 8 hydrogeological scenarios (Alluvial Basics, Sunderpur Agriculture, Neer City Urban Sponge, Udyog Industrial Plume, Deccan Ridge Check Dams, Maru Pradesh 1000-Day Drought, Saurashtra Coastal Saline Intrusion, and Neer Valley Finale with 4 distinct endings).
   - Includes **Custom Community Scenarios** with full CRUD stored in Mongoose.
3. **Hydro-Lab, Pollution Detective & India CGWB 2025 Explorer (`/hydro-lab`):**
   - **60fps Cutaway Aquifer Physics Sandbox:** Adjust lithology ($S_y, K$), rainfall, pumping, concrete cover, recharge shafts, and coastal interface live.
   - **Groundwater Detective Lab:** Sample 5 virtual monitoring piezometers (pH, EC, TDS, Nitrate, Fluoride, Chloride) across 4 forensic cases to triangulate pollution plumes and select CGWB-compliant remediation.
   - **Volumetric m³ & Crop Water Engine:** Live mass-conservation rainfall partitioning (`runoff + infiltration + evaporation`), crop demand calculator (Sugarcane vs Paddy vs Wheat vs Pulses vs Millets), Flood vs Sprinkler vs Drip efficiency, WQI model, and 5-Pillar Sustainability score (`/api/v1/simulation/water-balance`).
   - **Real-World CGWB 2025 Explorer:** Explore India's Dynamic Ground Water Resources Assessment 2025 statistics (`448.52 BCM` recharge, `407.75 BCM` extractable, `247.22 BCM` extraction, `60.63%` national SOE, `730 / 6,762` over-exploited units).
   - **Three.js 3D Village & Subsurface Aquifer X-Ray Explorer (`/village-3d`):** Interactive WebGL 3D watershed twin featuring Day/Night toggle, Underground X-Ray Cutaway, dynamic Water Table saturation & Red Borewell Cone of Depression synced with backend hydrology, Check Dam, Percolation Tank, Rooftop RWH, Drip Millets vs Flood Sugarcane, and click-to-inspect landmarks.
4. **Shared Basin Real-Time Co-Op Multiplayer (`/classroom`):**
   - Authoritative server-side Socket.IO classroom rooms where students collaborate as **Farmer, City Mayor, Industrialist, and Hydrologist** sharing one communal aquifer while instructors trigger live El Niño/plume shocks and pause for discussion.
5. **Neer AI / AquaMentor RAG Tutor (`/ai-advisor`):**
   - Vector Embeddings + Cosine Similarity Retrieval-Augmented Generation (supports OpenAI `text-embedding-3-small` + `gpt-4o-mini`, Google Gemini, and built-in deterministic TF-IDF vector engine over a curated CGWB/UNESCO corpus), Socratic progressive hints (Levels 1–3), and Teacher AI Quiz Draft Generator.
6. **Three Role-Based Dashboards + Measurable Learning Impact:**
   - **Student Cockpit (`/dashboard`):** SVG Pentagon Competency Radar, Pre/Post 4-dimension Learning Impact Assessment, Hydro-Journal Knowledge Cards, Server-Verified Daily/Weekly Challenges (`/learning/challenges`), **Immutable XP Audit Ledger** (`/analytics/xp-ledger`), Real-World Conservation Pledge Logger, Printable A4 Session HTML Reports, and Hydro-Guardian Certificate.
   - **Teacher Command Center (`/teacher`):** Classroom PIN management, Challenge assignment, **Live Misconception Heatmap**, Student Pledge Verification, AI Quiz Generator & 1-Click Publish, and Streamed Cohort CSV Export.
   - **Admin Governance Console (`/admin`):** System health diagnostics, RBAC User Role Manager, Scenario moderation, and Security Audit Log inspector.
7. **Open-Access BIS 1172 Rooftop RWH Audit Tool (`/water-audit`):**
   - Regional climate rainfall lookup (Open-Meteo API + CGWB normals), institutional storage tank sizing (`recommendedTankLitres` & `householdDaysSupported`), and water balance calculations saved to Mongoose.
8. **Drop-by-Drop Tactile Aquifer Carver Game (`/drop-by-drop`) & Standalone Offline Editions:**
   - 60fps HTML5 canvas particle physics puzzle across 5 Indian watersheds (*Surya Nagar, Loha Corridor, Harit Valley, Neel Coast, Basin Zero*): carve underground soil paths, build clay dams, route industrial spills through Bio-Filters, earn 15 Golden Dewdrop Stars, enjoy pentatonic Web Audio chimes, and sync progress/badges with the Express backend.
   - Includes standalone single-file offline editions served at `/standalone/drop_by_drop_aquifer_game.html` and `/standalone/aquaquest_live_platform.html`, plus a Server-Rendered SVG Certificate endpoint (`/api/v1/export/certificates/:studentName.svg`) and Core Node `http` Telemetry Microservice (`server/services/httpTelemetryMicroservice.js`).
9. **PRANA: Living Oasis Real-Time Valley Game (`/sanctuary`):**
   - Intuitive real-time living ecosystem diorama featuring an adaptive procedural Web Audio harmonic soundscape (`sanctumAudio.js`), drifting monsoon rain-clouds, falling dew orbs, harmonic leak-sealing combo streaks, 5 progressively blooming landmarks (*Johad Check Dam, Sacred Baoli Stepwell, Rooftop RWH, Drip & Millets, Bio-Filter ZLD*), twilight aurora & fireflies, downloadable `.PNG` Valley Poster snapshots, 1-click Real-World Pledge creation, and the Global Hall of Oasis Architects leaderboard (`/api/v1/learning/sanctuary/leaderboard`).

---

## Quick Start

```bash
# 1. Install root, backend, and frontend packages
npm run install:all

# 2. Generate Prisma Client, push schema, and seed demo accounts & quizzes
npm --prefix server run prisma:push -- --accept-data-loss
npm run seed

# 3. Start backend (Port 5000) & frontend (Port 5173)
npm run dev
```

### Demo Accounts (1-Click Fill in Sign In Modal)
- **Student:** `student@aquaflow.edu` / `Student@123`
- **Teacher:** `teacher@aquaflow.edu` / `Teacher@123`
- **Admin:** `admin@aquaflow.edu` / `Admin@123`

### Verification Commands
```bash
# Run Jest + Supertest + Socket.IO + Raw WebSocket test suite
npm test

# Build production client (React + Vite + Phaser)
npm run build
```

---

## Full Technical Documentation & Viva Guide
For complete architecture diagrams, repository folder structure, dual-database PostgreSQL & MongoDB schemas, API reference, environment variable templates, and the step-by-step faculty demonstration guide, see **[PROJECT_DOCUMENTATION.md](./PROJECT_DOCUMENTATION.md)** and the detailed manuals in `docs/`.
