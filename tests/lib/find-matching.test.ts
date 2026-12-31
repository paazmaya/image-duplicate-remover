import assert from 'node:assert/strict';
import { test } from 'node:test';

import database from '../../dist/lib/database.js';
import findMatching, {
  buildQuery,
  queryDatabase,
  solvePromises
} from '../../dist/lib/find-matching.js';

test('findMatching handles empty inputs and only returns secondary matches', async () => {
  const connection = database.connect();
  try {
    const statement = connection.prepare(
      'INSERT INTO files (filepath, hash, filesize) VALUES (?, ?, ?)'
    );
    statement.run('primary', 'same', 10);
    statement.run('secondary', 'same', 10);
    statement.run('unrelated', 'same', 10);

    assert.deepEqual(await findMatching([], [], connection), {});
    assert.deepEqual(await findMatching(null, [], connection), {});
    assert.deepEqual(await findMatching([], [], connection, 'invalid'), {});
    assert.deepEqual(
      await queryDatabase('primary', ['secondary'], connection, 'hash'),
      { primary: 'primary', matches: ['secondary'] }
    );
    assert.deepEqual(
      await findMatching(['primary'], ['secondary'], connection, 'filesize'),
      { primary: ['secondary'] }
    );
  }
  finally {
    connection.close();
  }
});

test('matching helpers construct valid queries and omit unmatched primaries', () => {
  assert.match(buildQuery('hash'), /A\.hash = B\.hash/u);
  assert.deepEqual(solvePromises([
    { primary: 'empty', matches: [] },
    { primary: 'found', matches: ['duplicate'] }
  ]), { found: ['duplicate'] });
});
