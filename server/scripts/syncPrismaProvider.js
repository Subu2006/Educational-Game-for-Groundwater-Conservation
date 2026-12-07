// server/scripts/syncPrismaProvider.js
// Automatically aligns server/prisma/schema.prisma datasource provider ("postgresql" vs "sqlite")
// with DATABASE_URL so local PostgreSQL, Docker/CI SQLite, and Render Managed PostgreSQL all work seamlessly.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const DEFAULT_SCHEMA_PATH = path.resolve(__dirname, '../prisma/schema.prisma');
const DEFAULT_ENV_PATH = path.resolve(__dirname, '../.env');
const SERVER_ROOT = path.resolve(__dirname, '..');

function detectProviderFromUrl(databaseUrl) {
  const normalized = String(databaseUrl || '').trim().toLowerCase();
  if (!normalized) return null;
  if (normalized.startsWith('postgres://') || normalized.startsWith('postgresql://')) {
    return 'postgresql';
  }
  if (normalized.startsWith('file:')) {
    return 'sqlite';
  }
  return null;
}

function detectPrismaProviderInSchema(schemaPath = DEFAULT_SCHEMA_PATH) {
  if (!fs.existsSync(schemaPath)) return null;
  const content = fs.readFileSync(schemaPath, 'utf-8');
  const match = content.match(/datasource\s+db\s*\{[\s\S]*?\bprovider\s*=\s*"([a-zA-Z0-9_]+)"/);
  return match ? match[1] : null;
}

function syncPrismaSchemaProvider({
  schemaPath = DEFAULT_SCHEMA_PATH,
  databaseUrl,
  generateIfChanged = false,
  cwd = SERVER_ROOT,
  silent = false
} = {}) {
  if (databaseUrl === undefined && fs.existsSync(DEFAULT_ENV_PATH)) {
    require('dotenv').config({ path: DEFAULT_ENV_PATH });
  }

  const effectiveUrl = databaseUrl !== undefined ? databaseUrl : process.env.DATABASE_URL;
  const targetProvider = detectProviderFromUrl(effectiveUrl);

  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Prisma schema not found at ${schemaPath}`);
  }

  const schemaContent = fs.readFileSync(schemaPath, 'utf-8');
  const providerRegex = /(datasource\s+db\s*\{[\s\S]*?\bprovider\s*=\s*")([a-zA-Z0-9_]+)(")/;
  const match = schemaContent.match(providerRegex);
  if (!match) {
    throw new Error('Could not locate datasource db provider in schema.prisma');
  }

  const currentProvider = match[2];
  if (!targetProvider || targetProvider === currentProvider) {
    if (!silent) {
      console.log(`[Prisma Sync] Datasource provider verified: "${currentProvider}".`);
    }
    return { changed: false, previousProvider: currentProvider, provider: currentProvider };
  }

  const updatedContent = schemaContent.replace(providerRegex, `$1${targetProvider}$3`);
  fs.writeFileSync(schemaPath, updatedContent, 'utf-8');

  if (!silent) {
    console.log(`[Prisma Sync] Updated datasource provider: "${currentProvider}" -> "${targetProvider}".`);
  }

  if (generateIfChanged) {
    if (!silent) {
      console.log('[Prisma Sync] Regenerating Prisma Client for updated provider...');
    }
    execSync('npx prisma generate', {
      cwd,
      stdio: silent ? 'pipe' : 'inherit',
      env: process.env
    });
  }

  return { changed: true, previousProvider: currentProvider, provider: targetProvider };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const generateIfChanged = args.includes('--generate-if-changed');
  const silent = args.includes('--silent');
  syncPrismaSchemaProvider({ generateIfChanged, silent });
}

module.exports = {
  detectProviderFromUrl,
  detectPrismaProviderInSchema,
  syncPrismaSchemaProvider
};
