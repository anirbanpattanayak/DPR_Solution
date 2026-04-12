import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(scriptDir, '..');
const generatedClientEntry = join(packageRoot, 'src', 'prisma-client-offline', 'index.js');

function run(command, args, options = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: false,
      ...options,
    });

    child.on('error', rejectPromise);
    child.on('close', (code) => {
      if (code === 0) {
        resolvePromise();
        return;
      }

      rejectPromise(new Error(`${command} exited with code ${code ?? 1}`));
    });
  });
}

async function main() {
  if (existsSync(generatedClientEntry)) {
    console.log('Prisma client already generated, skipping regeneration.');
    return;
  }

  await run(process.execPath, [join(scriptDir, 'prisma-run.mjs'), 'generate', '--schema', './prisma/schema.prisma'], {
    cwd: packageRoot,
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
