/* The Listen button beside "About". It reads the text aloud with the browser's own voice. */
(() => {
  const button = document.querySelector(".listen");
  const label = button.querySelector("span");
  const paragraphs = [...document.querySelectorAll("#about .intro p")];
  const speech = window.speechSynthesis;
  if (!speech) return; // very old browsers: the button stays hidden

  const ACCENT = { en: "en-US", zh: "zh-CN", fr: "fr-FR" }[LANGUAGE];
  let waiting = []; // sentences still to be read. Empty when nothing is playing.

  // The nicest voice this device has for the page's language
  function pickVoice() {
    const score = (voice) =>
      (voice.lang.replace("_", "-") === ACCENT ? 2 : 0) + (/natural|premium|enhanced|google|siri/i.test(voice.name) ? 1 : 0);
    return speech
      .getVoices()
      .filter((voice) => voice.lang.startsWith(LANGUAGE))
      .sort((a, b) => score(b) - score(a))[0];
  }

  // Hides the button if the device has voices, but none for this language
  function checkVoices() {
    button.hidden = speech.getVoices().length > 0 && !pickVoice();
  }

  function showPlaying(playing) {
    button.classList.toggle("playing", playing);
    label.textContent = playing ? say("stop", "Stop") : say("listen", "Listen");
  }

  function stop() {
    waiting = [];
    speech.cancel();
    showPlaying(false);
  }

  // One sentence at a time, because some browsers cut off long text
  function read() {
    stop();
    const voice = pickVoice();
    const sentences = paragraphs.flatMap((paragraph) => {
      const text = paragraph.textContent.replace(/\s+/g, " ").trim();
      return text.match(/[^.!?。！？]+[.!?。！？]*/g);
    });
    const reading = sentences.map((sentence) => {
      const words = new SpeechSynthesisUtterance(sentence.trim());
      words.lang = ACCENT;
      if (voice) words.voice = voice;
      words.rate = 0.95;
      words.onend = () => {
        if (waiting !== reading) return; // stopped or restarted
        reading.shift();
        if (!reading.length) showPlaying(false);
      };
      words.onerror = () => waiting === reading && stop();
      return words;
    });
    waiting = reading;
    showPlaying(true);
    [...reading].forEach((words) => speech.speak(words));
  }

  button.addEventListener("click", () => (waiting.length ? stop() : read()));
  addEventListener("pagehide", stop);
  speech.addEventListener?.("voiceschanged", checkVoices);
  showPlaying(false);
  checkVoices();
})();
