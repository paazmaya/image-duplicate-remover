import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';

import type { DuplicateRemoverOptions } from '../types.js';
import isMedia from './is-media.js';

const findFiles = (directory: string): string[] => {
  let entries: string[];
  try {
    entries = readdirSync(directory);
  }
  catch {
    console.error(`File "${directory}" could not be accessed`);
    return [];
  }

  const files: string[] = [];
  for (const entry of entries) {
    const filepath = path.join(directory, entry);
    try {
      const stats = statSync(filepath);
      if (stats.isDirectory()) {
        files.push(...findFiles(filepath));
      }
      else if (stats.isFile()) {
        files.push(filepath);
      }
    }
    catch {
      console.error(`File "${filepath}" could not be accessed`);
    }
  }

  return files;
};

const getImageFiles = (
  directory: string,
  options: Pick<DuplicateRemoverOptions, 'verbose'> = {}
): string[] => {
  if (options.verbose) {
    console.log(`Reading directory "${directory}"`);
  }

  return findFiles(directory).filter(isMedia);
};

export default getImageFiles;
