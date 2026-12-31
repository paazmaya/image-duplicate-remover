import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import duplicateRemover, {
  deleteConfirmFile,
  deleteConfirmList,
  handleMatchingFiles
} from '../dist/index.js';
import database from '../dist/lib/database.js';
import { makeWorkspace } from './helpers.ts';

test('the default export is the documented three-argument async API', () => {
  assert.equal(typeof duplicateRemover, 'function');
  assert.equal(duplicateRemover.length, 3);
});

test('deleteConfirmFile handles dry-run, rejection, acceptance, and prompt failure', async () => {
  const workspace = makeWorkspace();
  const filepath = path.join(workspace.directory, 'candidate.jpg');
  writeFileSync(filepath, 'candidate');
  let prompts = 0;

  try {
    assert.equal(await deleteConfirmFile(filepath, {
      dryRun: true,
      prompt: async () => {
        prompts += 1;
        return 'yes';
      }
    }), false);
    assert.equal(prompts, 0);

    assert.equal(await deleteConfirmFile(filepath, {
      prompt: async () => 'no'
    }), false);
    assert.ok(existsSync(filepath));

    await assert.rejects(deleteConfirmFile(filepath, {
      prompt: async () => {
        throw new Error('prompt failed');
      }
    }), /prompt failed/u);
    assert.ok(existsSync(filepath));

    assert.equal(await deleteConfirmFile(filepath, {
      verbose: true,
      prompt: async () => 'YES'
    }), true);
    assert.equal(existsSync(filepath), false);
  }
  finally {
    workspace.cleanup();
  }
});

test('deleteConfirmList awaits prompts in order and persists deletions', async () => {
  const workspace = makeWorkspace();
  mkdirSync(workspace.directory, { recursive: true });
  const files = ['one.jpg', 'two.jpg'].map((name) => path.join(workspace.directory, name));
  for (const file of files) {
    writeFileSync(file, file);
  }
  const connection = database.connect();
  const sequence: string[] = [];
  const statement = connection.prepare(
    'INSERT OR REPLACE INTO files (filepath, hash, filesize) VALUES (?, ?, ?)'
  );
  for (const file of files) {
    statement.run(file, 'same', 1);
  }

  try {
    const removed = await deleteConfirmList('primary.jpg', files, connection, {
      prompt: async () => {
        sequence.push(`start-${sequence.length}`);
        await new Promise((resolve) => setTimeout(resolve, 5));
        sequence.push(`end-${sequence.filter((item) => item.startsWith('start')).length}`);
        return 'yes';
      }
    });

    assert.equal(removed, 2);
    assert.deepEqual(sequence, ['start-0', 'end-1', 'start-2', 'end-2']);
    assert.equal(connection.prepare('SELECT COUNT(*) AS count FROM files').get()?.count, 0);
  }
  finally {
    connection.close();
    workspace.cleanup();
  }
});

test('handleMatchingFiles handles empty groups and reports a dry-run', async () => {
  const connection = database.connect();
  try {
    assert.equal(await handleMatchingFiles({}, 'hash', connection, {
      dryRun: true
    }), 0);
    assert.equal(await handleMatchingFiles(
      { primary: ['secondary'] },
      'filesize',
      connection,
      { dryRun: true }
    ), 0);
  }
  finally {
    connection.close();
  }
});

test('workflow supports dry-run, persistence, skip-reading, and opt-in JSON', async () => {
  const workspace = makeWorkspace();
  const persisted = path.join(workspace.directory, 'images.sqlite');
  const dump = path.join(workspace.directory, 'database.json');
  const summary = await duplicateRemover(
    'tests/fixtures/a',
    'tests/fixtures/b',
    {
      database: persisted,
      dryRun: true,
      verbose: true,
      dumpJson: dump
    }
  );

  assert.equal(summary.primaryImages, 4);
  assert.equal(summary.secondaryImages, 4);
  assert.equal(summary.removed, 0);
  assert.deepEqual(summary.comparisons.map((item) => item.key), ['hash', 'filesize']);
  assert.ok(existsSync(dump));
  const dumped = JSON.parse(readFileSync(dump, 'utf8'));
  assert.equal(Array.isArray(dumped.files), true);

  const skipped = await duplicateRemover(
    'tests/fixtures/a',
    'tests/fixtures/b',
    {
      database: persisted,
      dryRun: true,
      skipReading: true
    }
  );
  assert.ok(skipped.comparisons.some((item) => item.primaryFiles > 0));

  workspace.cleanup();
});

test('workflow does not silently create a JSON database dump', async () => {
  const workspace = makeWorkspace();
  const previous = process.cwd();
  process.chdir(workspace.directory);
  try {
    await duplicateRemover(
      path.join(previous, 'tests/fixtures/a'),
      path.join(previous, 'tests/fixtures/b'),
      { dryRun: true }
    );
    assert.equal(existsSync('database-content.json'), false);
  }
  finally {
    process.chdir(previous);
    workspace.cleanup();
  }
});
