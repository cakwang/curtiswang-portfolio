"use strict";

// Each mode sets the canvas blend operation, the background the circles sit on
// (blending depends on it), and the three starting colors.
const MODES = [
  {
    name: "Additive (RGB light)",
    operation: "lighter",
    background: "#000000",
    colors: ["#ff0000", "#00ff00", "#0000ff"],
    description:
      "Like colored spotlights in a dark room: light adds up. Red, green, and blue pair into yellow, magenta, and cyan, and all three make white.",
  },
  {
    name: "Subtractive (CMY ink)",
    operation: "multiply",
    background: "#ffffff",
    colors: ["#00ffff", "#ff00ff", "#ffff00"],
    description:
      "Like ink or filters over white light: each layer absorbs some of it. Cyan, magenta, and yellow pair into blue, red, and green, and all three make black.",
  },
  {
    name: "Screen (CMY light)",
    operation: "screen",
    background: "#000000",
    colors: ["#00ffff", "#ff00ff", "#ffff00"],
    description:
      "Cyan, magenta, and yellow as projected light instead of ink. Any two already contain full red, green, and blue, so every overlap is white.",
  },
  {
    name: "Difference",
    operation: "difference",
    background: "#000000",
    colors: ["#00ffff", "#ff00ff", "#ffff00"],
    description:
      "Subtracts the darker value from the lighter one in each channel. Any two of these colors produce the third, and all three cancel to black.",
  },
  {
    name: "Exclusion",
    operation: "exclusion",
    background: "#000000",
    colors: ["#ff8c1a", "#1ab2a6", "#8c4dff"],
    description:
      "A softer, lower-contrast relative of Difference. Midtones drift toward gray instead of canceling sharply.",
  },
  {
    name: "Lighten",
    operation: "lighten",
    background: "#000000",
    colors: ["#e6552e", "#2e9e5b", "#3b5bdb"],
    description:
      "Keeps the higher red, green, and blue value from the overlapping layers. Unlike Additive, values are never summed.",
  },
  {
    name: "Darken",
    operation: "darken",
    background: "#ffffff",
    colors: ["#ffb03b", "#5cd6c0", "#c58cff"],
    description:
      "Keeps the lower red, green, and blue value from the overlapping layers. Unlike Subtractive, values are never multiplied.",
  },
  {
    name: "Overlay",
    operation: "overlay",
    background: "#808080",
    colors: ["#e64545", "#40bf6a", "#4d79ff"],
    description:
      "Multiplies where the layer below is dark and screens where it is light, which boosts contrast. Layer order matters here: the lower circle has the most influence.",
  },
];

// Circle positions are measured from the center of the canvas, in units that
// scale with it. The canvas can be any shape: at least FIT_WIDTH x FIT_HEIGHT
// units are always visible, which leaves a margin around the starting group.
const RADIUS = 120;
const FIT_WIDTH = 480;
const FIT_HEIGHT = 430;
const START_POSITIONS = [
  { x: 0, y: -60 },
  { x: -70, y: 60 },
  { x: 70, y: 60 },
];

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const stage = document.getElementById("stage");
const modeSelect = document.getElementById("mode");
const infoButton = document.getElementById("info");
const description = document.getElementById("description");
const mixList = document.getElementById("mixes");

const circles = START_POSITIONS.map((position) => ({ ...position }));
const drags = new Map(); // pointerId -> { circle, offsetX, offsetY }
let mode = MODES[0];
let width = FIT_WIDTH; // canvas size in CSS pixels
let height = FIT_HEIGHT;
let scale = 1; // CSS pixels per unit

// Invisible buttons that follow the circles so they can be moved by keyboard.
const handles = circles.map(() => {
  const handle = document.createElement("button");
  handle.type = "button";
  handle.className = "handle";
  handle.setAttribute("aria-describedby", "hint");
  stage.append(handle);
  return handle;
});

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = mode.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pixels = scale * (canvas.width / width); // device pixels per unit
  ctx.setTransform(pixels, 0, 0, pixels, canvas.width / 2, canvas.height / 2);
  ctx.globalCompositeOperation = mode.operation;
  circles.forEach((circle, i) => {
    ctx.fillStyle = mode.colors[i];
    ctx.beginPath();
    ctx.arc(circle.x, circle.y, RADIUS, 0, Math.PI * 2);
    ctx.fill();

    const style = handles[i].style;
    style.left = `${width / 2 + circle.x * scale}px`;
    style.top = `${height / 2 + circle.y * scale}px`;
    style.width = style.height = `${RADIUS * 2 * scale}px`;
  });
}

// Keeping the center on the canvas means a circle's edge can extend at most one
// radius outside it, and there is always some left to grab.
function moveCircle(circle, x, y) {
  const maxX = width / 2 / scale;
  const maxY = height / 2 / scale;
  circle.x = clamp(x, -maxX, maxX);
  circle.y = clamp(y, -maxY, maxY);
}

function resizeCanvas() {
  if (!canvas.clientWidth || !canvas.clientHeight) return;
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  scale = Math.min(width / FIT_WIDTH, height / FIT_HEIGHT);
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  circles.forEach((circle) => moveCircle(circle, circle.x, circle.y));
  draw();
}

