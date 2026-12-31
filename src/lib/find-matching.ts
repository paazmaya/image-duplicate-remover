import type { DatabaseSync } from 'node:sqlite';

import type {
  ComparisonKey,
  MatchGroups,
  MatchResult
} from '../types.js';

const buildQuery = (key: ComparisonKey): string => `SELECT B.filepath
  FROM files A, files B
  WHERE A.filepath = ?
    AND A.filepath IS NOT B.filepath
    AND A.${key} = B.${key}`;

export const QUERY_PREPARE = buildQuery('hash');

const solvePromises = (solved: readonly MatchResult[]): MatchGroups => {
  const collection: MatchGroups = {};

  for (const item of solved) {
    if (item.matches.length > 0) {
      collection[item.primary] = item.matches;
    }
  }

  return collection;
};

const isFilepathRow = (row: object): row is { filepath: string } =>
  'filepath' in row && typeof row.filepath === 'string';

const queryDatabase = async (
  primaryItem: string,
  secondaryImages: readonly string[],
  database: DatabaseSync,
  key: ComparisonKey = 'hash'
): Promise<MatchResult> => {
  const rows = database.prepare(buildQuery(key)).all(primaryItem);
  const secondarySet = new Set(secondaryImages);
  const matches: string[] = [];

  for (const row of rows) {
    if (isFilepathRow(row) && secondarySet.has(row.filepath)) {
      matches.push(row.filepath);
    }
  }

  return {
    primary: primaryItem,
    matches
  };
};

const findMatching = async (
  primaryImages: readonly string[] | null,
  secondaryImages: readonly string[] | null,
  database: DatabaseSync,
  key: ComparisonKey | string | null = 'hash'
): Promise<MatchGroups> => {
  if (!Array.isArray(primaryImages) || !Array.isArray(secondaryImages)) {
    return {};
  }

  if (key !== 'hash' && key !== 'filesize') {
    return {};
  }

  const solved = await Promise.all(
    primaryImages.map((primaryItem) =>
      queryDatabase(primaryItem, secondaryImages, database, key)
    )
  );

  return solvePromises(solved);
};

export { buildQuery, queryDatabase, solvePromises };
export default findMatching;
