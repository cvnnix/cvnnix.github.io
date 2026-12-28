/* The Misc section: bookshelf, piano, violin and barbell. */
(() => {
  /* ---------- Things you might want to change ---------- */

  // The first book starts pulled off the shelf. Sizes are in the drawing's units.
  const BOOKS = [
    { title: "The Three Musketeers", about: "1844. Young d’Artagnan rides to Paris and befriends three swordsmen.", width: 30, height: 142 },
    { title: "Twenty Years After", about: "1845. The musketeers reunite, older and on opposite sides.", width: 27, height: 130 },
    { title: "The Vicomte de Bragelonne", about: "1847. The last musketeer story, with the man in the iron mask.", width: 34, height: 160 },
    { title: "The Count of Monte Cristo", about: "1844. A sailor is wrongly jailed, escapes, and plans his revenge.", width: 42, height: 154 },
    { title: "La Reine Margot", about: "1845. A royal wedding turns deadly in 16th-century France.", width: 25, height: 122 },
    { title: "The Black Tulip", about: "1850. A prisoner tries to grow a perfect black flower.", width: 21, height: 112 },
  ];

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

  const MAX_PLATES = 5; // on each side of the bar

  /* ---------- Helpers ---------- */

  function getFigure(id) {
    const figure = document.getElementById(id);
    return {
      svg: figure.querySelector("svg"),
      hint: figure.querySelector(".hint"),
      button: figure.querySelector("button"),
    };
  }

  const floor = '<path class="soft" d="M14 172H306" stroke-width=".75"/>';

  /* ---------- Bookshelf ---------- */

  const shelf = getFigure("books");

  function drawBooks() {
    let x = 68;
    const books = BOOKS.map(({ title, width, height }) => {
      const top = 171.5 - height;
      const bands = [top + 7, top + 10, top + height - 8].map((y) => `M${x} ${y}h${width}`).join("");
      const book = `<g class="book" role="button" tabindex="0" aria-label="${title}">
        <g>
          <rect class="paper" x="${x}" y="${top}" width="${width}" height="${height}"/>
          <path d="${bands}" stroke-width=".7"/>
          <text transform="translate(${x + width / 2 + 3.6} ${top + height - 13}) rotate(-90)">${title}</text>
        </g>
      </g>`;
      x += width + 1.5;
      return book;
    });
    shelf.svg.innerHTML = floor + books.join("");
  }

  drawBooks();
  const books = [...shelf.svg.querySelectorAll(".book")];

  function pullOut(book) {
    books.forEach((other) => other.classList.toggle("out", other === book));
    const { title, about } = BOOKS[books.indexOf(book)];
    shelf.hint.textContent = `${title}, ${about}`;
  }

  books.forEach((book) => {
    book.addEventListener("click", () => pullOut(book));
    book.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      pullOut(book);
    });
  });
  shelf.button.addEventListener("click", () => {
    const others = books.filter((book) => !book.classList.contains("out"));
    pullOut(others[Math.floor(Math.random() * others.length)]);
  });
  pullOut(books[0]);

  /* ---------- Sound ---------- */

  let audio = null; // browsers only allow sound after a click

  function getAudio() {
    audio = audio || new AudioContext();
    if (audio.state === "suspended") audio.resume();
    return audio;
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
      button.textContent = "Stop";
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
    volume.connect(context.destination);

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

    tone.connect(soften).connect(volume).connect(context.destination);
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
      const soundIsOn = audio && audio.state === "running";
      if (!soundIsOn) violin.hint.textContent = "Violin: click a string to turn on sound.";
      else if (event.pointerType === "mouse") playViolin(note, 0.7);
    });
  });

  /* ---------- Barbell ---------- */

  const barbell = getFigure("barbell");
  let plates = 1; // on each side

  function drawBarbell() {
    const bend = plates * 2.2;
    const barHeight = (x) => 78 + bend * ((x - 160) / 140) ** 2;

    const bar = `<path d="M18 ${barHeight(18)}Q160 ${156 - barHeight(18)} 302 ${barHeight(302)}" stroke-width="1.6"/>`;
    const rack = `<path d="
      M112 ${barHeight(112) + 1}V172M98 172H126M108 ${barHeight(108) - 5}V${barHeight(108) + 3}H116
      M208 ${barHeight(208) + 1}V172M194 172H222M212 ${barHeight(212) - 5}V${barHeight(212) + 3}H204"/>`;

    let weights = "";
    for (const side of [-1, 1]) {
      for (let i = 0; i < plates; i++) {
        const x = 160 + side * (72 + i * 8);
        const className = i === plates - 1 ? "paper red" : "paper";
        weights += `<rect class="${className}" x="${x - 2.5}" y="${barHeight(x) - 36}" width="5" height="72" rx="1.5"/>`;
      }
    }

    barbell.svg.innerHTML = bar + floor + rack + weights;

    const pounds = 45 + plates * 90; // the bar, plus a 45 lb plate on each side
    const comment =
      plates === MAX_PLATES ? "That’s enough for today!" : plates > 2 ? "Getting heavy." : "Tap the bar to add plates.";
    barbell.hint.textContent = `${pounds} lb. ${comment}`;
  }

  function addPlates() {
    plates = plates < MAX_PLATES ? plates + 1 : 1;
    drawBarbell();
  }

  barbell.svg.addEventListener("click", addPlates);
  barbell.button.addEventListener("click", addPlates);
  drawBarbell();
})();