// ---------- Overlap swatches ----------

const mixCanvas = document.createElement("canvas");
mixCanvas.width = mixCanvas.height = 1;
const mixCtx = mixCanvas.getContext("2d", { willReadFrequently: true });

// Blend colors on a single pixel, using the same operations as the main canvas.
function mixColors(colors) {
  mixCtx.globalCompositeOperation = "source-over";
  mixCtx.fillStyle = mode.background;
  mixCtx.fillRect(0, 0, 1, 1);
  mixCtx.globalCompositeOperation = mode.operation;
  for (const color of colors) {
    mixCtx.fillStyle = color;
    mixCtx.fillRect(0, 0, 1, 1);
  }
  const [r, g, b] = mixCtx.getImageData(0, 0, 1, 1).data;
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

const COLOR_NAMES = {
  "#000000": "Black",
  "#ffffff": "White",
  "#ff0000": "Red",
  "#00ff00": "Green",
  "#0000ff": "Blue",
  "#00ffff": "Cyan",
  "#ff00ff": "Magenta",
  "#ffff00": "Yellow",
};

const colorName = (hex) => COLOR_NAMES[hex] || hex;

function createSwatch(color, className) {
  const swatch = document.createElement("span");
  swatch.className = className;
  swatch.style.background = color;
  return swatch;
}

function renderMixes() {
  const [a, b, c] = mode.colors;
  const items = [[a, b], [a, c], [b, c], [a, b, c]].map((colors) => {
    const result = mixColors(colors);
    const item = document.createElement("li");
    for (const color of colors) {
      const swatch = createSwatch(color, "swatch");
      swatch.setAttribute("role", "img");
      swatch.setAttribute("aria-label", colorName(color));
      item.append(swatch);
    }
    const name = document.createElement("span");
    name.className = "mix-name";
    name.textContent = colorName(result);
    item.append("=", createSwatch(result, "swatch result"), name);
    return item;
  });
  mixList.replaceChildren(...items);
}

// ---------- Dragging ----------

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// Takes a pointer event or a touch.
function toCanvasSpace({ clientX, clientY }) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left - width / 2) / scale,
    y: (clientY - rect.top - height / 2) / scale,
  };
}

// Later circles are drawn on top, so search from the end.
function circleAt(point) {
  for (let i = circles.length - 1; i >= 0; i--) {
    const circle = circles[i];
    if (Math.hypot(point.x - circle.x, point.y - circle.y) <= RADIUS) return circle;
  }
  return null;
}

function updateCursor(point) {
  canvas.classList.toggle("dragging", drags.size > 0);
  canvas.classList.toggle("can-grab", drags.size === 0 && circleAt(point) !== null);
}

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  const point = toCanvasSpace(event);
  const circle = circleAt(point);
  if (!circle) return;

  canvas.setPointerCapture(event.pointerId);
  drags.set(event.pointerId, {
    circle,
    offsetX: circle.x - point.x,
    offsetY: circle.y - point.y,
  });
  updateCursor(point);
});

canvas.addEventListener("pointermove", (event) => {
  const point = toCanvasSpace(event);
  const drag = drags.get(event.pointerId);
  if (drag) {
    moveCircle(drag.circle, point.x + drag.offsetX, point.y + drag.offsetY);
    draw();
  }
  updateCursor(point);
});

// Fires after pointerup and pointercancel alike.
canvas.addEventListener("lostpointercapture", (event) => {
  drags.delete(event.pointerId);
  updateCursor(toCanvasSpace(event));
});

// A touch that starts on a circle drags it. Anywhere else it scrolls the page
// around the demo as usual, so phone visitors don't get stuck on the canvas.
canvas.addEventListener(
  "touchstart",
  (event) => {
    if ([...event.changedTouches].some((touch) => circleAt(toCanvasSpace(touch)))) {
      event.preventDefault();
    }
  },
  { passive: false }
);

// ---------- Keyboard ----------

const ARROWS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

handles.forEach((handle, i) => {
  handle.addEventListener("keydown", (event) => {
    const arrow = ARROWS[event.key];
    if (!arrow || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const step = event.shiftKey ? 40 : 10;
    const circle = circles[i];
    moveCircle(circle, circle.x + arrow[0] * step, circle.y + arrow[1] * step);
    draw();
  });
});

// ---------- Controls ----------

infoButton.addEventListener("click", () => {
  const open = document.body.classList.toggle("show-info");
  infoButton.setAttribute("aria-expanded", open);
});

function setMode(index) {
  mode = MODES[index];
  description.textContent = mode.description;
  handles.forEach((handle, i) => {
    handle.setAttribute("aria-label", `Circle ${i + 1}, ${colorName(mode.colors[i])}`);
  });
  renderMixes();
  draw();
}

MODES.forEach((option, i) => modeSelect.add(new Option(option.name, i)));

modeSelect.addEventListener("change", () => setMode(Number(modeSelect.value)));

document.getElementById("reset").addEventListener("click", () => {
  circles.forEach((circle, i) => Object.assign(circle, START_POSITIONS[i]));
  draw();
});

// Browsers may restore the previous selection on reload, so start from a known one.
modeSelect.value = "0";
setMode(0);
new ResizeObserver(resizeCanvas).observe(canvas);
