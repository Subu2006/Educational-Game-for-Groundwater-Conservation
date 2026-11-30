// client/src/components/SyllabusModal.jsx
// Interactive Academic Syllabus Mapping (AWD INT222) Modal
import React, { useState } from 'react';
import { X, BookOpen, CheckCircle, Code2, Layers, Cpu, Database, Network, Sparkles, Terminal } from 'lucide-react';

const SYLLABUS_UNITS = [
  {
    id: 'unit1',
    number: 'Unit I',
    title: 'Node.js Fundamentals and Data I/O',
    icon: Terminal,
    color: 'emerald',
    topics: [
      {
        concept: 'Node.js Package Management & Project Architecture',
        file: 'package.json, server/package.json',
        implementation: 'Modular monorepo package orchestration with concurrently, npm scripts for build, seed, and tests.',
        vivaQuestion: 'How does package.json manage dependencies vs devDependencies in full-stack Node.js projects?',
        vivaAnswer: 'dependencies (express, prisma, mongoose) are required at runtime in production, while devDependencies (jest, supertest, nodemon) are only needed during development and automated testing.'
      },
      {
        concept: 'Node.js Core Modules & EventEmitter',
        file: 'server/services/gameEventManager.js',
        implementation: 'GameEventManager extends core events.EventEmitter to decouple low water table alarms, over-exploitation alerts, and achievement unlocks from HTTP controllers.',
        vivaQuestion: 'Why use an EventEmitter instead of direct synchronous function calls?',
        vivaAnswer: 'EventEmitters provide asynchronous, decoupled event-driven architecture. The simulation engine emits events (e.g. ALARM_LOW_WATER_TABLE) without needing to know which logger, database audit, or websocket broadcaster is listening.'
      },
      {
        concept: 'Node.js Streams & Zlib Gzip Compression',
        file: 'server/services/exportService.js, server/routes/api/v1/export.routes.js',
        implementation: 'Streams large telemetry and audit reports to client as .json.gz using Readable.from(), zlib.createGzip(), and stream.pipeline with Content-Encoding: gzip.',
        vivaQuestion: 'What is the advantage of using stream.pipeline with zlib over fs.readFileSync and zlib.gzipSync?',
        vivaAnswer: 'stream.pipeline processes data in chunks without loading the entire payload into RAM memory at once, and automatically handles backpressure and cleans up stream file descriptors on errors.'
      }
    ]
  },
  {
    id: 'unit2',
    number: 'Unit II',
    title: 'Express and HTTP Services',
    icon: Layers,
    color: 'cyan',
    topics: [
      {
        concept: 'Modular Routers & API Versioning (/api/v1)',
        file: 'server/routes/api/v1/index.js, server/server.js',
        implementation: 'Express modular routers separated into domain controllers (auth, simulation, scenarios, quizzes, classrooms, analytics, export).',
        vivaQuestion: 'Why is API versioning (/api/v1) considered a best practice in REST services?',
        vivaAnswer: 'Versioning allows breaking API changes and new schemas to be introduced under /api/v2 without breaking legacy mobile or client frontends relying on /api/v1.'
      },
      {
        concept: 'Request Validation with express-validator',
        file: 'server/validators/index.js',
        implementation: 'Declarative validation chains verifying email normalization, password length, UUID formats, numeric constraints, and array types with custom 400 error payloads.',
        vivaQuestion: 'How does express-validator handle validation errors in middleware?',
        vivaAnswer: 'validationResult(req) collects all failed validation rules; if errors.isEmpty() is false, the middleware interrupts request execution and immediately returns an HTTP 400 Bad Request with field-level details.'
      },
      {
        concept: 'Centralized Error Handling & HTTP Status Codes',
        file: 'server/middleware/errorHandler.js',
        implementation: 'Custom AppError class, handling Prisma P2002 duplicates (409), P2025 missing records (404), Mongoose ValidationError (422), and token errors (401).',
        vivaQuestion: 'What is the signature of an Express error-handling middleware?',
        vivaAnswer: 'An Express error handler must declare exactly four parameters: (err, req, res, next). Express identifies it as an error middleware by its 4-parameter arity.'
      }
    ]
  },
  {
    id: 'unit3',
    number: 'Unit III',
    title: 'Real-Time Communication, Auth & Security',
    icon: Network,
    color: 'indigo',
    topics: [
      {
        concept: 'Socket.IO Shared Basin & Native WebSocket (/ws/telemetry)',
        file: 'server/services/socketService.js, server/services/rawWsService.js',
        implementation: 'Real-time Shared Basin multiplayer rooms via Socket.IO plus native ws WebSocket server on /ws/telemetry.',
        vivaQuestion: 'How do Socket.IO rooms and native WebSockets complement each other?',
        vivaAnswer: 'Socket.IO provides room channels, automatic reconnection, and fallback transports for multiplayer classrooms, while the ws server demonstrates low-level RFC 6455 WebSocket upgrade handling.'
      },
      {
        concept: 'cookie-parser, express-session, app.all(), JWT & RBAC',
        file: 'server/server.js, server/middleware/auth.js, server/middleware/rbac.js',
        implementation: 'HTTP-only cookies via cookie-parser, session tracking via express-session, app.all() header tracing, stateless JWTs, and STUDENT/TEACHER/ADMIN RBAC.',
        vivaQuestion: 'What is the purpose of app.all("/api/*", ...) in Express?',
        vivaAnswer: 'app.all() runs custom middleware across every HTTP method (GET, POST, PUT, PATCH, DELETE) on matching routes, ideal for unified tracing headers and security auditing.'
      },
      {
        concept: 'Web Security Headers & Helmet Protection',
        file: 'server/server.js',
        implementation: 'helmet middleware configuring Content Security Policy, X-Frame-Options, DNS prefetch control, and HSTS headers.',
        vivaQuestion: 'What attack does X-Frame-Options prevent?',
        vivaAnswer: 'Clickjacking, by preventing unauthorized third-party websites from embedding your application inside an invisible <iframe>.'
      }
    ]
  },
  {
    id: 'unit4',
    number: 'Unit IV',
    title: 'MongoDB and Mongoose',
    icon: Database,
    color: 'emerald',
    topics: [
      {
        concept: 'Mongoose Schemas, Virtuals, and Custom Validation',
        file: 'server/models/mongoose/AquiferTelemetry.js, server/models/mongoose/WaterAudit.js',
        implementation: 'Mongoose schemas modeling high-frequency piezometer telemetry and water audit calculations, featuring virtual fields (stressCategory, annualRwhPotentialLiters).',
        vivaQuestion: 'What is a Mongoose virtual property?',
        vivaAnswer: 'A virtual is a calculated document property (e.g. stressCategory based on extraction vs recharge) that can be accessed like a real field but is computed on the fly without consuming disk storage.'
      },
      {
        concept: 'Pagination and Efficient Document Retrieval',
        file: 'server/controllers/telemetryController.js',
        implementation: 'Implemented pagination using skip(), limit(), countDocuments(), and lean() queries to optimize memory usage.',
        vivaQuestion: 'Why use .lean() in Mongoose find queries?',
        vivaAnswer: '.lean() returns plain JavaScript objects instead of heavy Mongoose document instances, resulting in significantly faster query execution and lower memory overhead.'
      }
    ]
  },
  {
    id: 'unit5',
    number: 'Unit V',
    title: 'PostgreSQL and Prisma ORM',
    icon: Cpu,
    color: 'purple',
    topics: [
      {
        concept: 'Relational Data Modeling & Constraints in Prisma',
        file: 'server/prisma/schema.prisma',
        implementation: 'Multi-table relational schema (User, Classroom, ClassroomStudent, GameSession, Quiz, QuizAttempt, Achievement) with cascade deletes, foreign keys, and indexes.',
        vivaQuestion: 'What is the role of Prisma migrations vs prisma db push?',
        vivaAnswer: 'prisma db push syncs the schema directly to the database for fast prototyping, whereas prisma migrate dev creates tracked SQL migration files suitable for team collaboration and production deployments.'
      },
      {
        concept: 'Prisma Client CRUD Operations & Transactions',
        file: 'server/controllers/simulationController.js, server/controllers/quizController.js',
        implementation: 'Executed complex relational queries, nested includes, upserts, and increment counters using Prisma Client.',
        vivaQuestion: 'How does Prisma prevent SQL injection attacks?',
        vivaAnswer: 'Prisma Client automatically parameterizes all SQL queries under the hood, ensuring that user input is never concatenated directly into raw SQL strings.'
      }
    ]
  },
  {
    id: 'unit6',
    number: 'Unit VI',
    title: 'Testing, Deployment & LLM Integration',
    icon: Sparkles,
    color: 'teal',
    topics: [
      {
        concept: 'Automated REST API & Unit Testing with Jest/Supertest',
        file: 'server/tests/api.test.js',
        implementation: 'Comprehensive test suite testing auth, express-validator rejections, hydrological equations, quiz grading, and zlib streaming.',
        vivaQuestion: 'What does supertest do in an Express testing environment?',
        vivaAnswer: 'supertest makes synthetic HTTP requests directly to the Express app instance over an ephemeral in-memory socket, allowing API endpoints to be tested without manually launching a live port server.'
      },
      {
        concept: 'AI Learning Assistant with Grounded Fallback',
        file: 'server/services/aiAdvisorService.js',
        implementation: 'AquaMentor AI: integrates Gemini API when configured, and provides an instant offline hydrological knowledge base with scenario diagnostics if no API key is present.',
        vivaQuestion: 'Why is an offline fallback essential in production AI integrations?',
        vivaAnswer: 'External LLM APIs can face rate limits, network outages, or key quota expirations; an offline deterministic expert system guarantees that core educational features remain functional under all conditions.'
      }
    ]
  }
];

