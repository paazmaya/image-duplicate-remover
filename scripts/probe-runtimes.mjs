import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const runtime = process.argv[2];
if (!['node', 'bun', 'deno'].includes(runtime)) {
  throw new Error('Pass node, bun, or deno as the runtime to probe');
}
const binary = runtime === 'deno'
  ? process.env.DENO_BINARY || 'deno'
  : runtime;

const output = path.join(root, '.runtime-probe');
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
const database = path.join(output, `${runtime}.sqlite`);

const execute = (command, args) => {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8'
  });
  if (result.error?.code === 'ENOENT') {
    throw new Error(`${command} is not installed`);
  }
  if (result.status !== 0) {
    process.stderr.write(result.stderr);
    process.stdout.write(result.stdout);
    throw new Error(`${command} exited with status ${result.status}`);
  }
  return result.stdout.trim();
};

try {
  const api = `
    import duplicateRemover from './dist/index.js';
    const summary = await duplicateRemover(
      'tests/fixtures/a',
      'tests/fixtures/b',
      { database: ${JSON.stringify(database)}, dryRun: true }
    );
    if (summary.primaryImages !== 4 || summary.secondaryImages !== 4) process.exit(1);
  `;

  if (runtime === 'deno') {
    execute(binary, [
      'eval',
      '--allow-read',
      '--allow-write',
      '--allow-run=gm',
      api
    ]);
    const version = execute(binary, [
      'run',
      '--allow-read',
      '--allow-write',
      '--allow-run=gm',
      'dist/bin/image-duplicate-remover.js',
      '--version'
    ]);
    if (version !== '0.2.2') {
      throw new Error(`${runtime} CLI returned unexpected version ${version}`);
    }
  }
  else {
    execute(binary, ['--input-type=module', '--eval', api]);
    const version = execute(binary, ['dist/bin/image-duplicate-remover.js', '--version']);
    if (version !== '0.2.2') {
      throw new Error(`${runtime} CLI returned unexpected version ${version}`);
    }
  }
  console.log(`${runtime} package API and CLI probe passed`);
}
finally {
  rmSync(output, { recursive: true, force: true });
}
