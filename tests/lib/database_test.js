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

import tape from 'tape';
import database from '../../lib/database.js';

tape('creates new table in memory when initialising', (test) => {
  test.plan(1);

  const db = database.connect();
  test.equal(db.pragma('table_info(files)').length, 8);
  db.close();
});

tape('saves database contents and handles a failed query', (test) => {
  test.plan(3);

  const path = 'tmp/database-content.json';
  fs.mkdirSync('tmp', { recursive: true });
  const db = database.connect();
  database.saveJSON(db, path);
  test.ok(JSON.parse(fs.readFileSync(path, 'utf8')).files instanceof Array);
  db.close();

  const failed = {
    prepare: () => ({
      all: () => null
    })
  };
  database.saveJSON(failed, path);
  test.equal(JSON.parse(fs.readFileSync(path, 'utf8')).files.length, 0);
  test.pass('failed query handled');
});
