import { execFileSync } from 'node:child_process';

import type { ComparisonMetrics, DuplicateRemoverOptions } from '../types.js';

const GM_COMPARE_NUMBERS_EXPR = /^\s+(\w+):\s+([\d.]+)/gmu;
const METRIC_KEYS = ['blue', 'green', 'red', 'total'];

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const normaliseMetrics = (gmOutput: string): ComparisonMetrics | false => {
  const values = new Map<string, number>();
  for (const match of gmOutput.matchAll(GM_COMPARE_NUMBERS_EXPR)) {
    if (match[1] !== undefined && match[2] !== undefined) {
      values.set(match[1].toLowerCase(), Number.parseFloat(match[2]));
    }
  }

  if (!METRIC_KEYS.every((key) => values.has(key))) {
    return false;
  }

  return {
    blue: values.get('blue') ?? 0,
    green: values.get('green') ?? 0,
    red: values.get('red') ?? 0,
    total: values.get('total') ?? 0
  };
};

const compareImages = (
  a: string,
  b: string,
  options: Pick<DuplicateRemoverOptions, 'metric'> = {}
): ComparisonMetrics | false => {
  const metric = options.metric || 'mse';

  try {
    const stdout = execFileSync('gm', [
      'compare',
      '-depth',
      '8',
      '-colorspace',
      'RGB',
      '-metric',
      metric,
      a,
      b
    ], {
      encoding: 'utf8'
    });

    return normaliseMetrics(stdout);
  }
  catch (error: unknown) {
    console.error('Comparison failed', a, b);
    console.error(errorMessage(error));
    return false;
  }
};

export { normaliseMetrics };
export default compareImages;
