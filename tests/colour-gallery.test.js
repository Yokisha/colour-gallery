import assert from "node:assert/strict";
import { test } from "node:test";

import { distance, hexToLab, labToRgb, rgbToLab } from "../src/colour.js";
import { arrangeRows } from "../src/layout.js";
import { makePalette, readPixels } from "../src/palette.js";
import { searchByColour, similarTo } from "../src/search.js";

const pixels = (...groups) => Uint8ClampedArray.from(
  groups.flatMap(([count, ...rgba]) => Array(count).fill(rgba).flat()));
const photo = (name, ...groups) => ({ name, palette: makePalette(readPixels(pixels(...groups))) });

const RED = [200, 30, 30, 255];
const BLUE = [30, 60, 200, 255];
const GREEN = [30, 160, 60, 255];

test("colours survive conversion and back", () => {
  for (const colour of [[0, 0, 0], [255, 255, 255], [200, 30, 30], [12, 180, 99]]) {
    assert.deepEqual(labToRgb(rgbToLab(colour)), colour);
  }
  assert.ok(Math.abs(hexToLab("#ffffff")[0] - 1) < 1e-4);
});

test("a palette reports each colour and its share", () => {
  const palette = makePalette(readPixels(pixels([75, ...RED], [25, ...BLUE])));
  assert.deepEqual(palette.map(p => p.share), [0.75, 0.25]);
  assert.ok(distance(palette[0].colour, rgbToLab(RED)) < 1e-6);
});

test("plain and transparent pictures are handled", () => {
  assert.equal(makePalette(readPixels(pixels([50, ...RED]))).length, 1);
  assert.deepEqual(makePalette(readPixels(pixels([50, 0, 0, 0, 0]))), []);
});

test("colour search ranks by amount and drops photos without the colour", () => {
  const photos = [photo("some", [20, ...RED], [80, ...BLUE]), photo("none", [100, ...GREEN]),
    photo("mostly", [90, ...RED], [10, ...BLUE])];
  assert.deepEqual(searchByColour(photos, rgbToLab(RED)).map(p => p.name), ["mostly", "some"]);
});

test("similar photos start with the chosen one", () => {
  const photos = [photo("green", [100, ...GREEN]), photo("red", [100, ...RED]),
    photo("dark red", [100, 170, 25, 25, 255])];
  assert.deepEqual(similarTo(photos, photos[1]).map(p => p.name), ["red", "dark red", "green"]);
});

test("rows use every photo once and fill the width", () => {
  const ratios = [1.5, 0.7, 1.3, 1.8, 1, 0.8, 1.5, 1.5, 0.6];
  const rows = arrangeRows(ratios, 900, 220, 8);
  assert.equal(rows[0].start, 0);
  assert.equal(rows.at(-1).end, ratios.length);
  rows.forEach((row, index) => {
    if (index) assert.equal(row.start, rows[index - 1].end);
    const list = ratios.slice(row.start, row.end);
    const used = list.reduce((sum, ratio) => sum + ratio * row.height, 8 * (list.length - 1));
    if (index < rows.length - 1) assert.ok(Math.abs(used - 900) < 1e-6);
    else assert.ok(used <= 900 + 1e-6);
  });
});

test("rows handle no photos and one very wide photo", () => {
  assert.deepEqual(arrangeRows([], 900, 220, 8), []);
  assert.ok(arrangeRows([20], 900, 220, 8)[0].height <= 45);
});
