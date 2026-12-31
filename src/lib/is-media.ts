import path from 'node:path';

import imageExtensions from 'image-extensions/image-extensions.json' with { type: 'json' };

const VIDEO_EXTENSIONS = ['mp4', 'avi', 'mpg', 'mpeg', 'mts', 'mov'];
const EXTENSIONS = new Set([
  ...imageExtensions,
  ...VIDEO_EXTENSIONS
].map((extension) => extension.toLowerCase()));

const isMedia = (filepath: string): boolean =>
  EXTENSIONS.has(path.extname(filepath).slice(1).toLowerCase());

export default isMedia;
