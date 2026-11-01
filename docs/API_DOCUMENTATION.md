# AquaFlow: REST API Specification (Version 1.0.0)

Base URL: `http://localhost:5000/api/v1`

---

## 1. Authentication Endpoints (`/auth`)

### `POST /auth/register`
Creates a new student, teacher, or admin account.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "student@aquaflow.edu",
    "username": "aarav_sharma",
    "password": "Student@123",
    "fullName": "Aarav Sharma",
    "role": "STUDENT"
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "message": "Account registered successfully. Welcome to AquaFlow!",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": "uuid", "email": "student@aquaflow.edu", "role": "STUDENT" }
  }
  ```
- **Errors:** `400 Bad Request` (validation failure), `409 Conflict` (duplicate email or username).

---

### `POST /auth/login`
Authenticates user and returns JWT token.
- **Body:**
  ```json
  {
    "emailOrUsername": "student@aquaflow.edu",
    "password": "Student@123"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": "uuid", "fullName": "Aarav Sharma", "role": "STUDENT", "level": 3 }
  }
  ```
- **Errors:** `401 Unauthorized` (invalid credentials).

---

### `GET /auth/me`
Retrieves authenticated user profile with unlocked achievements and classroom memberships.
- **Headers:** `Authorization: Bearer <token>`
- **Response `200 OK`:** Full user profile object.

---

## 2. Simulation Endpoints (`/simulation`)

### `GET /simulation/policies`
Returns catalog of available policy interventions across Agriculture, Domestic, Industrial, and Recharge sectors.
- **Response `200 OK`:** Array of policy objects containing costs, water impacts, and educational rationales.

---

### `POST /simulation/start`
Initializes a new hydrological basin session.
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "mode": "SCENARIO",
    "scenarioId": "sunderpur-village",
    "customParams": { "initialWaterTable": 28.5 }
  }
  ```
- **Response `201 Created`:** Session metadata and initial basin state (Turn 1).

---

### `POST /simulation/turn`
Executes a seasonal turn decision and recalculates water balance equations.
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "sessionId": "451e42b7-cf9a-4165-b9c7-b7dfe00cc219",
    "selectedPolicies": ["AGRI_DRIP_IRRIGATION", "IND_CHECK_DAMS_WATERSHED"]
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "message": "Turn 1 processed successfully.",
    "state": {
      "turn": 2,
      "season": "POST_MONSOON",
      "currentWaterTable": 26.33,
      "stageOfExtraction": 82.4,
      "budget": 64500,
      "sustainabilityScore": 76.5,
      "waterTableAlarm": false,
      "status": "IN_PROGRESS"
    }
  }
  ```

---

## 3. Quiz Arena Endpoints (`/quizzes`)

### `GET /quizzes`
Lists all available educational quizzes filtered by topic or difficulty.
- **Query Params:** `?topic=AQUIFERS&difficulty=BEGINNER`

---

### `POST /quizzes/submit`
Evaluates student answers, awards XP, and returns detailed scientific rationales.
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "quizId": "uuid",
    "answers": [1, 1, 0, 1]
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "score": 4,
    "totalQuestions": 4,
    "percentage": 100,
    "passed": true,
    "totalXpEarned": 100,
    "reviewDetails": [
      {
        "questionId": "uuid",
        "isCorrect": true,
        "explanation": "Darcy's Law defines flow rate as Q = -K * A * (dh/dl)...",
        "practicalTip": "Pumping creates a cone of depression..."
      }
    ]
  }
  ```

---

## 4. Classroom Management Endpoints (`/classrooms`)

### `POST /classrooms`
Teacher creates a new classroom with a 6-digit room PIN.
- **Headers:** `Authorization: Bearer <teacher_token>`
- **Body:**
  ```json
  {
    "name": "Environmental Engineering 2026",
    "code": "AQUA42",
    "description": "Collaborative watershed simulation"
  }
  ```
- **Response `201 Created`:** Classroom object.

---

### `POST /classrooms/join`
Student enrolls in a classroom using room code.
- **Headers:** `Authorization: Bearer <student_token>`
- **Body:** `{ "code": "AQUA42" }`
- **Response `200 OK`:** Enrollment confirmation.

---

## 5. Streams & Zlib Compression Endpoints (`/export`)

### `GET /export/sessions/:sessionId/gzip`
Streams Gzip-compressed audit report using `zlib.createGzip()`.
- **Headers:** `Authorization: Bearer <token>`
- **Response `200 OK`:**
  - `Content-Type: application/json`
  - `Content-Encoding: gzip`
  - `Content-Disposition: attachment; filename="aquaflow-audit-<id>.json.gz"`

---

### `GET /export/sessions/:sessionId/csv`
Streams telemetry time-series as CSV using Node.js Transform streams.
- **Headers:** `Authorization: Bearer <token>`
- **Response `200 OK`:**
  - `Content-Type: text/csv`
  - `Content-Disposition: attachment; filename="aquaflow-telemetry-<id>.csv"`

---

## 6. AI Learning Assistant (`/ai-advisor`)

### `POST /ai-advisor/ask`
Submits question and current simulation context to AquaMentor AI.
- **Body:**
  ```json
  {
    "question": "What is Darcy's Law and specific yield?",
    "context": {
      "currentWaterTable": 24.5,
      "stageOfExtraction": 92.0,
      "budget": 45000
    }
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "source": "AQUAMENTOR_EXPERT_SYSTEM",
    "topic": "Darcy's Law and Aquifer Hydraulics",
    "answer": "Groundwater movement is governed by Darcy's Law: Q = -K * A * (dh/dl)...",
    "scenarioReview": "SEMI-CRITICAL STRESS: Extraction is nearing natural recharge limits..."
  }
  ```
