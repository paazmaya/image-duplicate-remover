#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import duplicateRemover from '../index.js';

interface PackageMetadata {
  name: string;
  version: string;
}

const readPackageMetadata = (): PackageMetadata => {
  const packageFile = new URL('../../package.json', import.meta.url);
  return JSON.parse(readFileSync(packageFile, 'utf8'));
};

const pkg = readPackageMetadata();
const prepend = `${pkg.name} [options] <primary directory> <secondary directory>`;

const help = (): string => `${prepend}

  -h, --help               Help and usage instructions
  -V, --version            Version number
  -v, --verbose            Verbose output, including current files
  -D, --database String    SQLite database to use
  -S, --skip-reading       Reuse an existing database without reading files
  -n, --dry-run            Show matches without removing files
  -J, --dump-json String   Write database contents to a JSON file

Version ${pkg.version}`;

const parseArguments = () => parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    help: { type: 'boolean', short: 'h' },
    version: { type: 'boolean', short: 'V' },
    verbose: { type: 'boolean', short: 'v' },
    database: { type: 'string', short: 'D' },
    'skip-reading': { type: 'boolean', short: 'S' },
    'dry-run': { type: 'boolean', short: 'n' },
    'dump-json': { type: 'string', short: 'J' }
  }
});

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const run = async (): Promise<void> => {
  let parsed: ReturnType<typeof parseArguments>;
  try {
    parsed = parseArguments();
  }
  catch (error: unknown) {
    console.error(errorMessage(error));
    console.log(help());
    process.exitCode = 1;
    return;
  }

  if (parsed.values.version) {
    console.log(pkg.version);
    return;
  }
  if (parsed.values.help) {
    console.log(help());
    return;
  }
  if (parsed.values['skip-reading'] && !parsed.values.database) {
    console.log('Must have existing database defined, when skipping the reading part');
    return;
  }
  if (parsed.positionals.length !== 2) {
    console.error('Directories not specified');
    console.log(help());
    process.exitCode = 1;
    return;
  }

  const primaryDir = path.resolve(parsed.positionals[0] ?? '');
  const secondaryDir = path.resolve(parsed.positionals[1] ?? '');
  if (!existsSync(primaryDir)) {
    console.error(`Primary directory (${primaryDir}) does not exist`);
    process.exitCode = 1;
    return;
  }
  if (!existsSync(secondaryDir)) {
    console.error(`Secondary directory (${secondaryDir}) does not exist`);
    process.exitCode = 1;
    return;
  }

  await duplicateRemover(primaryDir, secondaryDir, {
    verbose: parsed.values.verbose ?? false,
    dryRun: parsed.values['dry-run'] ?? false,
    database: parsed.values.database ?? null,
    skipReading: parsed.values['skip-reading'] ?? false,
    dumpJson: parsed.values['dump-json'] ?? null
  });
};

try {
  await run();
}
catch (error: unknown) {
  console.error(errorMessage(error));
  process.exitCode = 1;
}
