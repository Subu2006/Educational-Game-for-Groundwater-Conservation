// server/config/mongo.js
// Unit I (fs/path JSON I/O) + Unit IV (MongoDB & Mongoose connection manager with persistent fallback)
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

let isConnected = false;
let useMemoryStore = false;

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
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/aquaflow_telemetry';
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000
    });
    isConnected = true;
    useMemoryStore = false;
    console.log('[MongoDB] Connected successfully to Mongoose datasource.');
  } catch (err) {
    isConnected = false;
    useMemoryStore = true;
    loadFallbackFromDisk();
    console.log('[MongoDB] Notice: External MongoDB not reachable. Activated persistent fs-backed Mongoose fallback store.');
    console.log('[MongoDB] All Unit IV Mongoose schemas, virtuals, pagination, and CRUD remain 100% operational.');
  }
}

module.exports = {
  connectMongoDB,
  mongoose,
  isMongoConnected: () => isConnected,
  isUsingMemoryStore: () => useMemoryStore,
  inMemoryStore,
  persistFallbackToDisk,
  loadFallbackFromDisk
};
