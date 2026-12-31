import type { DatabaseSync } from 'node:sqlite';

import type { DuplicateRemoverOptions } from '../types.js';
import readImage from './read-image.js';

const INSERT_DATA = `INSERT OR REPLACE INTO files
  (filepath, hash, filesize, bitdepth, height, timestamp, uniquecolors, width)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

const storeImageData = (
  list: readonly string[],
  database: DatabaseSync | null,
  options: Pick<DuplicateRemoverOptions, 'verbose'> = {}
): DatabaseSync | false => {
  if (!Array.isArray(list) || list.length === 0 || !database) {
    return false;
  }

  const statement = database.prepare(INSERT_DATA);
  for (const filepath of list) {
    if (options.verbose) {
      console.log(`Reading file: ${filepath}`);
    }

    const data = readImage(filepath);
    if (data) {
      statement.run(
        data.filepath,
        data.hash,
        data.filesize,
        data.bitdepth,
        data.height,
        data.timestamp,
        data.uniquecolors,
        data.width
      );
    }
  }

  return database;
};

export { INSERT_DATA };
export default storeImageData;
