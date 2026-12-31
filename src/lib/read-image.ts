import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';

import type { ImageMetadata } from '../types.js';

type HashGenerator = (
  filepath: string,
  algorithm: string
) => string | false;

const imageSize = (filepath: string): number => statSync(filepath).size;

const generateHash: HashGenerator = (filepath, algorithm) =>
  createHash(algorithm).update(readFileSync(filepath)).digest('hex');

const readImage = (
  filepath: string,
  generate: HashGenerator = generateHash
): ImageMetadata | false => {
  try {
    statSync(filepath);
  }
  catch {
    console.error(`File "${filepath}" could not be accessed`);
    return false;
  }

  let hash: string | false;
  try {
    hash = generate(filepath, 'sha256');
  }
  catch (error: unknown) {
    console.error(
      `Failed to hash "${filepath}": ${error instanceof Error ? error.message : String(error)}`
    );
    return false;
  }
  if (!hash) {
    return false;
  }

  return {
    filepath,
    hash,
    filesize: imageSize(filepath),
    bitdepth: null,
    height: null,
    timestamp: Math.round(Date.now() / 1000),
    uniquecolors: null,
    width: null
  };
};

export default readImage;
export { imageSize };
