import { distance } from "./colour.js";

const CLOSE = 0.09;

export function colourMatch(palette, wanted) {
  return palette.reduce((sum, { colour, share }) =>
    sum + Math.sqrt(share) * Math.exp(-((distance(colour, wanted) / CLOSE) ** 2)), 0);
}

export function paletteGap(first, second) {
  const oneWay = (from, to) => from.reduce((sum, { colour, share }) =>
    sum + share * Math.min(...to.map(other => distance(colour, other.colour))), 0);
  if (!first.length || !second.length) return Infinity;
  return (oneWay(first, second) + oneWay(second, first)) / 2;
}

export function searchByColour(photos, wanted, minimum = 0.1) {
  return photos
    .map(photo => ({ photo, score: colourMatch(photo.palette, wanted) }))
    .filter(({ score }) => score >= minimum)
    .sort((first, second) => second.score - first.score)
    .map(({ photo }) => photo);
}

export function similarTo(photos, chosen) {
  return photos
    .map(photo => ({ photo, gap: photo === chosen ? -1 : paletteGap(photo.palette, chosen.palette) }))
    .sort((first, second) => first.gap - second.gap)
    .map(({ photo }) => photo);
}
