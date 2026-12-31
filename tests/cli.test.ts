import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { execFile, spawnSync } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { test } from 'node:test';

import { makeWorkspace } from './helpers.ts';

const execFileAsync = promisify(execFile);
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const cli = pkg.bin[pkg.name];

test('CLI reports version and help', async () => {
  const version = await execFileAsync(process.execPath, [cli, '--version']);
  assert.equal(version.stdout.trim(), pkg.version);

  const help = await execFileAsync(process.execPath, [cli, '--help']);
  assert.ok(help.stdout.startsWith(`${pkg.name} [options]`));
  assert.ok(help.stdout.includes('--dump-json String'));
});

test('CLI validates arguments, options, and directories', async () => {
  await assert.rejects(execFileAsync(process.execPath, [cli]), /Directories not specified/u);
  await assert.rejects(execFileAsync(process.execPath, [cli, '--not-an-option']), /Unknown option/u);
  await assert.rejects(execFileAsync(
    process.execPath,
    [cli, 'not-around-here', 'tests/fixtures']
  ), /Primary directory/u);
  await assert.rejects(execFileAsync(
    process.execPath,
    [cli, 'tests/fixtures', 'not-around-here']
  ), /Secondary directory/u);

  const skip = await execFileAsync(process.execPath, [
    cli,
    '--skip-reading',
    'tests/fixtures/a',
    'tests/fixtures/b'
  ]);
  assert.ok(skip.stdout.includes('Must have existing database'));
});

test('CLI awaits the complete dry-run workflow', async () => {
  const result = spawnSync(process.execPath, [
    cli,
    '--dry-run',
    'tests/fixtures/a',
    'tests/fixtures/b'
  ], {
    encoding: 'utf8'
  });

  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes('Total of'));
});

test('CLI reports asynchronous workflow failures', () => {
  const result = spawnSync(process.execPath, [
    cli,
    'tests/fixtures/a',
    'tests/fixtures/b',
    '--database',
    'tests/fixtures/a/missing/database.sqlite'
  ], {
    encoding: 'utf8'
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /unable to open database/u);
});

test('CLI rejects closed prompt input', () => {
  const result = spawnSync(process.execPath, [
    cli,
    'tests/fixtures/a',
    'tests/fixtures/b'
  ], {
    encoding: 'utf8',
    input: ''
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Input closed/u);
});

test('CLI default prompt completes reject inputs without deleting files', () => {
  const workspace = makeWorkspace();
  const primary = path.join(workspace.directory, 'a');
  const secondary = path.join(workspace.directory, 'b');
  mkdirSync(primary);
  mkdirSync(secondary);
  for (const name of readdirSync('tests/fixtures/a')) {
    copyFileSync(path.join('tests/fixtures/a', name), path.join(primary, name));
    copyFileSync(path.join('tests/fixtures/b', name), path.join(secondary, name));
  }

  try {
    const result = spawnSync(process.execPath, [cli, primary, secondary], {
      encoding: 'utf8',
      input: 'n\n'.repeat(20)
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readdirSync(secondary).length, 4);
  }
  finally {
    workspace.cleanup();
  }
});
