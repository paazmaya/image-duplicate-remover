import { execFileSync } from 'node:child_process';

export interface IdentifiedImage {
  bitdepth: number;
  height: number;
  uniquecolors: number;
  width: number;
}

const normaliseOutput = (gmOutput: string): IdentifiedImage | false => {
  const values = gmOutput.trim().split(/\s+/u);
  if (values.length !== 4 || values.some((value) => !/^\d+$/u.test(value))) {
    return false;
  }

  return {
    bitdepth: Number(values[0]),
    height: Number(values[1]),
    uniquecolors: Number(values[2]),
    width: Number(values[3])
  };
};

type IdentifyRunner = (
  command: string,
  args: readonly string[]
) => string;

const runGraphicsMagick: IdentifyRunner = (command, args) =>
  execFileSync(command, args, { encoding: 'utf8' });

const identifyImage = (
  filepath: string,
  run: IdentifyRunner = runGraphicsMagick
): IdentifiedImage | false => {
  try {
    const stdout = run('gm', [
      'identify',
      '-depth',
      '8',
      '-ping',
      '-format',
      '%q %h %k %w',
      filepath
    ]);
    return normaliseOutput(stdout);
  }
  catch {
    console.error('Identification failed', filepath);
    return false;
  }
};

export { normaliseOutput };
export default identifyImage;
