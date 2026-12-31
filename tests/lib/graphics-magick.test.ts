import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';

import compareImages, { normaliseMetrics } from '../../dist/lib/compare-images.js';
import identifyImage, { normaliseOutput } from '../../dist/lib/identify-image.js';

test('GraphicsMagick compares and identifies files with argument-safe paths', () => {
  const a = path.join('tests', 'fixtures', 'a', 'jukka-paasonen.jpg');
  const b = path.join('tests', 'fixtures', 'b', 'jukka-paasonen.jpg');
  assert.deepEqual(compareImages(a, b), {
    blue: 0,
    green: 0,
    red: 0,
    total: 0
  });

  const png = path.join('tests', 'fixtures', 'a', 'You Dont Know npm.png');
  assert.deepEqual(identifyImage(png), {
    bitdepth: 8,
    height: 662,
    uniquecolors: 2,
    width: 1236
  });
});

test('GraphicsMagick helpers reject unsupported and malformed input', () => {
  assert.equal(compareImages('not-here', 'also-not-here'), false);
  const compared = compareImages(
    path.join('tests', 'fixtures', 'a', 'jukka-paasonen.jpg'),
    path.join('tests', 'fixtures', 'b', 'jukka-paasonen.jpg'),
    { metric: 'mse' }
  );
  assert.notEqual(compared, false);
  if (compared !== false) {
    assert.equal(compared.total, 0);
  }
  assert.equal(normaliseMetrics('Red: 0.0'), false);
  assert.equal(normaliseOutput('not numeric'), false);
  assert.equal(identifyImage('fixture.png', () => 'not numeric'), false);
  assert.equal(identifyImage('not-here-to-be-found'), false);
  assert.equal(identifyImage('tests/cli.test.ts'), false);
});
