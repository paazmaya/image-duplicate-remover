import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';

import database from '../../dist/lib/database.js';
import storeImageData, { INSERT_DATA } from '../../dist/lib/store-image-data.js';

test('storeImageData inserts and replaces metadata rows', () => {
  const filepath = path.join('tests', 'fixtures', 'a', 'You Dont Know npm.png');
  const connection = database.connect();
  try {
    assert.match(INSERT_DATA, /timestamp/u);
    assert.equal(storeImageData([filepath], connection, { verbose: true }), connection);
    assert.equal(storeImageData([filepath], connection), connection);
    const row = connection.prepare(
      'SELECT hash, filesize, COUNT(*) AS count FROM files WHERE filepath=?'
    ).get(filepath);
    assert.equal(row?.count, 1);
    assert.equal(row?.hash, '60673c95c25853d7e199d5f0d2632f99657383ad18a56e30ab464a1aa97d21c2');
    assert.equal(row?.filesize, 3155);
  }
  finally {
    connection.close();
  }
});

test('storeImageData rejects empty input and skips unreadable files', () => {
  const connection = database.connect();
  try {
    assert.equal(storeImageData([], connection), false);
    assert.equal(storeImageData(['not-here'], connection, { verbose: true }), connection);
    assert.equal(storeImageData(['not-here'], null), false);
    assert.equal(connection.prepare('SELECT COUNT(*) AS count FROM files').get()?.count, 0);
  }
  finally {
    connection.close();
  }
});
