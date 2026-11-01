// server/server.js
// AquaFlow Groundwater Educational Platform - Main Server Entrypoint
// Aligned with AWD INT222 Syllabus (Units I, II, III, IV, V, VI)
require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');

const { connectMongoDB } = require('./config/mongo');
const { initializeSocketIO } = require('./services/socketService');
const apiV1Routes = require('./routes/api/v1');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const server = http.createServer(app);

// Unit III: Socket.IO Real-Time Server
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});
initializeSocketIO(io);

// Make io accessible in requests if needed
app.set('io', io);

// Unit III: Security & Middleware Stack
app.use(
  helmet({
    contentSecurityPolicy: false, // Permit local simulation canvas and assets
    crossOriginEmbedderPolicy: false
  })
);

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
  })
);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Unit II: Modular API Routes & API Versioning
app.use('/api/v1', apiV1Routes);

// Production Static Serving for Single-Port Deployment
const path = require('path');
const clientDist = path.resolve(__dirname, '../client/dist');
const fs = require('fs');

if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.originalUrl.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  // Root greeting & status when client is not built
  app.get('/', (req, res) => {
    res.status(200).json({
      message: 'Welcome to AquaFlow Groundwater Conservation & Management Educational API',
      version: '1.0.0',
      documentation: '/api/v1/health',
      academicCourse: 'Advanced Web Development (INT222)',
      status: 'OPERATIONAL'
    });
  });
}

// Centralized Error Handling Middleware (AWD Unit II)
app.use(errorHandler);

// Server Startup Function
const PORT = process.env.PORT || 5000;

async function startServer() {
  // Connect to Document Store / MongoDB (AWD Unit IV)
  await connectMongoDB();

  if (process.env.NODE_ENV !== 'test') {
    server.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(`🌊 AquaFlow Groundwater Server is Live on Port ${PORT}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔌 Socket.IO: Real-Time Classroom Service Initialized`);
      console.log(`📡 REST API: http://localhost:${PORT}/api/v1/health`);
      console.log(`=======================================================`);
    });
  }
}

// Graceful Shutdown Handler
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

module.exports = { app, server, io };
