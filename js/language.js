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

// Marks the current language in the Languages section
document.querySelectorAll("[data-language]").forEach((link) => {
  if (link.dataset.language === LANGUAGE) link.setAttribute("aria-current", "true");
});

// The menu at the top of the page. Switching keeps the visitor in the same section.
const languageMenu = document.querySelector(".language-menu select");
languageMenu.value = LANGUAGE;
document.querySelector(".language-name").textContent = languageMenu.selectedOptions[0].textContent;
languageMenu.addEventListener("change", () => {
  const section = document.querySelector(".tabs .here")?.hash ?? "";
  location.href = `?lang=${languageMenu.value}${scrollY > 100 ? section : ""}`;
});
