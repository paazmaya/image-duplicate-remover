/**
 * image-duplicate-remover
 * https://github.com/paazmaya/image-duplicate-remover
 *
 * Remove duplicate images from the two given directories recursively
 *
 * Copyright (c) Juga Paazmaya <paazmaya@yahoo.com> (https://paazmaya.fi)
 * Licensed under the MIT license
 */

import fs from 'node:fs';
import path from 'node:path';

import tape from 'tape';
import readlineSync from 'readline-sync';
import duplicateRemover, {
  deleteConfirmFile,
  deleteConfirmList,
  handleMatchingFiles
} from '../index.js';

tape('a function is exported', (test) => {
  test.plan(2);

  test.equal(typeof duplicateRemover, 'function');
  test.equal(duplicateRemover.length, 3, 'has three arguments');
});

tape('deleteConfirmFile handles negative, dry-run, and deletion answers', (test) => {
  test.plan(5);

  const originalQuestion = readlineSync.question;
  const filepath = 'tmp/delete-confirm.txt';
  fs.mkdirSync('tmp', { recursive: true });
  fs.writeFileSync(filepath, 'data');

  readlineSync.question = () => 'no';
  test.notOk(deleteConfirmFile(filepath, { verbose: false, dryRun: false }));

  readlineSync.question = () => 'yes';
  test.notOk(deleteConfirmFile(filepath, { verbose: true, dryRun: true }));
  test.ok(fs.existsSync(filepath));
  test.ok(deleteConfirmFile(filepath, { verbose: true, dryRun: false }));
  test.notOk(fs.existsSync(filepath));

  readlineSync.question = originalQuestion;
});

tape('deleteConfirmList removes accepted matches and finalizes the statement', (test) => {
  test.plan(3);

  const originalQuestion = readlineSync.question;
  readlineSync.question = () => 'yes';
  const deleted = [];
  const db = {
    prepare: () => ({
      run: (filepath) => deleted.push(filepath),
      finalize: () => test.pass('statement finalized')
    })
  };
  const match = 'tmp/list-match.txt';
  fs.mkdirSync('tmp', { recursive: true });
  fs.writeFileSync(match, 'data');

  test.equal(deleteConfirmList('primary', [match], db, {
    verbose: true,
    dryRun: false
  }), 1);
  test.deepEqual(deleted, [match]);
  readlineSync.question = originalQuestion;
});

tape('handleMatchingFiles handles populated and empty match collections', async (test) => {
  test.plan(2);

  const originalQuestion = readlineSync.question;
  readlineSync.question = () => 'no';
  const calls = [];
  const db = {
    prepare: () => ({
      run: () => calls.push('run'),
      finalize: () => {}
    })
  };

  handleMatchingFiles({ primary: ['secondary'] }, 'hash', db, {
    verbose: false,
    dryRun: true
  });
  handleMatchingFiles({}, 'filesize', db, {
    verbose: false,
    dryRun: true
  });
  readlineSync.question = originalQuestion;

  test.deepEqual(calls, []);
  test.pass('both collections handled');
});

tape('duplicate remover completes the two comparison passes', async (test) => {
  test.plan(1);

  const originalQuestion = readlineSync.question;
  readlineSync.question = () => 'no';

  try {
    await duplicateRemover(
      path.join('tests', 'fixtures', 'a'),
      path.join('tests', 'fixtures', 'b'),
      {
        database: ':memory:',
        dryRun: true,
        skipReading: false,
        verbose: true
      }
    );
    test.pass('orchestration completed');
  }
  finally {
    readlineSync.question = originalQuestion;
    fs.rmSync('database-content.json', { force: true });
  }
});

tape('duplicate remover can reuse an existing database without reading images', async (test) => {
  test.plan(1);

  await duplicateRemover('tests/fixtures/a', 'tests/fixtures/b', {
    database: ':memory:',
    dryRun: true,
    skipReading: true,
    verbose: false
  });
  fs.rmSync('database-content.json', { force: true });
  test.pass('skip-reading orchestration completed');
});
