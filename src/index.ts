import { unlink } from 'node:fs/promises';
import type { DatabaseSync } from 'node:sqlite';

import database from './lib/database.js';
import findMatching from './lib/find-matching.js';
import getImageFiles from './lib/get-image-files.js';
import { terminalPrompt } from './lib/prompt.js';
import storeImageData from './lib/store-image-data.js';
import type {
  ComparisonSummary,
  DuplicateRemoverOptions,
  DuplicateRemoverSummary,
  MatchGroups,
  WorkingOptions
} from './types.js';

const createWorkingOptions = (
  options: DuplicateRemoverOptions
): WorkingOptions => ({
  verbose: options.verbose ?? false,
  dryRun: options.dryRun ?? false,
  database: options.database ?? null,
  skipReading: options.skipReading ?? false,
  metric: options.metric ?? 'mse',
  dumpJson: options.dumpJson ?? null,
  prompt: options.prompt ?? terminalPrompt
});

const deleteConfirmFile = async (
  filepath: string,
  options: DuplicateRemoverOptions
): Promise<boolean> => {
  const working = createWorkingOptions(options);
  console.log(filepath);

  if (working.dryRun) {
    return false;
  }

  const answer = await working.prompt('Delete the above file y/N: ');
  if (!/^y(es)?$/iu.test(answer)) {
    return false;
  }

  if (working.verbose) {
    console.log(`Removing "${filepath}"`);
  }

  await unlink(filepath);
  return true;
};

const deleteConfirmList = async (
  item: string,
  list: readonly string[],
  databaseConnection: DatabaseSync,
  options: DuplicateRemoverOptions
): Promise<number> => {
  let total = 0;
  console.log(item);
  console.log(`Number of matches ${list.length}`);

  const statement = databaseConnection.prepare(
    'DELETE FROM files WHERE filepath=?'
  );

  for (const matchItem of list) {
    if (await deleteConfirmFile(matchItem, options)) {
      statement.run(matchItem);
      total += 1;
    }
  }

  return total;
};

const handleMatchingFiles = async (
  matchingFiles: MatchGroups,
  key: 'hash' | 'filesize',
  databaseConnection: DatabaseSync,
  options: DuplicateRemoverOptions
): Promise<number> => {
  const keys = Object.keys(matchingFiles);
  console.log(
    `Total of ${keys.length} primary image files had exact "${key}" matches under the secondary directory`
  );

  let total = 0;
  for (const primaryItem of keys) {
    total += await deleteConfirmList(
      primaryItem,
      matchingFiles[primaryItem] ?? [],
      databaseConnection,
      options
    );
  }

  console.log(`Total of ${total} files removed`);
  console.log('');
  return total;
};

const runComparison = async (
  key: 'hash' | 'filesize',
  primaryImages: readonly string[],
  secondaryImages: readonly string[],
  databaseConnection: DatabaseSync,
  options: DuplicateRemoverOptions
): Promise<ComparisonSummary> => {
  const matchingFiles = await findMatching(
    primaryImages,
    secondaryImages,
    databaseConnection,
    key
  );
  const removed = await handleMatchingFiles(
    matchingFiles,
    key,
    databaseConnection,
    options
  );

  return {
    key,
    primaryFiles: Object.keys(matchingFiles).length,
    removed
  };
};

const imageDuplicateRemover = async (
  primaryDir: string,
  secondaryDir: string,
  options: DuplicateRemoverOptions
): Promise<DuplicateRemoverSummary> => {
  const working = createWorkingOptions(options);
  const databaseConnection = database.connect(working.database);

  try {
    const primaryImages = getImageFiles(primaryDir, working);
    const primarySet = new Set(primaryImages);
    const secondaryImages = getImageFiles(secondaryDir, working)
      .filter((item) => !primarySet.has(item));

    if (working.verbose) {
      console.log(
        `Found ${primaryImages.length} primary images to compare with ${secondaryImages.length} secondary images`
      );
    }

    if (!working.skipReading) {
      storeImageData(primaryImages, databaseConnection, working);
      storeImageData(secondaryImages, databaseConnection, working);
    }

    const comparisons = [
      await runComparison(
        'hash',
        primaryImages,
        secondaryImages,
        databaseConnection,
        working
      ),
      await runComparison(
        'filesize',
        primaryImages,
        secondaryImages,
        databaseConnection,
        working
      )
    ];

    if (working.dumpJson !== null) {
      await database.saveJSON(databaseConnection, working.dumpJson);
    }

    return {
      primaryImages: primaryImages.length,
      secondaryImages: secondaryImages.length,
      comparisons,
      removed: comparisons.reduce((total, item) => total + item.removed, 0)
    };
  }
  finally {
    working.prompt.close?.();
    databaseConnection.close();
  }
};

export type {
  ComparisonKey,
  ComparisonMetrics,
  ComparisonSummary,
  DatabaseFileRow,
  DuplicateRemoverOptions,
  DuplicateRemoverSummary,
  ImageMetadata,
  MatchGroups,
  MatchResult,
  Prompt
} from './types.js';

export {
  deleteConfirmFile,
  deleteConfirmList,
  handleMatchingFiles
};
export default imageDuplicateRemover;
