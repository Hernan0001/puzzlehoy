/**
 * Adds a crawlable intro and an About link on the home screen.
 * The puzzle cards, hashes, and storage keys stay as they are.
 */

const COPY = {
  es: {
    lead: "Cada día hay un puzzle nuevo de cada juego, y es el mismo para todas las personas. Se arma en tu navegador, sin cuentas y sin anuncios.",
    linksLabel: "Juegos",
    links: [
      ["Sopa de letras", "/sopa-de-letras/"],
      ["Sudoku", "/sudoku/"],
      ["El bordado", "/bordado/"],
      ["La trama", "/trama/"],
      ["Faroles", "/faroles/"],
      ["Palabra oculta", "/palabra-oculta/"],
    ],
    about: ["Acerca de", "/acerca/"],
    other: ["English", "/en/", "en"],
    moreLead: "Más juegos: ",
    sister: ["Tidnib Word Runner", "https://tidnib.com/"],
  },
  en: {
    lead: "Each day there is a new puzzle for every game, and it is the same one for everyone. It is built in your browser, with no accounts and no ads.",
    linksLabel: "Games",
    links: [
      ["Word search", "/en/word-search/"],
      ["Sudoku", "/en/sudoku/"],
      ["The stitch", "/en/stitch/"],
      ["The weave", "/en/weave/"],
      ["Lanterns", "/en/lanterns/"],
      ["Hidden Word", "/en/hidden-word/"],
    ],
    about: ["About", "/en/about/"],
    other: ["Español", "/", "es"],
    moreLead: "More games: ",
    sister: ["Tidnib Word Runner", "https://tidnib.com/"],
  },
};

function anchor(label, href, lang) {
  const link = document.createElement("a");
  link.href = href;
  link.textContent = label;
  if (lang) {
    link.lang = lang;
    link.hreflang = lang;
  }
  return link;
}

function ensureIntro() {
  const home = document.querySelector("#home");
  if (!home) return null;
  let intro = document.querySelector("#seo-intro");
  if (!intro) {
    intro = document.createElement("div");
    intro.id = "seo-intro";
  }
  const lead = home.querySelector(":scope > .rule-line");
  if (lead) lead.after(intro);
  else if (!intro.parentNode) home.append(intro);
  return intro;
}

function ensureFooter() {
  const footer = document.querySelector("p.footer");
  if (!footer || footer.id === "seo-footer-links") return document.querySelector("#seo-footer-links");
  let row = document.querySelector("#seo-footer-links");
  if (!row) {
    row = document.createElement("p");
    row.id = "seo-footer-links";
    row.className = "footer";
    footer.after(row);
  }
  return row;
}

function render() {
  const lang = document.documentElement.lang === "en" ? "en" : "es";
  const copy = COPY[lang];
  const intro = ensureIntro();
  if (intro) {
    intro.lang = lang;
    intro.replaceChildren();
    const text = document.createElement("p");
    text.className = "rule-line";
    text.textContent = copy.lead;
    const nav = document.createElement("nav");
    nav.className = "seo-links";
    nav.setAttribute("aria-label", copy.linksLabel);
    for (const [label, href] of copy.links) nav.append(anchor(label, href));
    const more = document.createElement("p");
    more.className = "rule-line sister-games";
    more.append(document.createTextNode(copy.moreLead), anchor(copy.sister[0], copy.sister[1]));
    intro.append(text, nav, more);
  }
  const row = ensureFooter();
  if (row) {
    row.lang = lang;
    row.replaceChildren(
      anchor(copy.about[0], copy.about[1]),
      document.createTextNode(" · "),
      anchor(copy.other[0], copy.other[1], copy.other[2]),
      document.createTextNode(" · "),
      anchor(copy.sister[0], copy.sister[1]),
    );
  }
}

document.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("[data-lang]") : null;
  if (!button) return;
  render();
});

render();
