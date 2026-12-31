import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const output = '.package-check';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

try {
  const result = spawnSync(npm, [
    'pack',
    '--json',
    '--pack-destination',
    output
  ], {
    cwd: process.cwd(),
    encoding: 'utf8'
  });
  if (result.status !== 0) {
    process.stderr.write(result.stderr);
    throw new Error(`npm pack exited with status ${result.status}`);
  }

  const [packed] = JSON.parse(result.stdout);
  const names = packed.files.map((file) => file.path);
  const unexpected = names.filter((name) =>
    !name.startsWith('dist/')
    && !['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md'].includes(name)
  );
  const required = [
    'dist/index.js',
    'dist/index.d.ts',
    'dist/index.js.map',
    'dist/index.d.ts.map',
    'dist/bin/image-duplicate-remover.js',
    'dist/lib/database.js'
  ];

  for (const name of required) {
    if (!names.includes(name)) {
      throw new Error(`Packed package is missing ${name}`);
    }
  }
  if (unexpected.length > 0) {
    throw new Error(`Packed package contains unintended files: ${unexpected.join(', ')}`);
  }
  console.log(`Checked ${names.length} package files in ${path.basename(packed.filename)}`);
}
finally {
  rmSync(output, { recursive: true, force: true });
}
