// server/server.js
// AquaQuest / AquaFlow Groundwater Educational Platform - Main Server Entrypoint
// Aligned with AWD INT222 Syllabus (Units I, II, III, IV, V, VI)
require('dotenv').config();
const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const { connectMongoDB } = require('./config/mongo');
const { initializeSocketIO } = require('./services/socketService');
const { attachRawWebSocketServer } = require('./services/rawWsService');
const gameEvents = require('./services/gameEventManager');
const apiV1Routes = require('./routes/api/v1');
const apiV2Routes = require('./routes/api/v2');
const { AppError, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const allowedConfiguredOrigins = new Set(
  [
    ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((u) => u.trim().replace(/\/+$/, '')) : []),
    process.env.RENDER_EXTERNAL_URL ? process.env.RENDER_EXTERNAL_URL.replace(/\/+$/, '') : null,
    process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : null,
    'http://localhost:5173',
    'http://localhost:5000'
  ].filter(Boolean)
);

function buildCorsDelegate(req, callback) {
  const origin = typeof req.header === 'function' ? req.header('Origin') : req.headers?.origin;
  const host = typeof req.header === 'function' ? req.header('Host') : req.headers?.host;
  if (!origin) {
    return callback(null, { origin: true, credentials: true });
  }
  const cleanOrigin = origin.replace(/\/+$/, '');
  const originHost = cleanOrigin.replace(/^https?:\/\//, '');
  if (allowedConfiguredOrigins.has(cleanOrigin) || (host && originHost === host)) {
    return callback(null, { origin: true, credentials: true });
  }
  return callback(null, { origin: false, credentials: true });
}

// Unit III: Socket.IO Real-Time Server + Raw WebSocket Server (/ws/telemetry)
function isOriginAllowed(origin, host) {
  if (!origin) return true;
  const cleanOrigin = origin.replace(/\/+$/, '');
  const originHost = cleanOrigin.replace(/^https?:\/\//, '');
  if (allowedConfiguredOrigins.has(cleanOrigin)) return true;
  if (host && originHost === host) return true;
  return false;
}

const io = new Server(server, {
  cors: (req, callback) => buildCorsDelegate(req, callback),
  allowRequest: (req, callback) => {
    const allowed = isOriginAllowed(req.headers.origin, req.headers.host);
    return callback(allowed ? null : 'CORS origin not allowed', allowed);
  }
});
initializeSocketIO(io);
gameEvents.attachSocketIO(io);
const wss = attachRawWebSocketServer(server, { isOriginAllowed });

app.set('io', io);
app.set('wss', wss);

// Unit III: Security, Cookies, Sessions & Middleware Stack
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
);

app.use(cors(buildCorsDelegate));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(cookieParser());
app.use(
  session({
    name: 'aquaflow_sid',
    secret: process.env.SESSION_SECRET || process.env.JWT_SECRET || 'aquaflow_session_secret_2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: 'auto',
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Rate limiter for API protection (lenient in test mode)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 5000 : 500,
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api', apiLimiter);

// Unit III: app.all() custom middleware adding response metadata & tracing headers across all HTTP verbs
app.all('/api/*', (req, res, next) => {
  res.setHeader('X-Powered-By', 'AquaQuest-Hydro-Engine');
  res.setHeader('X-API-Platform', 'INT222-Advanced-Web');
  next();
});

// Unit II & VI: Modular API Routes & API Versioning (/api/v1 & /api/v2)
app.use('/api/v1', apiV1Routes);
app.use('/api/v2', apiV2Routes);

// Standalone HTML5 builds exposed directly (even without clientDist)
const standaloneDir = path.resolve(__dirname, '../standalone');
if (fs.existsSync(standaloneDir)) {
  app.use('/standalone', express.static(standaloneDir));
}

// Production Static Serving for Single-Port Deployment
const clientDist = path.resolve(__dirname, '../client/dist');

if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.originalUrl.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.status(200).json({
      message: 'Welcome to AquaQuest / AquaFlow Groundwater Conservation Educational API',
      version: '2.0.0',
      documentation: '/api/v1/health',
      v2Endpoint: '/api/v2/health',
      academicCourse: 'Advanced Web Development (INT222)',
      status: 'OPERATIONAL'
    });
  });
}

// Explicit JSON 404 for unknown API routes (never leak HTML or silent hangs)
app.use('/api/*', (req, res, next) => {
  next(new AppError(`API endpoint not found: ${req.method} ${req.originalUrl}`, 404));
});

// Centralized Error Handling Middleware (AWD Unit II)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectMongoDB();

  if (process.env.NODE_ENV === 'production') {
    if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET || !process.env.SESSION_SECRET) {
      console.warn('[Security] Warning: One or more production secrets (JWT_SECRET, JWT_REFRESH_SECRET, SESSION_SECRET) are missing.');
    }
  }

  if (process.env.NODE_ENV !== 'test') {
    server.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(`🌊 AquaQuest / AquaFlow Server Live on Port ${PORT}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔌 Socket.IO & Raw WebSocket (/ws/telemetry) Ready`);
      console.log(`📡 REST API: http://localhost:${PORT}/api/v1/health`);
      console.log(`=======================================================`);
    });
  }
}

function handleGracefulShutdown(signal) {
  console.log(`[Server] Received ${signal}. Closing HTTP and Socket connections cleanly...`);
  server.close(() => {
    console.log('[Server] HTTP server closed gracefully.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));

if (require.main === module) {
  startServer();
}

module.exports = { app, server, io, wss, isOriginAllowed };
