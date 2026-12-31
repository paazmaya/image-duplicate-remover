import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import getImageFiles from '../../dist/lib/get-image-files.js';
import isMedia from '../../dist/lib/is-media.js';
import readImage, { imageSize } from '../../dist/lib/read-image.js';

test('isMedia recognises image and video extensions case-insensitively', () => {
  assert.equal(isMedia('awesome.MOV'), true);
  assert.equal(isMedia('VIDEO.d.mTS'), true);
  assert.equal(isMedia('picture.PNG'), true);
  assert.equal(isMedia('notes.txt'), false);
});

test('getImageFiles recursively finds fixture media', () => {
  assert.equal(getImageFiles(path.join('tests', 'fixtures', 'a')).length, 4);
  assert.equal(getImageFiles(path.join('tests', 'fixtures', 'a'), {
    verbose: true
  }).length, 4);
});

test('getImageFiles tolerates inaccessible roots and entries', () => {
  assert.deepEqual(getImageFiles('not-here'), []);

  const directory = mkdtempSync(path.join(tmpdir(), 'image-files-'));
  try {
    symlinkSync('missing-target', path.join(directory, 'broken.png'));
    mkdirSync(path.join(directory, 'nested'));
    assert.deepEqual(getImageFiles(directory), []);
  }
  finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('readImage returns typed metadata and rejects inaccessible paths', () => {
  const filepath = path.join('tests', 'fixtures', 'a', 'You Dont Know npm.png');
  const data = readImage(filepath);
  assert.notEqual(data, false);
  if (data !== false) {
    assert.equal(data.filepath, filepath);
    assert.equal(data.filesize, 3155);
    assert.match(data.hash, /^[a-f0-9]{64}$/u);
    assert.equal(data.filesize, imageSize(filepath));
  }
  assert.equal(readImage('i am not here'), false);
  assert.equal(readImage(filepath, () => false), false);
  assert.equal(readImage(filepath, () => {
    throw new Error('hash failed');
  }), false);
});
