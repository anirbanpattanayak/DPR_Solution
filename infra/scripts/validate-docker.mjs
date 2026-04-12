import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import process from 'node:process';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: false,
    ...options,
  });

  if (result.error?.code === 'ENOENT') {
    console.error(`Missing required executable: ${command}. Install Docker before running this validation.`);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const hasBackendRuntime =
  existsSync('apps/backend/package.json') && existsSync('apps/backend/src');
const hasFrontendRuntime =
  existsSync('apps/frontend/package.json') && existsSync('apps/frontend/app');

run('docker', ['compose', 'config']);
if (hasBackendRuntime) {
  run('docker', ['build', '-f', 'infra/docker/backend.Dockerfile', '--target', 'runtime', '.']);
} else {
  console.log('Backend runtime build was skipped because the backend source tree is not present yet.');
}

if (hasFrontendRuntime) {
  run('docker', ['build', '-f', 'infra/docker/frontend.Dockerfile', '--target', 'runtime', '.']);
} else {
  console.log('Frontend runtime build was skipped because the frontend app tree is not present yet.');
}
