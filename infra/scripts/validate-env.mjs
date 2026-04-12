import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const envExamplePath = path.resolve(process.cwd(), '.env.example');

if (!fs.existsSync(envExamplePath)) {
  console.error('Missing .env.example at repository root.');
  process.exit(1);
}

const requiredKeys = new Set([
  'APP_NAME',
  'NODE_ENV',
  'TZ',
  'FRONTEND_URL',
  'BACKEND_URL',
  'NEXT_PUBLIC_API_BASE_URL',
  'API_INTERNAL_URL',
  'FRONTEND_PORT',
  'BACKEND_PORT',
  'POSTGRES_PORT',
  'POSTGRES_DB',
  'POSTGRES_USER',
  'POSTGRES_PASSWORD',
  'DATABASE_URL',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'CORS_ORIGIN',
  'THROTTLE_TTL',
  'THROTTLE_LIMIT',
  'LOG_LEVEL',
  'POSTGRES_INITDB_ARGS',
]);

const contents = fs.readFileSync(envExamplePath, 'utf8');
const presentKeys = new Set();
const problems = [];

for (const rawLine of contents.split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#')) {
    continue;
  }

  const separatorIndex = line.indexOf('=');
  if (separatorIndex === -1) {
    problems.push(`Invalid env line: ${rawLine}`);
    continue;
  }

  const key = line.slice(0, separatorIndex).trim();
  const value = line.slice(separatorIndex + 1);

  if (!key) {
    problems.push(`Missing env key in line: ${rawLine}`);
    continue;
  }

  presentKeys.add(key);

  if (value.length === 0) {
    problems.push(`Empty env value for ${key}`);
  }
}

for (const key of requiredKeys) {
  if (!presentKeys.has(key)) {
    problems.push(`Missing required env key: ${key}`);
  }
}

if (problems.length > 0) {
  console.error('Environment example validation failed:');
  for (const problem of problems) {
    console.error(`- ${problem}`);
  }
  process.exit(1);
}

console.log(`Validated ${presentKeys.size} environment keys in .env.example.`);
