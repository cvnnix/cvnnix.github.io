/* The Misc section: bookshelf, piano, violin and squat. */
(() => {
  /* ---------- Things you might want to change ---------- */

  // The first book starts pulled off the shelf. The shelf shows as many books as fit
  // on the screen, so put favorites first. Sizes are in the drawing's units.
  const BOOKS = [
    { title: say("book-monte-cristo", "The Count of Monte Cristo"), about: say("book-monte-cristo-about", "1844. A sailor is wrongly jailed, escapes, and plans his revenge."), width: 70, height: 212 },
    { title: say("book-musketeers", "The Three Musketeers"), about: say("book-musketeers-about", "1844. Young d’Artagnan rides to Paris and befriends three swordsmen."), width: 53, height: 192 },
    { title: say("book-twenty-years", "Twenty Years After"), about: say("book-twenty-years-about", "1845. The musketeers reunite, older and on opposite sides."), width: 46, height: 176 },
    { title: say("book-bragelonne", "The Vicomte de Bragelonne"), about: say("book-bragelonne-about", "1847. The last musketeer story, with the man in the iron mask."), width: 60, height: 220 },
    { title: say("book-margot", "La Reine Margot"), about: say("book-margot-about", "1845. A royal wedding turns deadly in 16th-century France."), width: 43, height: 170 },
    { title: say("book-tulip", "The Black Tulip"), about: say("book-tulip-about", "1850. A prisoner tries to grow a perfect black flower."), width: 38, height: 158 },
    { title: say("book-corsican", "The Corsican Brothers"), about: say("book-corsican-about", "1844. Twin brothers feel each other’s pain, even far apart."), width: 41, height: 188 },
    { title: say("book-necklace", "The Queen’s Necklace"), about: say("book-necklace-about", "1849. A scandal over a diamond necklace hurts Marie Antoinette."), width: 55, height: 196 },
    { title: say("book-maison-rouge", "The Knight of Maison-Rouge"), about: say("book-maison-rouge-about", "1845. A plot to rescue Marie Antoinette from prison."), width: 50, height: 224 },
    { title: say("book-chicot", "Chicot the Jester"), about: say("book-chicot-about", "1846. A quick-witted jester looks out for King Henri III."), width: 46, height: 174 },
  ];

  // Book colors, in order. They repeat along the shelf.
  const COVERS = ["red", "blue", "rust", "plum"];

  // Tunes are lists of [note, beats]. Notes count up from middle C, which is 0.
  const PIANO_TUNE = {
    name: "Beethoven, Ode to Joy",
    beat: 380, // milliseconds
    notes: [[4, 1], [4, 1], [5, 1], [7, 1], [7, 1], [5, 1], [4, 1], [2, 1], [0, 1], [0, 1], [2, 1], [4, 1], [4, 1.5], [2, 0.5], [2, 2]],
  };
  const VIOLIN_TUNE = {
    name: "Vivaldi, Spring",
    beat: 600,
    notes: [
      [16, 0.5], [20, 0.5], [20, 0.5], [20, 0.5], [18, 0.25], [16, 0.25], [23, 1.5], [23, 0.25], [21, 0.25],
      [20, 0.5], [20, 0.5], [20, 0.5], [18, 0.25], [16, 0.25], [23, 1.5],
    ],
  };

  const REPS_PER_SET = 5;

  /* ---------- Helpers ---------- */

  function getFigure(id) {
    const figure = document.getElementById(id);
    return {
      svg: figure.querySelector("svg"),
      hint: figure.querySelector(".hint"),
      button: figure.querySelector("button"),
    };
  }

  // How big the bookshelf and squat are drawn. 1 is full size.
  const SCALE = 0.75;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  // Keeps drawings the same size on every screen, and returns how much width there is to fill
  function fitToScreen(svg, height) {
    const width = Math.round(svg.getBoundingClientRect().width / SCALE);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    return width;
  }

  const floor = (width, y) => `<path class="soft" d="M0 ${y}H${width}" stroke-width=".75"/>`;

  /* ---------- Bookshelf ---------- */

  const shelf = getFigure("books");
  shelf.title = document.querySelector(".book-title");
  const shelfHeight = 248;
  let pulledOut = BOOKS[0];

  function drawShelf() {
    const width = fitToScreen(shelf.svg, shelfHeight);
    const smallestGap = 7;

    // Take books until the shelf is full, then center them
    const books = [];
    let used = 0;
    for (const book of BOOKS) {
      if (used + book.width > width - 16) break;
      books.push(book);
      used += book.width + smallestGap;
    }

    // Spread them out a little to fill the shelf
    const spare = width - 16 - used;
    const gap = smallestGap + clamp(spare / books.length, 0, 14);

    let x = 8;
    const drawings = books.map((book, i) => {
      const top = shelfHeight - 1.5 - book.height;
      const bands = [top + 10, top + 14, top + book.height - 12].map((y) => `M${x} ${y}h${book.width}`).join("");
      const drawing = `<g class="book ${COVERS[i % COVERS.length]} ${book === pulledOut ? "out" : ""}" role="button" tabindex="0" aria-label="${book.title}">
        <g>
          <rect class="cover" x="${x}" y="${top}" width="${book.width}" height="${book.height}"/>
          <path d="${bands}" stroke-width=".7"/>
          ${drawTitle(book, x + book.width / 2, top)}
        </g>
      </g>`;
      x += book.width + gap;
      return drawing;
    });
    shelf.svg.innerHTML = floor(width, shelfHeight - 1) + drawings.join("");

    shelf.svg.querySelectorAll(".book").forEach((element, i) => {
      element.addEventListener("click", () => pullOut(books[i]));
      element.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        pullOut(books[i]);
      });
    });
  }

  // Chinese titles read from top to bottom. The others are turned on their side.
  function drawTitle(book, middle, top) {
    if (LANGUAGE === "zh") return `<text class="upright" x="${middle}" y="${top + 28}">${book.title}</text>`;
    return `<text transform="translate(${middle + 4.5} ${top + book.height - 19}) rotate(-90)">${book.title}</text>`;
  }

  function pullOut(book) {
    pulledOut = book;
    shelf.svg.querySelectorAll(".book").forEach((element) => {
      element.classList.toggle("out", element.getAttribute("aria-label") === book.title);
    });
    shelf.title.textContent = book.title;
    shelf.hint.textContent = book.about;
  }

  shelf.button.addEventListener("click", () => {
    const onShelf = [...shelf.svg.querySelectorAll(".book:not(.out)")].map((element) => element.getAttribute("aria-label"));
    const title = onShelf[Math.floor(Math.random() * onShelf.length)];
    pullOut(BOOKS.find((book) => book.title === title));
  });

  /* ---------- Sound ---------- */

  let audio = null; // browsers only allow sound after a click
  let speaker = null; // every sound goes through this, so it can be muted
  let muted = false;

  function getAudio() {
    if (!audio) {
      audio = new AudioContext();
      speaker = audio.createGain();
      speaker.gain.value = muted ? 0 : 1;
      speaker.connect(audio.destination);
    }
    if (audio.state === "suspended") audio.resume();
    return audio;
  }

  const soundButton = document.querySelector(".sound");

  function setMuted(value) {
    muted = value;
    if (speaker) speaker.gain.value = muted ? 0 : 1;
    soundButton.classList.toggle("muted", muted);
    soundButton.setAttribute("aria-pressed", muted);
    soundButton.title = muted ? say("unmute", "Turn sound on") : say("mute", "Mute sound");
    soundButton.querySelector("span").textContent = muted ? say("sound-off", "Sound off") : say("sound-on", "Sound on");
  }

  // Remembers the choice for the next visit
  soundButton.addEventListener("click", () => {
    setMuted(!muted);
    try {
      localStorage.setItem("muted", muted);
    } catch (error) {}
  });

  try {
    setMuted(localStorage.getItem("muted") === "true");
  } catch (error) {
    setMuted(false);
  }

  const frequency = (note) => 261.63 * 2 ** (note / 12);

  // Makes a "Play a tune" button that turns into "Stop" while playing
  function makePlayer(button, tune, playNote) {
    const startLabel = button.textContent;
    let timers = [];

    function stop() {
      timers.forEach(clearTimeout);
      timers = [];
      button.textContent = startLabel;
    }

    function play() {
      let time = 0;
      tune.notes.forEach(([note, beats]) => {
        timers.push(setTimeout(() => playNote(note, (beats * tune.beat) / 1000), time));
        time += beats * tune.beat;
      });
      timers.push(setTimeout(stop, time));
      button.textContent = say("stop", "Stop");
    }

    return { play, stop, isPlaying: () => timers.length > 0 };
  }

  /* ---------- Piano ---------- */

  const piano = getFigure("piano");

  function drawPiano() {
    const whiteNotes = [0, 2, 4, 5, 7, 9, 11];
    const blackNotes = [[1, 1], [3, 2], [6, 4], [8, 5], [10, 6]]; // [note, white keys to its left]
    const keyWidth = 21;
    const octaves = [0, 1];
    const key = (note, x, width, height, className) =>
      `<rect class="${className}" data-note="${note}" x="${x}" y="6" width="${width}" height="${height}"/>`;

    const white = octaves.flatMap((octave) =>
      whiteNotes.map((note, i) => key(note + 12 * octave, 13 + (i + 7 * octave) * keyWidth, keyWidth, 92, "key"))
    );
    const black = octaves.flatMap((octave) =>
      blackNotes.map(([note, i]) => key(note + 12 * octave, 7 + (i + 7 * octave) * keyWidth, 12, 56, "key black"))
    );
    piano.svg.innerHTML = [...white, ...black].join("");
  }

  drawPiano();
  const keys = [...piano.svg.querySelectorAll(".key")];

  function playPiano(note) {
    const key = keys.find((other) => Number(other.dataset.note) === note);
    if (!key) return;
    key.classList.add("down");
    setTimeout(() => key.classList.remove("down"), 180);

    const context = getAudio();
    const now = context.currentTime;
    const volume = context.createGain();
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.22, now + 0.008);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
    volume.connect(speaker);

    // The note itself, plus two quieter overtones
    [[1, 1], [2, 0.3], [3, 0.12]].forEach(([multiple, loudness]) => {
      const tone = context.createOscillator();
      const level = context.createGain();
      tone.type = "triangle";
      tone.frequency.value = frequency(note) * multiple;
      level.gain.value = loudness;
      tone.connect(level).connect(volume);
      tone.start(now);
      tone.stop(now + 1.4);
    });
  }

  /* ---------- Violin ---------- */

  const violin = getFigure("violin");
  const STRINGS = [
    { note: -5, offset: 4.2, width: 1, touchTop: 110 }, // G
    { note: 2, offset: 1.4, width: 0.9, touchTop: 95 }, // D
    { note: 9, offset: -1.4, width: 0.75, touchTop: 80 }, // A
    { note: 16, offset: -4.2, width: 0.6, touchTop: 65 }, // E
  ];

  function drawViolin() {
    const body = `
      <path d="M176 95C176 70 188 56 203 57C214 58 220 64 223 72C228 68 231 70 235 73C242 77 252 77 257 72C258 69 260 68 262 62C268 50 282 47 292 52C304 58 307 76 307 95"/>
      <path d="M176 95C176 120 188 134 203 133C214 132 220 126 223 118C228 122 231 120 235 117C242 113 252 113 257 118C258 121 260 122 262 128C268 140 282 143 292 138C304 132 307 114 307 95"/>`;
    const neck = `
      <path class="paper" d="M52 91.5L226 88.5V101.5L52 98.5Z"/>
      <path d="M52 91.5C42 90 40 98 33 99C24 100 20 92 26 88C31 85 36 90 32 94M52 98.5C44 102 38 104 32 104C18 104 12 92 21 84"/>
      <path d="M36 91V84M42 90V83M39 101V108M46 100V107" stroke-width="1.6"/>`;
    const bridgeAndTailpiece = `
      <path d="M246 85V105" stroke-width="1.8"/>
      <path class="paper" d="M272 90L304 92V98L272 100Z"/>`;
    const soundHoles = `
      <path d="M236 83.5C234 80 239 79 241 82C244 86 250 85 252 82C254 79 258 81 256 84.5M236 106.5C234 110 239 111 241 108C244 104 250 105 252 108C254 111 258 109 256 105.5" stroke-width=".9"/>`;
    const strings = STRINGS.map(
      ({ offset, width, touchTop }) => `<g class="string">
        <rect class="grab-area" x="40" y="${touchTop}" width="266" height="15"/>
        <path d="M52 ${95 + offset * 0.7}L246 ${95 + offset * 1.3}L274 ${95 + offset}" stroke-width="${width}"/>
      </g>`
    );
    violin.svg.innerHTML = body + neck + bridgeAndTailpiece + soundHoles + strings.join("");
  }

  drawViolin();
  const strings = [...violin.svg.querySelectorAll(".string")];

  function playViolin(note, seconds) {
    // Use the highest string that can reach the note
    const number = Math.max(0, STRINGS.findLastIndex((string) => string.note <= note));
    const string = strings[number];
    string.classList.remove("ringing");
    string.getBoundingClientRect(); // restarts the animation
    string.classList.add("ringing");
    setTimeout(() => string.classList.remove("ringing"), seconds * 1000);

    const context = getAudio();
    const now = context.currentTime;
    const end = now + seconds;
    const pitch = frequency(note);

    const tone = context.createOscillator();
    tone.type = "sawtooth";
    tone.frequency.value = pitch;

    const vibrato = context.createOscillator();
    const vibratoDepth = context.createGain();
    vibrato.frequency.value = 5.6;
    vibratoDepth.gain.setValueAtTime(0, now);
    vibratoDepth.gain.linearRampToValueAtTime(pitch * 0.006, now + 0.25);
    vibrato.connect(vibratoDepth).connect(tone.frequency);

    const soften = context.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = Math.min(pitch * 4, 3600);

    const volume = context.createGain();
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.09, now + 0.05);
    volume.gain.setValueAtTime(0.09, Math.max(now + 0.06, end - 0.08));
    volume.gain.linearRampToValueAtTime(0, end + 0.08);

    tone.connect(soften).connect(volume).connect(speaker);
    [tone, vibrato].forEach((sound) => {
      sound.start(now);
      sound.stop(end + 0.1);
    });
  }

  /* ---------- Playing the instruments ---------- */

  const pianoPlayer = makePlayer(piano.button, PIANO_TUNE, playPiano);
  const violinPlayer = makePlayer(violin.button, VIOLIN_TUNE, (note, seconds) => playViolin(note, seconds * 0.93));

  function stopTunes() {
    pianoPlayer.stop();
    violinPlayer.stop();
  }

  [[piano, pianoPlayer], [violin, violinPlayer]].forEach(([figure, player]) => {
    figure.button.addEventListener("click", () => {
      const wasPlaying = player.isPlaying();
      stopTunes();
      if (!wasPlaying) player.play();
    });
  });

  keys.forEach((key) => {
    key.addEventListener("pointerdown", () => {
      stopTunes();
      playPiano(Number(key.dataset.note));
    });
  });

  // The computer keyboard plays the piano too, from A (C) to K (the next C)
  addEventListener("keydown", (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    const note = "awsedftgyhujk".indexOf(event.key.toLowerCase());
    const { top, bottom } = piano.svg.getBoundingClientRect();
    const pianoIsVisible = top < innerHeight && bottom > 0;
    if (note < 0 || !pianoIsVisible) return;
    stopTunes();
    playPiano(note);
  });

  strings.forEach((string, i) => {
    const { note } = STRINGS[i];
    string.addEventListener("pointerdown", () => {
      stopTunes();
      playViolin(note, 0.7);
    });
    string.addEventListener("pointerenter", (event) => {
      if (violinPlayer.isPlaying()) return;
      const needsClick = !muted && !(audio && audio.state === "running");
      if (needsClick) violin.hint.textContent = say("violin-click", "Violin: click a string to turn on sound.");
      else if (event.pointerType === "mouse") playViolin(note, 0.7);
    });
  });

  /* ---------- Squat ---------- */
  /* A person lowering and standing back up, drawn as a row of still moments.
     "Do a rep" moves a darker figure through them. */

  const squat = getFigure("squat");
  const squatHeight = 200;
  const ground = squatHeight - 1;
  const noMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let squatWidth = 0;
  let reps = 0;
  let moving = false;

  // How low the squat is: 0 at the start and end, 1 at the bottom
  const depthAt = (progress) => Math.sin(Math.PI * progress) ** 1.5;
  const placeAt = (progress) => 42 + progress * (squatWidth - 84);

  // Where each joint is, for a person standing at x
  function getPose(x, depth) {
    const shin = 42;
    const thigh = 42;
    const back = 50;
    const ankle = [x, ground - 5];
    const hip = [x - 3 - 29 * depth, ankle[1] - 82 + 45 * depth];

    // The knee is where the shin and thigh meet, in front of the body
    const dx = hip[0] - ankle[0];
    const dy = hip[1] - ankle[1];
    const reach = Math.hypot(dx, dy);
    const along = (shin ** 2 - thigh ** 2 + reach ** 2) / (2 * reach);
    const forward = Math.sqrt(Math.max(0, shin ** 2 - along ** 2));
    const knee = [
      ankle[0] + (dx * along - dy * forward) / reach,
      ankle[1] + (dy * along + dx * forward) / reach,
    ];

    // The shoulders stay above the feet, which keeps the bar balanced
    const shoulder = [x + 3, 0];
    shoulder[1] = hip[1] - Math.sqrt(back ** 2 - (shoulder[0] - hip[0]) ** 2);
    const lean = [(shoulder[0] - hip[0]) / back, (shoulder[1] - hip[1]) / back];
    const head = [shoulder[0] + lean[0] * 15 + 3, shoulder[1] + lean[1] * 15 - 4];
    const bar = [shoulder[0] - 6, shoulder[1] + 2];
    const elbow = [shoulder[0] + 3 - 8 * depth, shoulder[1] + 23];
    return { ankle, knee, hip, shoulder, head, bar, elbow };
  }

  function drawPerson(x, depth, className) {
    const { ankle, knee, hip, shoulder, head, bar, elbow } = getPose(x, depth);
    return `<g class="${className}">
      <path d="M${ankle[0] - 7} ${ground - 1}H${ankle[0] + 14}M${ankle}L${knee}L${hip}L${shoulder}L${head}"/>
      <path d="M${shoulder}L${elbow}L${bar}"/>
      <circle cx="${head[0]}" cy="${head[1]}" r="8.5" class="paper"/>
      <circle cx="${bar[0]}" cy="${bar[1]}" r="12" class="plate"/>
      <circle cx="${bar[0]}" cy="${bar[1]}" r="2.5" class="fill red"/>
    </g>`;
  }

  function drawSquat() {
    squatWidth = fitToScreen(squat.svg, squatHeight);
    const count = Math.max(3, 2 * Math.floor((squatWidth / 135 - 1) / 2) + 1); // odd, so one is at the bottom
    const moments = Array.from({ length: count }, (_, i) => i / (count - 1));
    const barPath = Array.from({ length: 81 }, (_, i) => getPose(placeAt(i / 80), depthAt(i / 80)).bar);

    squat.svg.innerHTML =
      floor(squatWidth, ground) +
      moments.map((progress) => drawPerson(placeAt(progress), depthAt(progress), "ghost")).join("") +
      `<path class="red" d="M${barPath.join("L")}" stroke-dasharray="1 4"/>
      <g class="lifter">${drawPerson(placeAt(0), 0, "person")}</g>`;
  }

  function moveLifter(progress) {
    squat.svg.querySelector(".lifter").innerHTML = drawPerson(placeAt(progress), depthAt(progress), "person");
  }

  function countRep() {
    reps++;
    const inSet = reps % REPS_PER_SET;
    if (inSet === 0) squat.hint.textContent = say("set-done", "{count} reps. That’s a set! Take a rest.", { count: REPS_PER_SET });
    else if (inSet === 1) squat.hint.textContent = say("rep", "{count} rep. Keep going!", { count: inSet });
    else squat.hint.textContent = say("reps", "{count} reps. Keep going!", { count: inSet });
  }

  function doRep() {
    if (moving) return;
    if (noMotion) return countRep();
    moving = true;
    const length = 2200; // milliseconds
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, Math.max(0, (now - start) / length));
      moveLifter(progress);
      if (progress < 1) return requestAnimationFrame(step);
      moving = false;
      countRep();
    };
    requestAnimationFrame(step);
  }

  squat.svg.addEventListener("click", doRep);
  squat.button.addEventListener("click", doRep);

  /* ---------- Start ---------- */

  function drawToFit() {
    drawShelf();
    drawSquat();
  }

  drawToFit();
  pullOut(BOOKS[0]);

  let lastWidth = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastWidth) return; // phones resize when the address bar hides
    lastWidth = innerWidth;
    drawToFit();
  });
})();
