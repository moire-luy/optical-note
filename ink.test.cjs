'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Ink = require('./ink.js');

// Each entry is a pixel's alpha, in row-major order.
function image(width, ...alpha) {
  const data = new Uint8ClampedArray(alpha.length * 4);
  alpha.forEach((value, i) => {
    data[i * 4 + 3] = value;
  });
  return { width, height: alpha.length / width, data };
}

test('an empty alpha channel has no center even with nonzero RGB', () => {
  const blank = image(2, 0, 0, 0, 0);
  blank.data.set([255, 127, 63], 0);
  assert.equal(Ink.measure(blank), null);
  assert.equal(Ink.compare(blank, 5, -1), null);
});

test('the first pixel starts at the origin and is centered at half a pixel', () => {
  assert.deepEqual(Ink.measure(image(1, 255)), {
    x: 0.5,
    y: 0.5,
    weight: 1,
    bounds: { left: 0, top: 0, right: 1, bottom: 1 },
  });
});

test('the right and bottom edges are exclusive, including a faint edge pixel', () => {
  const dots = image(4, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 255);
  assert.deepEqual(Ink.measure(dots).bounds, { left: 1, top: 1, right: 4, bottom: 3 });
});

test('alpha determines mass and position independently of RGB', () => {
  const dots = image(3, 85, 0, 0, 0, 0, 170);
  dots.data.set([255, 255, 255], 0);
  const expected = {
    x: 0.5 + 4 / 3,
    y: 0.5 + 2 / 3,
    weight: 1,
    bounds: { left: 0, top: 0, right: 3, bottom: 2 },
  };
  assert.deepEqual(Ink.measure(dots), expected);
  assert.deepEqual(Ink.measure({ ...dots, data: new Uint8Array(dots.data) }), expected);
});

test('symmetrical odd and even images need no correction', () => {
  for (const sample of [image(3, 127, 255, 127), image(2, 255, 0, 0, 255)]) {
    assert.deepEqual(Ink.compare(sample, 0, 0).ink, { x: 0, y: 0 });
  }
});

test('an upper-left mark moves right and down while eye offsets remain independent', () => {
  const mark = image(5, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  assert.deepEqual(Ink.compare(mark, -0.25, 1.5), {
    box: { x: 0, y: 0 },
    ink: { x: 2, y: 0.5 },
    eye: { x: -0.25, y: 1.5 },
  });
});

test('pixel scale converts only the measured correction into CSS pixels', () => {
  const mark = image(3, 0, 0, 0, 0, 0, 255);
  assert.deepEqual(Ink.compare(mark, 1, -1, 2), {
    box: { x: 0, y: 0 },
    ink: { x: -0.5, y: -0.25 },
    eye: { x: 1, y: -1 },
  });
  assert.deepEqual(Ink.compare(mark, 0, 0, 1.25).ink, { x: -0.8, y: -0.4 });
});

test('measuring and comparing leave source bytes unchanged', () => {
  const sample = image(3, 1, 127, 0);
  const bytes = sample.data.slice();
  Ink.measure(sample);
  Ink.compare(sample, 3, -2);
  assert.deepEqual(sample.data, bytes);
});

test('rejects malformed dimensions and mismatched buffers', () => {
  const sample = image(1, 255);
  assert.throws(() => Ink.measure(null), TypeError);
  for (const size of [0, -1, 1.5, '1', Infinity, Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => Ink.measure({ ...sample, width: size }), RangeError);
    assert.throws(() => Ink.measure({ ...sample, height: size }), RangeError);
  }
  for (const data of [null, [0, 0, 0, 255], new Int8Array(4), new Uint16Array(4)]) {
    assert.throws(() => Ink.measure({ ...sample, data }), TypeError);
  }
  for (const length of [0, 3, 5]) {
    assert.throws(() => Ink.measure({ ...sample, data: new Uint8Array(length) }), RangeError);
  }
});

test('checks offsets and scale even when the image is transparent', () => {
  const blank = image(1, 0);
  for (const offset of [null, NaN, Infinity, '1', undefined]) {
    assert.throws(() => Ink.compare(blank, offset, 0), TypeError);
    assert.throws(() => Ink.compare(blank, 0, offset), TypeError);
  }
  for (const scale of [0, -1, NaN, Infinity, '1', null]) {
    assert.throws(() => Ink.compare(blank, 0, 0, scale), RangeError);
  }
  assert.throws(() => Ink.compare(image(2, 255, 0), 0, 0, Number.MIN_VALUE), RangeError);
});
