import { hexToLab, labToRgb } from "./colour.js";
import { arrangeRows } from "./layout.js";
import { makePalette, readPixels } from "./palette.js";
import { drawSamples } from "./samples.js";
import { searchByColour, similarTo } from "./search.js";

const GAP = 8;
const find = selector => document.querySelector(selector);
const gallery = find("#gallery");
const viewer = find("#viewer");
let photos = [];
let shown = [];
let current = 0;

async function readPhoto(file) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 80 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const ratio = picture.width / picture.height;
  picture.close();
  return {
    name: file.name.replace(/\.[^.]+$/, ""),
    url: URL.createObjectURL(file),
    ratio,
    palette: makePalette(readPixels(pen.getImageData(0, 0, canvas.width, canvas.height).data)),
  };
}

async function addFiles(files) {
  const results = await Promise.allSettled(files.map(readPhoto));
  photos = photos.concat(results.filter(r => r.status === "fulfilled").map(r => r.value));
  const failed = results.filter(r => r.status === "rejected").length;
  showAll(failed ? `${failed} files could not be opened as images.` : "");
}

function paletteStrip(palette) {
  const strip = document.createElement("span");
  strip.className = "palette";
  for (const { colour, share } of palette) {
    const part = document.createElement("span");
    part.style.flexGrow = share;
    part.style.background = `rgb(${labToRgb(colour).join(" ")})`;
    strip.append(part);
  }
  return strip;
}

function photoButton(photo, index, height) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "photo";
  button.style.width = `${photo.ratio * height}px`;
  const image = new Image();
  image.src = photo.url;
  image.alt = photo.name;
  image.style.height = `${height}px`;
  button.append(image, paletteStrip(photo.palette));
  button.addEventListener("click", () => openViewer(index));
  return button;
}

function draw() {
  const width = gallery.clientWidth;
  const rows = arrangeRows(shown.map(photo => photo.ratio), width, width < 600 ? 150 : 230, GAP);
  gallery.replaceChildren(...rows.map(({ start, end, height }) => {
    const row = document.createElement("div");
    row.className = "row";
    row.append(...shown.slice(start, end).map((photo, i) => photoButton(photo, start + i, height)));
    return row;
  }));
}

function show(list, message) {
  shown = list;
  find("#status").textContent = message;
  find("#tools").hidden = !photos.length;
  find("#welcome").hidden = photos.length > 0;
  draw();
}

function showAll(note = "") {
  show(photos, `${photos.length} photos. ${note}`.trim());
}

function searchColour() {
  const hex = find("#colour").value;
  const found = searchByColour(photos, hexToLab(hex));
  show(found, found.length ? `${found.length} of ${photos.length} photos contain a colour near ${hex}`
    : `No photo contains a colour near ${hex}`);
}

function openViewer(index) {
  current = (index + shown.length) % shown.length;
  const photo = shown[current];
  find("#large").src = photo.url;
  find("#large").alt = photo.name;
  find("#caption").textContent = `${photo.name} (${current + 1} of ${shown.length})`;
  find("#large-palette").replaceChildren(paletteStrip(photo.palette));
  if (!viewer.open) viewer.showModal();
}

const isImage = file => file.type.startsWith("image/");

find("#files").addEventListener("change", event => {
  addFiles([...event.target.files].filter(isImage));
  event.target.value = "";
});
find("#samples").addEventListener("click", async () => addFiles(await drawSamples()));
find("#colour").addEventListener("input", searchColour);
find("#all").addEventListener("click", () => showAll());
find("#previous").addEventListener("click", () => openViewer(current - 1));
find("#next").addEventListener("click", () => openViewer(current + 1));
find("#close").addEventListener("click", () => viewer.close());
find("#similar").addEventListener("click", () => {
  const photo = shown[current];
  viewer.close();
  show(similarTo(photos, photo), `Closest colours to ${photo.name} first`);
});
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") openViewer(current - 1);
  if (event.key === "ArrowRight") openViewer(current + 1);
});
document.addEventListener("dragover", event => event.preventDefault());
document.addEventListener("drop", event => {
  event.preventDefault();
  addFiles([...event.dataTransfer.files].filter(isImage));
});

let lastWidth = 0;
new ResizeObserver(() => {
  if (gallery.clientWidth === lastWidth) return;
  lastWidth = gallery.clientWidth;
  requestAnimationFrame(draw);
}).observe(gallery);
