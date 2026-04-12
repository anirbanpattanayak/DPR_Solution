import { spawn, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const isWindows = process.platform === 'win32';
const timeoutMs = 30_000;
const startedAt = Date.now();
const nodeCommand = process.execPath;
const nextBin = join(repoRoot, 'node_modules', 'next', 'dist', 'bin', 'next');

function durationSeconds() {
  return ((Date.now() - startedAt) / 1000).toFixed(1);
}

function killTree(pid) {
  if (!pid) {
    return;
  }

  if (isWindows) {
    spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], {
      stdio: 'ignore',
      shell: false
    });
    return;
  }

  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // Ignore follow-up kill errors.
    }
  }
}

const child = spawn(nodeCommand, [nextBin, 'build', 'apps/frontend', '--no-lint'], {
  cwd: repoRoot,
  env: {
    ...process.env,
    NEXT_DISABLE_ESLINT: '1',
    SKIP_ENV_VALIDATION: '1'
  },
  stdio: 'inherit',
  windowsHide: true,
  detached: !isWindows
});

const timer = setTimeout(() => {
  killTree(child.pid);
  console.error(`[frontend-fast-build] Timed out after ${durationSeconds()}s.`);
  process.exit(1);
}, timeoutMs);

child.on('error', (error) => {
  clearTimeout(timer);
  console.error(`[frontend-fast-build] Launch failed: ${error.message}`);
  process.exit(1);
});

child.on('exit', (code) => {
  clearTimeout(timer);

  if (code !== 0) {
    console.error(`[frontend-fast-build] Failed after ${durationSeconds()}s.`);
    process.exit(code ?? 1);
  }

  console.log(`[frontend-fast-build] Completed in ${durationSeconds()}s.`);
});
