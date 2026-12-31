import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';

export const makeWorkspace = () => {
  const directory = mkdtempSync(path.join(process.cwd(), '.test-workspace-'));
  return {
    directory,
    cleanup: () => rmSync(directory, { recursive: true, force: true })
  };
};
