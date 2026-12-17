const SCENES = [
  ["Generated dawn", 480, 320, ["#f6b48f", "#e8707a", "#5b3a6e"], "#2a1f3d"],
  ["Generated lake", 360, 480, ["#bfe3f2", "#6fb1d6", "#2d6fa3"], "#123a5c"],
  ["Generated forest", 520, 320, ["#dbe8c4", "#8bb174", "#3f7247"], "#173d2b"],
  ["Generated desert", 480, 300, ["#f9dfa7", "#e9a959", "#c46a33"], "#6d3218"],
  ["Generated snow", 320, 420, ["#f4f7fb", "#cfdbe8", "#9fb3c8"], "#5a6f86"],
  ["Generated night", 560, 320, ["#1b2350", "#141a3c", "#0c1026"], "#05070f"],
  ["Generated meadow", 420, 420, ["#a9d8f0", "#cfe58f", "#7cb342"], "#3c6e1f"],
  ["Generated sunset", 500, 340, ["#ffcf6b", "#f2703f", "#a92f4b"], "#3b1230"],
];

export function drawSamples() {
  return Promise.all(SCENES.map(([name, width, height, sky, ground]) => {
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const pen = canvas.getContext("2d");
    const gradient = pen.createLinearGradient(0, 0, 0, height);
    sky.forEach((colour, index) => gradient.addColorStop(index / (sky.length - 1), colour));
    pen.fillStyle = gradient;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = ground;
    pen.beginPath();
    pen.moveTo(0, height);
    for (let x = 0; x <= width; x += 4) {
      pen.lineTo(x, height * (0.74 + 0.07 * Math.sin(x / 70) + 0.03 * Math.sin(x / 23)));
    }
    pen.lineTo(width, height);
    pen.fill();
    return new Promise(resolve => canvas.toBlob(blob =>
      resolve(new File([blob], `${name}.png`, { type: "image/png" })), "image/png"));
  }));
}
