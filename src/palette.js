import { distance, rgbToLab } from "./colour.js";

export function readPixels(data, step = 1) {
  const points = [];
  for (let index = 0; index < data.length; index += 4 * step) {
    if (data[index + 3] > 127) points.push(rgbToLab(data.subarray(index, index + 3)));
  }
  return points;
}

const average = points => [0, 1, 2].map(axis =>
  points.reduce((sum, point) => sum + point[axis], 0) / points.length);

function nearest(point, centres) {
  let best = 0;
  for (let index = 1; index < centres.length; index += 1) {
    if (distance(point, centres[index]) < distance(point, centres[best])) best = index;
  }
  return best;
}

function spreadCentres(points, count, minGap) {
  const centres = [average(points)];
  while (centres.length < count) {
    let farthest = null;
    let gap = minGap;
    for (const point of points) {
      const space = distance(point, centres[nearest(point, centres)]);
      if (space > gap) [farthest, gap] = [point, space];
    }
    if (!farthest) break;
    centres.push(farthest);
  }
  return centres;
}

export function makePalette(points, count = 6, minGap = 0.04) {
  if (!points.length) return [];
  let centres = spreadCentres(points, count, minGap);
  let groups = [];
  for (let round = 0; round < 12; round += 1) {
    groups = centres.map(() => []);
    for (const point of points) groups[nearest(point, centres)].push(point);
    groups = groups.filter(group => group.length);
    centres = groups.map(average);
  }
  return centres
    .map((colour, index) => ({ colour, share: groups[index].length / points.length }))
    .sort((first, second) => second.share - first.share);
}
