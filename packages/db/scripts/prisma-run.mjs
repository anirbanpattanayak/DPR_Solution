import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(scriptDir, '..');
const repoRoot = resolve(packageRoot, '..', '..');
const prismaBin = process.platform === 'win32'
  ? join(repoRoot, 'node_modules', '.bin', 'prisma.cmd')
  : join(repoRoot, 'node_modules', '.bin', 'prisma');

const env = { ...process.env };

for (const key of ['ALL_PROXY', 'HTTP_PROXY', 'HTTPS_PROXY', 'GIT_HTTP_PROXY', 'GIT_HTTPS_PROXY']) {
  delete env[key];
}

env.PRISMA_HIDE_UPDATE_MESSAGE = '1';
env.PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING = '1';

if (process.platform === 'win32') {
  const enginesDir = join(repoRoot, 'node_modules', '@prisma', 'engines');
  const schemaEngine = join(enginesDir, 'schema-engine-windows.exe');
  const migrationEngine = join(enginesDir, 'schema-engine-windows.exe');
  const queryEngineLibrary = join(enginesDir, 'query_engine-windows.dll.node');

  if (existsSync(schemaEngine)) {
    env.PRISMA_SCHEMA_ENGINE_BINARY = schemaEngine;
    env.PRISMA_MIGRATION_ENGINE_BINARY = migrationEngine;
  }

  if (existsSync(queryEngineLibrary)) {
    env.PRISMA_QUERY_ENGINE_LIBRARY = queryEngineLibrary;
  }
}

if (process.argv[2] === 'generate') {
  env.PRISMA_GENERATE_NO_ENGINE = '1';
}

const child = spawn(`"${prismaBin}"`, process.argv.slice(2), {
  env,
  stdio: 'inherit',
  shell: true,
});

child.on('error', (error) => {
  console.error(error);
  process.exit(1);
});

child.on('close', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 1);
});
