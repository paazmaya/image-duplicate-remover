/**
 * image-duplicate-remover
 * https://github.com/paazmaya/image-duplicate-remover
 *
 * Remove duplicate images from the two given directories recursively
 *
 * Copyright (c) Juga Paazmaya <paazmaya@yahoo.com> (https://paazmaya.fi)
 * Licensed under the MIT license
 */

import path from 'node:path';

import tape from 'tape';
import getImageFiles from '../../lib/get-image-files.js';
import findMatching, {
  QUERY_PREPARE,
  queryDatabase,
  solvePromises
} from '../../lib/find-matching.js';

tape('findMatching - does not find any files when lists are empty', (test) => {
  test.plan(1);

  const db = {
    prepare: function () {
      return {
        all: function () {
          test.fail('All queried unexpectedly');

          return null;
        }
      };
    }
  };

  findMatching([], [], db)
    .then((list) => {
      test.equal(Object.keys(list).length, 0);
    }).catch((err) => {
      console.log('Something went wrong: ' + err);
    });

});

tape('findMatching - lists expected duplicates without removing on dry run', (test) => {
  test.plan(4); // all called 4 times, amount of files

  const options = {
    dryRun: true,
    verbose: false
  };
  const dirA = path.join('tests', 'fixtures', 'a');
  const listA = getImageFiles(dirA, options);
  const dirB = path.join('tests', 'fixtures', 'b');
  const listB = getImageFiles(dirB, options);

  const db = {
    prepare: function (query) {
      test.equal(query, QUERY_PREPARE);

      return {
        all: function () {}
      };
    }
  };

  findMatching(listA, listB, db)
    .then((list) => {
      test.equal(Object.keys(list).length, 0); // because database is empty
    }).catch((err) => {
      console.log('Something went wrong: ' + err);
    });
});

tape('findMatching - rejects invalid lists and keys', async (test) => {
    test.plan(3);

    test.notOk(findMatching(null, [], {}));
    test.notOk(findMatching([], [], {}, 'invalid'));
    test.notOk(findMatching([], [], {}, 42));
});

tape('findMatching - returns only matching secondary rows', async (test) => {
    test.plan(1);

    const db = {
      prepare: () => ({
        all: () => [{ filepath: 'secondary' }, { filepath: 'unrelated' }]
      })
    };
    const result = await queryDatabase('primary', ['secondary'], db, 'hash');
    test.deepEqual(result, { primary: 'primary', matches: ['secondary'] });
});

tape('queryDatabase rejects a failed query', async (test) => {
    test.plan(1);

    const db = {
      prepare: () => ({
        all: () => null
      })
    };
    try {
      await queryDatabase('primary', [], db, 'hash');
      test.fail('expected the query to reject');
    }
    catch (error) {
      test.equal(error.message, 'Database query failed');
    }
});

tape('solvePromises collects only primaries with matches', (test) => {
    test.plan(1);

    test.deepEqual(solvePromises([
      { primary: 'empty', matches: [] },
      { primary: 'found', matches: ['duplicate'] }
    ]), { found: ['duplicate'] });
});