export default function SyllabusModal({ isOpen, onClose }) {
  const [activeUnit, setActiveUnit] = useState('unit1');

  if (!isOpen) return null;

  const currentUnitData = SYLLABUS_UNITS.find((u) => u.id === activeUnit);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                AWD INT222 Syllabus Mapping & Viva Guide
                <span className="text-[11px] font-semibold bg-teal-500/10 text-teal-300 border border-teal-500/30 px-2 py-0.5 rounded">
                  100% Coverage
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Course reference mapping showing exact implementation files and oral defense Q&As.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unit Selector Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 overflow-x-auto scrollbar-none px-4 pt-2 gap-1">
          {SYLLABUS_UNITS.map((unit) => {
            const Icon = unit.icon;
            const isSelected = activeUnit === unit.id;
            return (
              <button
                key={unit.id}
                onClick={() => setActiveUnit(unit.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-t-xl text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                  isSelected
                    ? 'bg-slate-900 text-teal-300 border-teal-400 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{unit.number}: {unit.title.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-950/40">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">{currentUnitData.number}</span>
              <h3 className="text-lg font-bold text-white">{currentUnitData.title}</h3>
            </div>
            <span className="text-xs text-slate-400 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
              {currentUnitData.topics.length} Core AWD Modules
            </span>
          </div>

          <div className="space-y-4">
            {currentUnitData.topics.map((topic, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-800 bg-slate-900/80 hover:border-slate-700 transition-all space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-teal-400 flex-shrink-0" />
                    {topic.concept}
                  </h4>
                  <span className="font-mono text-[11px] text-teal-300 bg-teal-950/60 border border-teal-800 px-2 py-0.5 rounded">
                    {topic.file}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed pl-6">
                  {topic.implementation}
                </p>

                {/* Viva Box */}
                <div className="ml-6 mt-2 p-3 rounded-lg bg-slate-950/90 border border-slate-800/80 text-xs space-y-1">
                  <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                    <span>💡 Likely Viva Question:</span>
                    <span className="text-slate-200 font-normal">{topic.vivaQuestion}</span>
                  </div>
                  <div className="text-slate-300 pl-4 border-l-2 border-amber-500/40 mt-1">
                    <strong className="text-teal-300">Model Answer: </strong>
                    {topic.vivaAnswer}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-900 flex items-center justify-between text-xs text-slate-400">
          <span>Designed & Implemented for Advanced Web Development (INT222)</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium transition-colors"
          >
            Close Navigator
          </button>
        </div>
      </div>
    </div>
  );
}

