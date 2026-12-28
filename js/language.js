/* Shows the site in the visitor's language. The words are in js/translations.js.
   A language can be linked to directly: cvnnix.github.io/?lang=fr */

// "en", "zh" or "fr": from the link, or else what was picked last time
const LANGUAGE = (() => {
  const available = ["en", ...Object.keys(TRANSLATIONS)];
  let choice = new URLSearchParams(location.search).get("lang");
  try {
    if (available.includes(choice)) localStorage.setItem("language", choice);
    else choice = localStorage.getItem("language");
  } catch (error) {}
  return available.includes(choice) ? choice : "en";
})();

// Finds the words for a name, or uses the English. {count} is replaced by values.count.
function say(name, english, values = {}) {
  const words = TRANSLATIONS[LANGUAGE]?.[name] ?? english;
  return words.replace(/\{(\w+)\}/g, (_, key) => values[key]);
}

document.documentElement.lang = LANGUAGE === "zh" ? "zh-Hans" : LANGUAGE;
document.title = say("page-title", document.title);
document.querySelectorAll("[data-text]").forEach((element) => {
  element.innerHTML = say(element.dataset.text, element.innerHTML);
});

// The menu at the top of the page
const languageMenu = document.querySelector(".language-menu");
languageMenu.querySelectorAll("a").forEach((link) => {
  if (link.dataset.language === LANGUAGE) {
    link.setAttribute("aria-current", "true");
    document.querySelector(".language-name").textContent = link.textContent;
  }
  // Switching keeps the visitor in the same section
  link.addEventListener("click", () => {
    link.hash = scrollY > 100 ? document.querySelector(".tabs .here")?.hash ?? "" : "";
  });
});

// Closes with a click anywhere else, or with Escape
document.addEventListener("click", (event) => {
  if (!languageMenu.contains(event.target)) languageMenu.open = false;
});
languageMenu.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  languageMenu.open = false;
  languageMenu.querySelector("summary").focus({ preventScroll: true });
});
