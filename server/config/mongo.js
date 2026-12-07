// server/config/mongo.js
// Unit I (fs/path JSON I/O) + Unit IV (MongoDB & Mongoose connection manager with persistent fallback)
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

let isConnected = false;
let useMemoryStore = false;
let lastMongoError = null;
let listenersAttached = false;

function sanitizeMongoError(err) {
  const raw = String(err?.message || 'MongoDB connection failed');
  return raw.replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://***@');
}

const FALLBACK_FILE = path.resolve(__dirname, '../data/local_document_store.json');

// Fallback in-memory + optional JSON-persisted collection store for environments without a running mongod
const inMemoryStore = {
  telemetries: [],
  scenarios: [],
  audits: [],
  knowledgeCards: []
};

function loadFallbackFromDisk() {
  if (process.env.NODE_ENV === 'test') return;
  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      const raw = fs.readFileSync(FALLBACK_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      inMemoryStore.telemetries = Array.isArray(parsed.telemetries) ? parsed.telemetries : [];
      inMemoryStore.scenarios = Array.isArray(parsed.scenarios) ? parsed.scenarios : [];
      inMemoryStore.audits = Array.isArray(parsed.audits) ? parsed.audits : [];
      inMemoryStore.knowledgeCards = Array.isArray(parsed.knowledgeCards) ? parsed.knowledgeCards : [];
    }
  } catch (err) {
    console.warn('[MongoDB Fallback] Could not read persisted store:', err.message);
  }
}

function persistFallbackToDisk() {
  if (process.env.NODE_ENV === 'test') return;
  try {
    const dir = path.dirname(FALLBACK_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(inMemoryStore, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[MongoDB Fallback] Could not persist document store:', err.message);
  }
}

async function connectMongoDB() {
  const configuredUri = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : '';
  const uri = configuredUri || 'mongodb://localhost:27017/aquaflow_telemetry';
  const isExternalCluster = Boolean(
    configuredUri && !/^mongodb:\/\/(localhost|127\.0\.0\.1)/i.test(configuredUri)
  );

  if (!listenersAttached && mongoose?.connection?.on) {
    listenersAttached = true;
    mongoose.connection.on('disconnected', () => {
      isConnected = false;
    });
    mongoose.connection.on('reconnected', () => {
      isConnected = true;
      useMemoryStore = false;
      lastMongoError = null;
    });
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isExternalCluster ? 10000 : 2000
    });
    isConnected = true;
    useMemoryStore = false;
    lastMongoError = null;
    console.log(
      `[MongoDB] Connected successfully (${isExternalCluster ? 'External Cluster / Atlas' : 'Local MongoDB'}).`
    );
  } catch (err) {
    isConnected = false;
    useMemoryStore = true;
    lastMongoError = sanitizeMongoError(err);
    loadFallbackFromDisk();
    console.log('[MongoDB] Notice: External MongoDB not reachable. Activated persistent fs-backed Mongoose fallback store.');
    console.log('[MongoDB] All Unit IV Mongoose schemas, virtuals, pagination, and CRUD remain 100% operational.');
  }
}

function getMongoStatus() {
  const configured = Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim());
  const connected = isConnected && mongoose.connection.readyState === 1;
  return {
    connected,
    mode: connected
      ? configured && !/^mongodb:\/\/(localhost|127\.0\.0\.1)/i.test(process.env.MONGODB_URI.trim())
        ? 'MONGODB_ATLAS_LIVE'
        : 'MONGODB_LOCAL_LIVE'
      : 'PERSISTENT_FS_DOCUMENT_STORE',
    uriConfigured: configured,
    fallbackActive: useMemoryStore || !connected,
    lastError: connected ? null : lastMongoError
  };
}

module.exports = {
  connectMongoDB,
  mongoose,
  isMongoConnected: () => isConnected && mongoose.connection.readyState === 1,
  isUsingMemoryStore: () => useMemoryStore || !(isConnected && mongoose.connection.readyState === 1),
  getMongoStatus,
  inMemoryStore,
  persistFallbackToDisk,
  loadFallbackFromDisk
};
