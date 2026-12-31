import { writeFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

import type { DatabaseFileRow } from '../types.js';

const CREATE_TABLE = `
  CREATE TABLE IF NOT EXISTS files (
    filepath TEXT PRIMARY KEY,
    hash TEXT,
    filesize REAL,
    bitdepth REAL,
    height REAL,
    timestamp REAL,
    uniquecolors REAL,
    width REAL
  ) WITHOUT ROWID
`;

const isNullableNumber = (value: unknown): value is number | null =>
  value === null || typeof value === 'number';

const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === 'string';

const isDatabaseFileRow = (row: object): row is DatabaseFileRow => {
  if (
    !('filepath' in row)
    || !('hash' in row)
    || !('filesize' in row)
    || !('bitdepth' in row)
    || !('height' in row)
    || !('timestamp' in row)
    || !('uniquecolors' in row)
    || !('width' in row)
  ) {
    return false;
  }

  return typeof row.filepath === 'string'
    && isNullableString(row.hash)
    && isNullableNumber(row.filesize)
    && isNullableNumber(row.bitdepth)
    && isNullableNumber(row.height)
    && isNullableNumber(row.timestamp)
    && isNullableNumber(row.uniquecolors)
    && isNullableNumber(row.width);
};

const connect = (location?: string | null): DatabaseSync => {
  const database = new DatabaseSync(location || ':memory:');
  database.exec(CREATE_TABLE);
  return database;
};

const saveDatabaseContents = async (
  database: DatabaseSync,
  filename: string
): Promise<DatabaseFileRow[]> => {
  const rows = database.prepare('SELECT * FROM files').all();
  const files: DatabaseFileRow[] = [];

  for (const row of rows) {
    if (isDatabaseFileRow(row)) {
      files.push(row);
    }
  }

  await writeFile(filename, `${JSON.stringify({ files }, null, 2)}\n`, 'utf8');
  return files;
};

export { saveDatabaseContents, connect, isDatabaseFileRow };
export default {
  connect,
  saveJSON: saveDatabaseContents
};
