import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const isWindows = process.platform === 'win32';

function run(label, args) {
  const proc = spawn(
    isWindows ? 'cmd.exe' : 'npm',
    isWindows ? ['/d', '/s', '/c', 'npm', ...args] : args,
    { cwd: repoRoot, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, FORCE_COLOR: '1' } }
  );

  const prefix = `[${label}]`;

  proc.stdout.on('data', (data) => {
    for (const line of data.toString().split(/\r?\n/).filter(Boolean)) {
      console.log(`${prefix} ${line}`);
    }
  });

  proc.stderr.on('data', (data) => {
    for (const line of data.toString().split(/\r?\n/).filter(Boolean)) {
      console.error(`${prefix} ${line}`);
    }
  });

  proc.on('close', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`${prefix} exited with code ${code}`);
    }
  });

  return proc;
}

console.log('[dev] Starting backend (port 3001) and frontend (port 3000)...\n');

const backend = run('backend', ['run', 'start:dev', '--workspace', '@dpr/backend']);
const frontend = run('frontend', ['run', 'dev', '--workspace', '@dpr/frontend']);

function cleanup() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
