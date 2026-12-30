/* The small figures beside each project.
   All numbers here are random, made up for fun.

   index.html picks a figure by name:  <figure data-figure="network">
   Each function below sets up one figure and returns what its button does.
   Drawing area: about 14 to 306 across and 0 to 190 down. */
(() => {
  /* ---------- Things you might want to change ---------- */

  // Words between *stars* are shown in color. mood: 1 is good news (blue), -1 is bad news (red).
  const HEADLINES = [
    { text: say("headline-1", "Revenue *beats* on *strong* demand"), mood: 1 },
    { text: say("headline-2", "Margins *improve* as costs ease"), mood: 1 },
    { text: say("headline-3", "Guidance *raised* after *record* quarter"), mood: 1 },
    { text: say("headline-4", "New product drives *solid* growth"), mood: 1 },
    { text: say("headline-5", "Shares *fall* as outlook *weakens*"), mood: -1 },
    { text: say("headline-6", "Company *warns* of slower sales"), mood: -1 },
    { text: say("headline-7", "*Losses* widen despite cost cuts"), mood: -1 },
    { text: say("headline-8", "Orders *slump* for a second month"), mood: -1 },
  ];

  /* ---------- Helpers ---------- */

  const LEFT = 14;
  const RIGHT = 306;
  const FLOOR = 172; // where the axis line sits
  const noMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const random = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const range = (count, make) => Array.from({ length: count }, (_, i) => make(i));

  // A random number from a bell curve centered on 0
  function noise() {
    return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  }

  // Shapes. A point is [x, y]. className "accent" is the section's color. "red" and "blue" never change.
  const path = (points) => "M" + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
  const line = (points, width, className = "", opacity = 1) =>
    `<path class="line ${className}" pathLength="1" d="${path(points)}" stroke-width="${width}" opacity="${opacity}"/>`;
  const dot = ([x, y]) => `<circle class="shape fill accent" cx="${x}" cy="${y}" r="2.5"/>`;
  const label = (x, y, text, className) => `<text class="shape ${className}" x="${x}" y="${y}">${text}</text>`;
  const axis = `<path class="soft" d="M${LEFT} ${FLOOR}H${RIGHT}" stroke-width=".75"/>`;

  // Puts shapes into the figure. With animate, they draw themselves one after another.
  function draw(svg, shapes, animate = false) {
    svg.innerHTML = shapes.join("");
    svg.classList.remove("waiting", "drawing");
    if (animate && !noMotion) {
      [...svg.children].forEach((shape, i) => {
        shape.style.setProperty("--delay", ((i / svg.children.length) * 0.5).toFixed(2) + "s");
      });
      svg.getBoundingClientRect(); // restarts the animation
      svg.classList.add("drawing");
    }
  }

  // Where the pointer is, in the figure's own coordinates
  function pointerSpot(svg, event) {
    const spot = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [spot.x, spot.y];
  }

  // Runs when the mouse moves over the figure, or when it is tapped on a phone
  function onPointer(svg, action) {
    ["pointermove", "pointerdown"].forEach((type) => {
      svg.addEventListener(type, (event) => action(pointerSpot(svg, event)));
    });
  }

  /* ---------- Figures ---------- */

  const figures = {
    // Three headlines, and a price that follows their mood
    headlines(svg) {
      return () => {
        const chosen = [...HEADLINES].sort(() => Math.random() - 0.5).slice(0, 3);
        const mood = chosen.reduce((sum, headline) => sum + headline.mood, 0);

        const words = chosen.map((headline, i) =>
          label(LEFT, 26 + i * 21, headline.text.replace(/\*([^*]+)\*/g, `<tspan class="${headline.mood > 0 ? "blue" : "red"}">$1</tspan>`), "headline")
        );

        let wobble = 0;
        const price = range(71, (i) => {
          const y = clamp(134 - (mood * 10 * i) / 70 + wobble, 92, 168);
          wobble = wobble * 0.93 + noise() * 2.3;
          return [LEFT + i * 4.1, y];
        });

        draw(svg, [...words, axis, line(price, 1.2), dot(price.at(-1))], true);
      };
    },

    // A neural network with one path lit up
    network(svg) {
      const layers = [
        { nodes: 6, height: 112 },
        { nodes: 10, height: 156 },
        { nodes: 10, height: 156 },
        { nodes: 10, height: 156 },
        { nodes: 4, height: 84 },
      ].map(({ nodes, height }, i) =>
        range(nodes, (j) => [17 + i * 71.5, 95 - height / 2 + (j * height) / (nodes - 1)])
      );
      let lastNode = null;

      function drawRoute(route) {
        const connections = layers
          .slice(0, -1)
          .flatMap((layer, i) =>
            layer.flatMap((from) => layers[i + 1].map((to) => `<path class="hairline" d="${path([from, to])}"/>`))
          );
        const nodes = layers.flatMap((layer, i) =>
          layer.map((node) => {
            const className = node === route[i] ? "node accent" : "node";
            return `<circle class="${className}" cx="${node[0]}" cy="${node[1]}" r="3"/>`;
          })
        );
        draw(svg, [...connections, line(route, 1.4, "accent"), ...nodes]);
      }

      onPointer(svg, (spot) => {
        const nearest = layers.flat().reduce((a, b) => (distance(a, spot) <= distance(b, spot) ? a : b));
        if (distance(nearest, spot) > 14 || nearest === lastNode) return;
        lastNode = nearest;
        drawRoute(layers.map((layer) => (layer.includes(nearest) ? nearest : pick(layer))));
      });

      return () => {
        lastNode = null;
        drawRoute(layers.map(pick));
      };
    },

    // Stores that connect to their nearest warehouse
    warehouses(svg) {
      const warehouses = [[70, 62], [166, 134], [256, 58]];
      let stores = [];
      let held = -1; // number of the store being dragged

      const nearestWarehouse = (store) =>
        warehouses.reduce((a, b) => (distance(store, a) <= distance(store, b) ? a : b));

      function placeStores() {
        stores = [];
        for (let tries = 0; stores.length < 13 && tries < 900; tries++) {
          const spot = [random(16, 304), random(16, 174)];
          if ([...stores, ...warehouses].every((other) => distance(spot, other) > 27)) stores.push(spot);
        }
      }

      function moveStore(i) {
        const [x, y] = stores[i];
        svg.querySelectorAll(".route")[i].setAttribute("d", path([nearestWarehouse(stores[i]), stores[i]]));
        svg.querySelectorAll(".store")[i].querySelectorAll("circle").forEach((circle) => {
          circle.setAttribute("cx", x);
          circle.setAttribute("cy", y);
        });
      }

      svg.addEventListener("pointerdown", (event) => {
        const store = event.target.closest(".store");
        if (!store) return;
        held = Number(store.dataset.number);
        svg.setPointerCapture(event.pointerId);
        event.preventDefault();
      });
      svg.addEventListener("pointermove", (event) => {
        if (held < 0) return;
        const [x, y] = pointerSpot(svg, event);
        stores[held] = [clamp(x, 8, 312), clamp(y, 8, 182)];
        moveStore(held);
      });
      ["pointerup", "pointercancel"].forEach((type) => svg.addEventListener(type, () => (held = -1)));

      return () => {
        placeStores();
        draw(
          svg,
          [
            ...stores.map((store) => line([nearestWarehouse(store), store], 0.9, "route")),
            ...warehouses.map(([x, y]) => `<rect class="shape fill accent" x="${x - 4.5}" y="${y - 4.5}" width="9" height="9"/>`),
            // The larger invisible circle makes a store easier to grab
            ...stores.map(
              ([x, y], i) => `<g class="store" data-number="${i}">
                <circle class="grab-area" cx="${x}" cy="${y}" r="13"/>
                <circle class="node" cx="${x}" cy="${y}" r="3.4"/>
              </g>`
            ),
          ],
          true
        );
      };
    },

    // One sanctioned country next to others. The dashed line is where it would have gone.
    "before-after"(svg) {
      const xs = range(48, (i) => 18 + i * 6);
      let others = [];
      let without = []; // the sanctioned country, if nothing had happened
      let strength = 0;

      function drawLines(start) {
        const effect = (x) => strength * (1 - Math.exp(-Math.max(0, x - start) / 45));
        const sanctioned = without.map(([x, y]) => [x, y + effect(x)]);
        const after = (points) => points.filter(([x]) => x >= start);
        draw(svg, [
          axis,
          `<path class="shade accent" d="${path([...after(without), ...after(sanctioned).reverse()])}Z"/>`,
          `<path class="soft" d="M${start.toFixed(1)} 28V${FLOOR}" stroke-width=".9" stroke-dasharray="2 3"/>`,
          `<path class="accent" d="${path(after(without))}" stroke-width=".9" stroke-dasharray="3 3"/>`,
          line(others, 1.2),
          line(sanctioned, 1.4, "accent"),
          label(start, 20, say("sanctions-begin", "sanctions begin"), "soft align-middle"),
          label(18, Math.min(...others.slice(0, 16).map(([, y]) => y)) - 7, say("not-sanctioned", "other countries"), ""),
          label(18, Math.max(...without.slice(0, 18).map(([, y]) => y)) + 16, say("sanctioned", "sanctioned country"), "accent"),
        ]);
      }

      onPointer(svg, ([x]) => drawLines(clamp(x, 125, 240)));

      return () => {
        const slope = random(0.08, 0.16);
        let shared = 0; // ups and downs that every country has
        const trend = xs.map((x) => (shared = shared * 0.8 + noise() * 1.6) - slope * x);
        others = xs.map((x, i) => [x, 78 + trend[i] + noise() * 0.6]);
        without = xs.map((x, i) => [x, 108 + trend[i] + noise() * 0.6]);
        strength = random(38, 58);
        drawLines(random(130, 180));
      };
    },

    // A table of values with gaps to fill in
    "missing-data"(svg, hint) {
      const startingHint = hint.textContent;

      onPointer(svg, (spot) => {
        const gaps = [...svg.querySelectorAll(".gap")];
        const filled = gaps.filter((gap) => distance([Number(gap.dataset.x), Number(gap.dataset.y)], spot) < 9);
        if (!filled.length) return;
        filled.forEach((gap) => gap.setAttribute("class", "fill accent"));
        const left = gaps.length - filled.length;
        if (left === 0) hint.textContent = say("no-gaps", "No gaps left. Nice work!");
        else if (left === 1) hint.textContent = say("gap", "{count} gap left.", { count: left });
        else hint.textContent = say("gaps", "{count} gaps left.", { count: left });
      });

      return () => {
        const cells = range(13, (row) => {
          const rowShade = random(0.15, 0.6);
          return range(23, (column) => {
            const x = 16 + column * 12.7;
            const y = 14 + row * 12.7;
            const isGap = Math.random() < 0.08;
            const shade = clamp(rowShade + random(-0.12, 0.3), 0.08, 0.9);
            return `<rect class="${isGap ? "gap" : "fill"}" x="${x}" y="${y}" width="9.6" height="9.6"
              data-x="${x + 5}" data-y="${y + 5}" opacity="${isGap ? 1 : shade}"/>`;
          });
        }).flat();
        hint.textContent = startingHint;
        draw(svg, cells);
      };
    },

    // Daily stock prices. Blue days rise, red days fall.
    market(svg) {
      return () => {
        const trend = random(-1.6, 1.6);
        let open = random(80, 110);
        const days = range(44, (i) => {
          const close = clamp(open + trend + noise() * 7, 26, 150);
          const x = 18 + i * 6.6;
          const top = Math.min(open, close);
          const height = Math.max(1, Math.abs(close - open));
          const color = close > open ? "red" : "blue"; // larger y is lower on the page
          open = close;
          return `<path class="shape ${color}" d="M${x} ${top - random(1, 7)}V${top + height + random(1, 7)}" stroke-width=".8"/>
            <rect class="shape fill ${color}" x="${x - 1.7}" y="${top}" width="3.4" height="${height}"/>`;
        });
        draw(svg, [axis, ...days], true);
      };
    },

    // Past values, then a range of possible futures
    forecast(svg) {
      const steps = 43;
      let wobble = 0;
      const past = range(55, (i) => {
        const point = [LEFT + i * 3, 112 + wobble - i * 0.35];
        wobble = wobble * 0.88 + noise() * 3.2;
        return point;
      });
      const [nowX, nowY] = past.at(-1);

      let drift = 0;
      const wiggles = range(steps + 1, () => {
        const wiggle = drift;
        drift = drift * 0.85 + noise() * 2;
        return wiggle;
      });

      function band(size) {
        const edge = (side) =>
          range(steps + 1, (i) => [nowX + i * 3, nowY - i * 0.3 + side * size * Math.sqrt(i / steps)]);
        return `<path class="band" d="${path([...edge(-1), ...edge(1).reverse()])}Z"/>`;
      }

      function drawFuture(endY) {
        const end = clamp(endY, nowY - 72, Math.min(nowY + 48, 168));
        const future = wiggles.map((wiggle, i) => [
          nowX + i * 3,
          i === 0 ? nowY : nowY + (end - nowY) * (i / steps) ** 0.8 + wiggle * (1 - i / steps),
        ]);
        draw(svg, [
          axis,
          band(62),
          band(42),
          band(22),
          `<path class="soft" d="M${nowX} 14V${FLOOR}" stroke-width=".75" stroke-dasharray="2 3"/>`,
          line(past, 1.2),
          `<path class="accent" d="${path(future)}" stroke-width="1.4"/>`,
          dot(future.at(-1)),
          label(nowX - 7, 24, say("past", "past"), "soft align-end"),
          label(nowX + 7, 24, say("future", "forecast"), "soft"),
        ]);
      }

      onPointer(svg, ([, y]) => drawFuture(y));
      return () => drawFuture(random(nowY - 60, nowY + 44));
    },

    // Two bell curves that can be compared. The slider or a drag moves group B.
    groups(svg, hint) {
      const slider = svg.parentElement.querySelector(".slider");
      const spread = 34;
      const centerA = 116;
      const curve = (center) =>
        range(147, (i) => {
          const x = LEFT + i * 2;
          return [x, FLOOR - 118 * Math.exp(-(((x - center) / spread) ** 2) / 2)];
        });

      // How much of the two curves is shared: 100 when they match, near 0 when far apart
      function overlap(gap) {
        const z = Math.abs(gap) / spread / 2;
        let area = 0;
        for (let x = z; x < 6; x += 0.01) area += Math.exp((-x * x) / 2) * 0.01;
        return Math.round((200 * area) / Math.sqrt(2 * Math.PI));
      }

      function drawCurves() {
        const centerB = Number(slider.value);
        const gap = Math.abs(centerB - centerA);
        const lift = 15 * clamp((80 - gap) / 25, 0, 1); // keeps the two names apart
        draw(svg, [
          `<path class="shade" d="${path(curve(centerA))}Z"/>`,
          `<path class="shade accent" d="${path(curve(centerB))}Z"/>`,
          axis,
          line(curve(centerA), 1.2),
          line(curve(centerB), 1.2, "accent"),
          label(centerA, 44, say("group-a", "group A"), "align-middle"),
          label(centerB, 44 - lift, say("group-b", "group B"), "align-middle accent"),
        ]);
        const count = overlap(gap);
        hint.textContent = say("bias-hint", "Move the slider to compare two groups. They overlap by {count}%.", { count });
        slider.setAttribute("aria-valuetext", `${count}%`);
      }

      slider.setAttribute("aria-label", say("group-b", "group B"));
      slider.addEventListener("input", drawCurves);

      // The curve can be dragged too
      let grabbedAt = null; // distance from the pointer to the middle of the curve
      svg.addEventListener("pointerdown", (event) => {
        grabbedAt = Number(slider.value) - pointerSpot(svg, event)[0];
        svg.setPointerCapture(event.pointerId);
      });
      svg.addEventListener("pointermove", (event) => {
        if (grabbedAt === null) return;
        slider.value = pointerSpot(svg, event)[0] + grabbedAt;
        drawCurves();
      });
      ["pointerup", "pointercancel"].forEach((type) => svg.addEventListener(type, () => (grabbedAt = null)));

      return drawCurves;
    },

    // Small photos. The picked one is matched with three of similar light but other subjects.
    "photo-set"(svg) {
      const size = 52;
      const subjects = [
        `<path d="M0 42L16 20L27 35L36 25L52 42"/><circle cx="38" cy="13" r="4.5"/>`, // mountains
        `<path d="M0 30H52M6 37q4-3 8 0t8 0t8 0M22 45q4-3 8 0t8 0t8 0"/><path d="M17 30a9 9 0 0 1 18 0"/>`, // sea
        `<path d="M6 52V24H18V52M18 52V12H31V52M31 52V30H45V52M22 19H27M22 26H27M22 33H27M10 31H14M36 37H41"/>`, // city
        `<circle cx="26" cy="19" r="4"/><path d="M26 15c-5-10 5-10 0 0M30 19c10-5 10 5 0 0M26 23c5 10-5 10 0 0M22 19c-10 5-10-5 0 0M26 28V52M26 44q9-1 11-9"/>`, // flower
        `<path d="M13 23H35V33a9 9 0 0 1-9 9H22a9 9 0 0 1-9-9ZM35 26h3a4 4 0 0 1 0 9H35M8 46H40M20 17q-3-3 0-6M28 17q-3-3 0-6"/>`, // coffee
      ];
      let photos = [];

      function drawPhotos(picked) {
        const difference = (photo) => Math.abs(photo.light - picked.light);
        const bestOfEach = subjects
          .map((_, subject) => photos.filter((photo) => photo.subject === subject))
          .filter((group) => !group.includes(picked))
          .map((group) => group.reduce((a, b) => (difference(a) <= difference(b) ? a : b)));
        const chosen = [picked, ...bestOfEach.sort((a, b) => difference(a) - difference(b)).slice(0, 3)];

        draw(svg, photos.map((photo, i) => {
          const x = LEFT + (i % 5) * 60;
          const y = 9 + Math.floor(i / 5) * 60;
          const isChosen = chosen.includes(photo);
          return `<g class="photo-tile ${isChosen ? "chosen" : ""}" data-number="${i}" transform="translate(${x} ${y})">
            <rect class="paper" width="${size}" height="${size}"/>
            <rect class="fill" width="${size}" height="${size}" opacity="${photo.light}"/>
            ${subjects[photo.subject]}
            <rect class="frame" width="${size}" height="${size}"/>
          </g>`;
        }));
      }

      svg.addEventListener("click", (event) => {
        const tile = event.target.closest(".photo-tile");
        if (tile) drawPhotos(photos[tile.dataset.number]);
      });

      return () => {
        photos = range(15, (i) => ({ subject: i % 5, light: random(0.02, 0.38) })).sort(() => Math.random() - 0.5);
        drawPhotos(pick(photos));
      };
    },

    // One training example (left) that reaches most of a grid of situations (right)
    "one-example"(svg) {
      const start = [20, 95];
      const cells = range(200, (i) => [150 + (i % 20) * 8, 23 + Math.floor(i / 20) * 16]);
      return () => {
        const reached = [...cells].sort(() => Math.random() - 0.5).slice(0, 143);
        const curves = reached.slice(0, 40).map(([x, y]) => {
          const bend = start[0] + (x - start[0]) * 0.5;
          return `<path class="line" pathLength="1" d="M${start}C${bend} ${start[1]} ${bend} ${y} ${x - 3} ${y}" stroke-width=".5" opacity=".45"/>`;
        });
        const grid = cells.map(([x, y]) => {
          const className = reached.some((cell) => cell[0] === x && cell[1] === y) ? "shape node accent" : "node soft";
          return `<circle class="${className}" cx="${x}" cy="${y}" r="2.3" stroke-width=".8"/>`;
        });
        draw(svg, [...curves, ...grid, `<circle class="fill accent" cx="${start[0]}" cy="${start[1]}" r="4.5"/>`], true);
      };
    },

    // Many random scenarios, with the worst one in red
    scenarios(svg) {
      return () => {
        const runs = range(46, () => {
          let y = 62;
          return range(59, (i) => {
            if (i > 0) y = clamp(y + 0.45 + noise() * 3.6, 12, 170);
            return [LEFT + i * 5, y];
          });
        });
        const worst = runs.reduce((a, b) => (a.at(-1)[1] >= b.at(-1)[1] ? a : b));
        const others = runs.filter((run) => run !== worst).map((run) => line(run, 0.6, "", 0.32));
        draw(svg, [axis, ...others, line(worst, 1.4, "red")], true);
      };
    },
  };

  /* ---------- Start ---------- */

  // Each figure draws itself the first time it is seen
  const firstLook = new IntersectionObserver(
    (seen) =>
      seen
        .filter((entry) => entry.isIntersecting)
        .forEach(({ target }) => {
          target.classList.replace("waiting", "drawing");
          firstLook.unobserve(target);
        }),
    { threshold: 0.35 }
  );

  document.querySelectorAll("[data-figure]").forEach((figure) => {
    const setUp = figures[figure.dataset.figure];
    if (!setUp) return console.warn("No figure named", figure.dataset.figure);

    const svg = figure.querySelector("svg");
    const refresh = setUp(svg, figure.querySelector(".hint"));
    refresh();
    figure.querySelector("button")?.addEventListener("click", refresh);

    if (!noMotion) {
      svg.classList.remove("drawing");
      svg.classList.add("waiting");
      firstLook.observe(svg);
    }
  });
})();
