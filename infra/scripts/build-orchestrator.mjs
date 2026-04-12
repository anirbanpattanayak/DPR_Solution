import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const isWindows = process.platform === 'win32';
const proxyKeys = [
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'ALL_PROXY',
  'GIT_HTTP_PROXY',
  'GIT_HTTPS_PROXY',
  'http_proxy',
  'https_proxy',
  'all_proxy',
  'git_http_proxy',
  'git_https_proxy'
];

function createSanitizedEnv() {
  const env = { ...process.env };

  for (const key of proxyKeys) {
    const value = env[key];
    if (!value) {
      continue;
    }

    if (/127\.0\.0\.1:9|localhost:9/i.test(value)) {
      delete env[key];
    }
  }

  return env;
}

function runStep(label, args, { retries = 0, timeoutMs = 15 * 60 * 1000 } = {}) {
  for (let attempt = 1; attempt <= retries + 1; attempt += 1) {
    console.log(`[build] ${label} (attempt ${attempt}/${retries + 1})`);

    const result = spawnSync(
      isWindows ? 'cmd.exe' : 'npm',
      isWindows ? ['/d', '/s', '/c', 'npm', ...args] : args,
      {
        cwd: repoRoot,
        env: createSanitizedEnv(),
        stdio: 'inherit',
        timeout: timeoutMs
      }
    );

    if (result.error?.code === 'ENOENT') {
      console.error('[build] npm was not found on PATH.');
      process.exit(1);
    }

    if (result.status === 0) {
      return;
    }

    const timedOut = result.error?.code === 'ETIMEDOUT';
    if (attempt <= retries) {
      console.warn(
        `[build] ${label} failed${timedOut ? ' (timed out)' : ''}, retrying after Prisma cleanup.`
      );
      continue;
    }

    if (timedOut) {
      console.error(`[build] ${label} exceeded ${timeoutMs}ms and was stopped.`);
    }

    process.exit(result.status ?? 1);
  }
}

runStep('build @dpr/backend', ['run', 'build:backend'], { timeoutMs: 60 * 1000 });
