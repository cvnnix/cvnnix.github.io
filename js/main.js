/* Timeline, tabs, topic picker and dark mode.
   You don't need to edit this file to change the site's text, dates or projects.
   Those are all in index.html. */
(() => {
  const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const one = (selector, parent = document) => parent.querySelector(selector);

  const timeline = one(".timeline");
  const entries = all(".track a");
  const projects = all(".project");
  const tabs = all('.tabs a[href^="#"]');

  /* ---------- Timeline ---------- */

  // "2026-08" becomes 2026.58 (start of August) or 2026.67 (end of August)
  function toYears(date, atEndOfMonth) {
    const [year, month] = date.split("-").map(Number);
    return year + (atEndOfMonth ? month : month - 1) / 12;
  }

  function drawTimeline() {
    const spans = entries.map((entry) => ({
      entry,
      track: entry.parentElement,
      start: toYears(entry.dataset.start, false),
      end: toYears(entry.dataset.end, true),
      column: 0,
    }));
    const first = Math.min(...spans.map((span) => span.start)) - 0.18;
    const last = Math.max(...spans.map((span) => span.end)) + 0.08;
    const percent = (years) => ((years / (last - first)) * 100).toFixed(2) + "%";

    // Entries that touch in time sit side by side. The longest one goes first.
    const placed = [];
    [...spans]
      .sort((a, b) => b.end - b.start - (a.end - a.start))
      .forEach((span) => {
        const touches = (other) =>
          other.track === span.track &&
          other.column === span.column &&
          span.start <= other.end + 0.01 &&
          other.start <= span.end + 0.01;
        while (placed.some(touches)) span.column++;
        placed.push(span);
      });

    spans.forEach(({ entry, start, end, column }) => {
      entry.style.setProperty("--start", percent(start - first));
      entry.style.setProperty("--length", percent(end - start));
      entry.style.setProperty("--column", column);
    });

    for (let year = Math.ceil(first); year <= last; year++) {
      const label = document.createElement("span");
      label.textContent = year;
      label.style.setProperty("--start", percent(year - first));
      one(".years", timeline).append(label);
    }
  }

  // On short screens, moves names up a little so they don't overlap
  function spaceOutNames() {
    all(".track").forEach((track) => {
      let previousTop = Infinity;
      all("a", track)
        .sort((a, b) => b.offsetTop - a.offsetTop) // lowest first
        .forEach((entry) => {
          const top = Math.min(entry.offsetTop, previousTop - 16);
          entry.style.setProperty("--nudge", `${entry.offsetTop - top}px`);
          previousTop = top;
        });
    });
  }

  // The ids of the projects that a timeline entry stands for
  function covers(entry) {
    return [entry.hash.slice(1), ...(entry.dataset.also || "").split(" ")];
  }

  /* ---------- Highlight what is being read ---------- */

  const stops = [one("#background"), ...projects, one("#misc")];
  let pickedIds = null; // project ids in the chosen topic, or null
  let waiting = false;

  function highlight() {
    waiting = false;
    toTop.hidden = scrollY < innerHeight / 2;
    const readingLine = 170; // pixels from the top of the window
    const isAbove = (element) => element.getBoundingClientRect().top < readingLine;
    const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;

    const visible = stops.filter((stop) => !stop.hidden);
    const current = atBottom ? visible.at(-1) : visible.filter(isAbove).at(-1) || visible[0];

    const sections = tabs.map((tab) => one(tab.hash)).filter((section) => !section.hidden);
    const section = atBottom ? sections.at(-1) : sections.filter(isAbove).at(-1) || sections[0];
    tabs.forEach((tab) => tab.classList.toggle("here", tab.hash === "#" + section.id));

    const active = pickedIds || [current.id];
    entries.forEach((entry) => {
      const isActive = covers(entry).some((id) => active.includes(id));
      entry.classList.toggle("on", isActive);
      entry.classList.toggle("off", Boolean(pickedIds) && !isActive);
    });
  }

  function highlightSoon() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(highlight);
  }

  // A tab for a section that the topic has hidden shows everything again
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (one(tab.hash).hidden) pickTopic(null);
    });
  });

  /* ---------- Topic picker ---------- */

  const topicButtons = all("[data-topic]");
  const topicStatus = one(".topic-status span");
  const showAll = one(".show-all");
  const defaultStatus = topicStatus.textContent;

  function pickTopic(button) {
    const matches = (project) => project.dataset.topics.split(" ").includes(button.dataset.topic);
    pickedIds = button ? projects.filter(matches).map((project) => project.id) : null;

    topicButtons.forEach((other) => other.setAttribute("aria-pressed", other === button));
    projects.forEach((project) => (project.hidden = Boolean(pickedIds) && !pickedIds.includes(project.id)));
    // Hide a section when none of its projects match
    all(".part").forEach((section) => {
      const inside = all(".project", section);
      if (inside.length) section.hidden = inside.every((project) => project.hidden);
    });
    topicStatus.textContent = pickedIds
      ? say("topic-count", "Showing {count} of {total} projects.", { count: pickedIds.length, total: projects.length })
      : defaultStatus;
    showAll.hidden = !pickedIds;
    highlight();
  }

  topicButtons.forEach((button) => {
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      const alreadyPicked = button.getAttribute("aria-pressed") === "true";
      pickTopic(alreadyPicked ? null : button);
    });
  });
  showAll.addEventListener("click", () => {
    pickTopic(null);
    topicButtons[0].focus({ preventScroll: true });
  });

  // Clicking a timeline entry that the topic has hidden shows everything again
  entries.forEach((entry) => {
    entry.addEventListener("click", () => {
      if (entry.classList.contains("off")) pickTopic(null);
    });
  });

  /* ---------- Dark mode ---------- */

  const page = document.documentElement;
  const modeButton = one(".mode");

  function setMode(dark) {
    page.classList.toggle("dark", dark);
    const label = dark ? say("light-mode", "Switch to light mode") : say("dark-mode", "Switch to dark mode");
    modeButton.setAttribute("aria-label", label);
    modeButton.title = label;
  }

  modeButton.addEventListener("click", () => {
    const dark = !page.classList.contains("dark");
    setMode(dark);
    try {
      localStorage.setItem("mode", dark ? "dark" : "light");
    } catch (error) {}
  });

  /* ---------- Back to top button ---------- */

  const toTop = one(".to-top");
  toTop.title = say("to-top", "Back to top");
  toTop.setAttribute("aria-label", toTop.title);
  toTop.addEventListener("click", () => scrollTo({ top: 0 }));

  /* ---------- Start ---------- */

  drawTimeline();
  spaceOutNames();
  setMode(page.classList.contains("dark"));
  highlight();
  addEventListener("scroll", highlightSoon, { passive: true });
  addEventListener("resize", () => {
    spaceOutNames();
    highlightSoon();
  });
})();
