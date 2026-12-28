/* The sketch pad in the Misc section. Visitors can draw with five art materials.

   A drawing is a list of strokes, kept so it can be redrawn when the window or colors change.
   A stroke is { medium, paint, points }, and a point is [x, y, width]. Only ink uses the width. */
(() => {
  const figure = document.getElementById("art");
  const canvas = figure.querySelector("canvas");
  const pen = canvas.getContext("2d");
  const paintButtons = [...figure.querySelectorAll("[data-paint]")];
  const undoButton = figure.querySelector(".undo");
  const mediumButtons = [...figure.querySelectorAll("[data-medium]")];
  const noMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let strokes = [];
  let history = []; // earlier versions of strokes, for Undo
  let medium = "ink";
  let paint = "text"; // the name of a color in css/style.css
  let colors = {};
  let painting = 0; // the bamboo's animation, or 0

  /* ---------- Colors ---------- */

  const toNumbers = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, share) => a.map((value, i) => Math.round(value + (b[i] - value) * share));
  const css = (color, opacity = 1) => `rgb(${color.join(" ")} / ${opacity})`;

  function readColors() {
    const style = getComputedStyle(document.documentElement);
    const read = (name) => toNumbers(style.getPropertyValue(name).trim());
    colors = { paper: read("--background"), text: read("--text") };
    ["red", "rust", "plum", "blue"].forEach((name) => (colors[name] = read(`--${name}`)));
  }

  /* ---------- Materials ---------- */

  // Always the same number for the same spot, like the grain of real paper
  function grain(x, y) {
    const value = Math.sin(Math.floor(x) * 12.9898 + Math.floor(y) * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function dab(x, y, radius, color) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(x, y, radius, 0, 2 * Math.PI);
    pen.fill();
  }

  // Each one makes a small mark. Marks are placed close together along a stroke.
  // color is the paint, and angle is the direction the stroke is moving in.
  const MATERIALS = {
    pencil: {
      spacing: 0.6,
      mark(x, y, color) {
        dab(x + grain(x * 9, y * 9) * 0.7, y + grain(y * 7, x * 7) * 0.7, 0.6, css(color, 0.2 + 0.45 * grain(x * 3, y * 3)));
      },
    },
    charcoal: {
      spacing: 1.6,
      mark(x, y, color) {
        const radius = 7;
        for (let dx = -radius; dx <= radius; dx++) {
          for (let dy = -radius; dy <= radius; dy++) {
            const fromCenter = Math.hypot(dx, dy) / radius;
            if (fromCenter > 1 || grain(x + dx, y + dy) < 0.35 + 0.5 * fromCenter) continue;
            pen.fillStyle = css(color, 0.16);
            pen.fillRect(Math.floor(x + dx), Math.floor(y + dy), 1, 1);
          }
        }
      },
    },
    oil: {
      spacing: 0.8,
      mark(x, y, color, width, angle) {
        // A row of bristles, each carrying slightly different paint
        for (let i = -9; i <= 9; i++) {
          const tone = grain(i + 40, 7);
          const shade = tone < 0.5 ? mix(color, colors.text, 0.5 - tone) : mix(color, colors.paper, (tone - 0.5) * 0.8);
          dab(x - Math.sin(angle) * i * 0.85, y + Math.cos(angle) * i * 0.85, 0.75, css(shade, 0.7));
        }
      },
    },
    acrylic: {
      spacing: 0.8,
      mark(x, y, color) {
        dab(x, y, 6.5, css(mix(color, colors.paper, 0.35)));
      },
    },
    ink: {
      spacing: 0.5,
      mark(x, y, color, width, angle, water) {
        dab(x, y, width / 2, css(mix(color, colors.paper, water)));
      },
    },
  };

  /* ---------- Strokes ---------- */

  const middle = (a, b) => a.map((value, i) => (value + b[i]) / 2);

  // Marks along the curve from one point to another, bending toward "bend"
  function drawCurve(stroke, from, bend, to) {
    const { spacing, mark } = MATERIALS[stroke.medium];
    const length = Math.hypot(bend[0] - from[0], bend[1] - from[1]) + Math.hypot(to[0] - bend[0], to[1] - bend[1]);
    const steps = Math.max(1, Math.ceil(length / spacing));
    let [lastX, lastY] = from;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const [x, y, width] = from.map((value, k) => (1 - t) ** 2 * value + 2 * t * (1 - t) * bend[k] + t ** 2 * to[k]);
      mark(x, y, colors[stroke.paint], width, Math.atan2(y - lastY, x - lastX), stroke.water || 0);
      [lastX, lastY] = [x, y];
    }
  }

  // Draws the newest piece of a stroke
  function drawNewest(stroke) {
    const [a, b, c] = stroke.points.slice(-3);
    if (!b) return; // nothing to draw until it moves
    if (!c) drawCurve(stroke, a, a, middle(a, b));
    else drawCurve(stroke, middle(a, b), b, middle(b, c));
  }

  function finish(stroke) {
    const [a, b] = stroke.points.slice(-2);
    if (b) drawCurve(stroke, middle(a, b), b, b);
    else drawCurve(stroke, a, a, a); // a single tap
  }

  function addPoint(stroke, point) {
    stroke.points.push(point);
    drawNewest(stroke);
  }

  function redraw() {
    const { width, height } = canvas.getBoundingClientRect();
    const sharpness = devicePixelRatio || 1;
    canvas.width = Math.round(width * sharpness);
    canvas.height = Math.round(height * sharpness);
    pen.scale(sharpness, sharpness);
    readColors();
    strokes.forEach((stroke) => {
      const copy = { ...stroke, points: [] };
      stroke.points.forEach((point) => addPoint(copy, point));
      finish(copy);
    });
  }

  /* ---------- Bamboo ---------- */

  // A stroke through some spots. widthAt gives its width from the start (0) to the end (1).
  function inkStroke(spots, widthAt, water = 0) {
    const points = spots.map(([x, y], i) => [x, y, widthAt(i / (spots.length - 1))]);
    return { medium: "ink", paint: "text", water, points };
  }

  function makeBamboo() {
    const { width, height } = canvas.getBoundingClientRect();
    const left = width - Math.min(190, width * 0.52);

    // Sections of a stem, from the bottom up. Each is a little wider at its ends.
    function stem(x, lean, thickness, sections, water) {
      return Array.from({ length: sections }, (_, i) => {
        const long = height / (sections - 0.35);
        const bottom = height + 8 - i * long;
        const spots = Array.from({ length: 9 }, (_, k) => {
          const y = bottom - (k / 8) * (long - 4);
          return [x + (height - y) * lean + ((height - y) / height) ** 2 * 10, y];
        });
        return inkStroke(spots, (t) => thickness * (0.82 + 0.3 * Math.abs(2 * t - 1) ** 5), water);
      });
    }

    // A leaf starts thin, swells, and ends in a point
    function leaf(x, y, degrees, length, thickness, water = 0) {
      const angle = (degrees * Math.PI) / 180;
      const spots = Array.from({ length: 13 }, (_, k) => {
        const along = (k / 12) * length;
        return [x + Math.cos(angle) * along, y + Math.sin(angle) * along + (k / 12) ** 2 * length * 0.12];
      });
      return inkStroke(spots, (t) => 0.7 + thickness * Math.sin(Math.PI * t ** 0.65) ** 1.2, water);
    }

    const twig = (from, to) => inkStroke([from, middle(from, to), to], (t) => 1.7 - t * 0.7);
    const h = height / 200;
    return [
      ...stem(left + 104, 0.1, 6, 4, 0.72),
      leaf(left + 124, 62 * h, 28, 50, 7, 0.72),
      leaf(left + 124, 62 * h, 62, 44, 7, 0.72),
      leaf(left + 120, 104 * h, 12, 46, 6, 0.72),
      ...stem(left + 52, -0.06, 10, 4, 0.12),
      twig([left + 49, 146 * h], [left + 84, 118 * h]),
      twig([left + 44, 91 * h], [left + 12, 66 * h]),
      twig([left + 44, 37 * h], [left + 82, 24 * h]),
      leaf(left + 84, 118 * h, 8, 52, 8),
      leaf(left + 84, 118 * h, 38, 56, 9),
      leaf(left + 82, 119 * h, 74, 42, 8, 0.2),
      leaf(left + 12, 66 * h, 172, 44, 8),
      leaf(left + 12, 66 * h, 140, 56, 9),
      leaf(left + 14, 67 * h, 104, 46, 8, 0.2),
      leaf(left + 82, 24 * h, 2, 46, 7),
      leaf(left + 82, 24 * h, 34, 54, 9),
      leaf(left + 80, 25 * h, 66, 38, 7, 0.2),
    ];
  }

  // Call this before changing the drawing, so Undo can go back
  function remember() {
    history.push([...strokes]);
    undoButton.disabled = false;
  }

  function undo() {
    if (!history.length) return;
    stopPainting();
    strokes = history.pop();
    undoButton.disabled = !history.length;
    redraw();
  }

  function stopPainting() {
    cancelAnimationFrame(painting);
    painting = 0;
  }

  function paintBamboo() {
    stopPainting();
    remember();
    strokes = [];
    redraw();
    const bamboo = makeBamboo();
    if (noMotion) {
      strokes = bamboo;
      return redraw();
    }
    let current = null;
    const step = () => {
      for (let i = 0; i < 2; i++) {
        if (!current) {
          if (!bamboo.length) return (painting = 0);
          current = { ...bamboo[0], points: [] };
          strokes.push(current);
        }
        addPoint(current, bamboo[0].points[current.points.length]);
        if (current.points.length === bamboo[0].points.length) {
          finish(current);
          bamboo.shift();
          current = null;
        }
      }
      painting = requestAnimationFrame(step);
    };
    painting = requestAnimationFrame(step);
  }

  /* ---------- Drawing by hand ---------- */

  let stroke = null;
  let brush = 7; // ink gets thicker when the hand slows down
  let lastTime = 0;

  function spotOf(event) {
    const box = canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || stroke) return;
    stopPainting();
    remember();
    canvas.setPointerCapture(event.pointerId);
    brush = 7;
    lastTime = event.timeStamp;
    stroke = { medium, paint, points: [], pointer: event.pointerId };
    strokes.push(stroke);
    addPoint(stroke, [...spotOf(event), brush]);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!stroke || event.pointerId !== stroke.pointer) return;
    const [x, y] = spotOf(event);
    const [lastX, lastY] = stroke.points.at(-1);
    const moved = Math.hypot(x - lastX, y - lastY);
    if (moved < 2) return;
    const speed = moved / Math.max(1, event.timeStamp - lastTime); // pixels per millisecond
    lastTime = event.timeStamp;
    brush += (Math.max(2, 13 - speed * 9) - brush) * 0.25;
    addPoint(stroke, [x, y, brush]);
  });

  ["pointerup", "pointercancel"].forEach((type) => {
    canvas.addEventListener(type, (event) => {
      if (!stroke || event.pointerId !== stroke.pointer) return;
      finish(stroke);
      stroke = null;
    });
  });

  /* ---------- Buttons ---------- */

  function pickMedium(name) {
    medium = name;
    mediumButtons.forEach((button) => button.setAttribute("aria-pressed", button.dataset.medium === name));
  }
  mediumButtons.forEach((button) => button.addEventListener("click", () => pickMedium(button.dataset.medium)));

  function pickPaint(name) {
    paint = name;
    paintButtons.forEach((button) => button.setAttribute("aria-pressed", button.dataset.paint === name));
  }
  const paintNames = { text: "Black", red: "Red", rust: "Rust", plum: "Plum", blue: "Blue" };
  paintButtons.forEach((button) => {
    const name = button.dataset.paint;
    button.style.setProperty("--paint", `var(--${name})`);
    button.title = say(`paint-${name}`, paintNames[name]);
    button.setAttribute("aria-label", button.title);
    button.addEventListener("click", () => pickPaint(name));
  });

  undoButton.addEventListener("click", undo);
  figure.querySelector(".clear").addEventListener("click", () => {
    if (!strokes.length) return;
    stopPainting();
    remember();
    strokes = [];
    redraw();
  });
  figure.querySelector(".bamboo").addEventListener("click", paintBamboo);

  /* ---------- Start ---------- */

  pickMedium(medium);
  pickPaint(paint);
  undoButton.disabled = true;
  strokes = makeBamboo();
  redraw();

  // Redraw in the new colors when dark mode is switched
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  let lastWidth = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastWidth) return; // phones resize when the address bar hides
    lastWidth = innerWidth;
    redraw();
  });
})();
