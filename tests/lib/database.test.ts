import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import database, { isDatabaseFileRow } from '../../dist/lib/database.js';
import { makeWorkspace } from '../helpers.ts';

test('connect creates the eight-column image schema', () => {
  const connection = database.connect();
  try {
    assert.equal(connection.prepare('PRAGMA table_info(files)').all().length, 8);
  }
  finally {
    connection.close();
  }
});

test('saveJSON writes typed database rows only when explicitly requested', async () => {
  const workspace = makeWorkspace();
  const output = path.join(workspace.directory, 'database.json');
  const connection = database.connect();
  try {
    connection.prepare(
      'INSERT INTO files (filepath, hash, filesize) VALUES (?, ?, ?)'
    ).run('image.jpg', 'hash', 12);
    const rows = await database.saveJSON(connection, output);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.filepath, 'image.jpg');
    const dumped = JSON.parse(readFileSync(output, 'utf8'));
    assert.equal(dumped.files.length, 1);
    assert.equal(dumped.files[0].filepath, 'image.jpg');
    assert.equal(isDatabaseFileRow({ filepath: 42 }), false);
  }
  finally {
    connection.close();
    workspace.cleanup();
  }
});
