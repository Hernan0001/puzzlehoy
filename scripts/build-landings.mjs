/**
 * Writes the crawlable Spanish and English pages and sitemap.xml.
 * The home app stays in /index.html. Palabra Oculta stays in /palabra-oculta/.
 * Run: node scripts/build-landings.mjs
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const SITE = "https://puzzlehoy.com";
const LASTMOD = "2026-12-06";
const ROOT = new URL("..", import.meta.url).pathname;

const pages = [
  {
    id: "home",
    es: {
      path: "/",
      file: null,
      title: "PuzzleHoy · Puzzles y juegos diarios gratis en español",
      description:
        "Puzzles y juegos diarios gratis: sopa de letras, sudoku, bordado, trama, faroles y palabra oculta. El mismo para todos, en tu navegador sin cuentas ni anuncios.",
    },
    en: {
      path: "/en/",
      title: "PuzzleHoy · Free daily puzzles in English",
      description:
        "Free daily puzzles: word search, sudoku, the stitch, the weave, lanterns, and Hidden Word. The same one for everyone, in your browser. No accounts and no ads.",
      kicker: "Daily puzzles",
      h1: "PuzzleHoy",
      intro:
        "Each day there is a new puzzle for every game, and it is the same one for everyone. The puzzles are built in your browser. There is no account to create and there are no ads. Your progress stays on this device.",
      play: null,
      extra: "games",
    },
  },
  {
    id: "sopa",
    es: {
      path: "/sopa-de-letras/",
      title: "Sopa de letras diaria gratis · PuzzleHoy",
      description:
        "Sopa de letras diaria y gratis. Encuentra cada palabra en línea recta: horizontal, vertical o diagonal. El mismo puzzle para todos, sin cuentas y sin anuncios.",
      kicker: "PuzzleHoy",
      h1: "Sopa de letras",
      intro:
        "Cada día hay una sopa de letras nueva, y es la misma para todas las personas. Las palabras están escondidas en la cuadrícula. Puedes elegir entre tres tamaños.",
      how: "Cómo se juega",
      steps: [
        "Busca cada palabra de la lista.",
        "Van en línea recta: horizontal, vertical o diagonal.",
        "En básico e intermedio se leen hacia delante. En avanzado, también al revés.",
        "Arrastra de la primera letra a la última, o toca una letra y después la otra.",
        "La eñe cuenta como su propia letra. Lo que encuentres se tacha en la lista.",
      ],
      play: "Jugar",
      playHref: "/?lang=es#sopa",
    },
    en: {
      path: "/en/word-search/",
      title: "Free daily word search · PuzzleHoy",
      description:
        "A free daily word search. Find every word in a straight line: across, down, or diagonal. The same puzzle for everyone today, with no accounts and no ads.",
      kicker: "PuzzleHoy",
      h1: "Word search",
      intro:
        "Each day there is a new word search, and it is the same one for everyone. The words are hidden in the grid. You can pick from three sizes.",
      how: "How to play",
      steps: [
        "Find every word on the list.",
        "They sit in a straight line: across, down, or diagonal.",
        "On Basic and Intermediate they read forwards. On Advanced they can also read backwards.",
        "Drag from the first letter to the last, or tap one letter and then the other.",
        "Ñ is its own letter. Words you find are crossed off the list.",
      ],
      play: "Play",
      playHref: "/?lang=en#sopa",
    },
  },
  {
    id: "sudoku",
    es: {
      path: "/sudoku/",
      title: "Sudoku diario gratis · PuzzleHoy",
      description:
        "Sudoku diario y gratis. Rellena la cuadrícula para que cada número del 1 al 9 vaya una sola vez en cada fila, columna y caja. El mismo para todos, sin anuncios.",
      kicker: "PuzzleHoy",
      h1: "Sudoku",
      intro:
        "Cada día hay un sudoku nuevo, el mismo para todas las personas. La cuadrícula es de 9 por 9 y hay tres niveles, del más guiado al más abierto. Se arma en tu navegador.",
      how: "Cómo se juega",
      steps: [
        "Rellena la cuadrícula con números del 1 al 9.",
        "Cada número va una sola vez en cada fila, cada columna y cada caja de 3 por 3.",
        "Toca una casilla vacía y luego un número. Las casillas sombreadas ya vienen escritas.",
        "Si quieres, anota varios números pequeños en una casilla antes de decidir.",
        "Puedes pedir una revisión cuando quieras. No se hace sola.",
      ],
      play: "Jugar",
      playHref: "/?lang=es#sudoku",
    },
    en: {
      path: "/en/sudoku/",
      title: "Free daily sudoku · PuzzleHoy",
      description:
        "A free daily sudoku. Fill the grid so each number from 1 to 9 appears once in every row, column, and box. The same puzzle for everyone. No accounts and no ads.",
      kicker: "PuzzleHoy",
      h1: "Sudoku",
      intro:
        "Each day there is a new sudoku, the same one for everyone. The grid is 9 by 9, with three levels from more given numbers to fewer. It is built in your browser.",
      how: "How to play",
      steps: [
        "Fill the grid with numbers from 1 to 9.",
        "Each number appears once in every row, every column, and every 3 by 3 box.",
        "Tap an empty cell, then a number. Shaded cells are already filled in.",
        "You can jot several small numbers in a cell before you choose.",
        "You can ask for a check when you want one. It does not run on its own.",
      ],
      play: "Play",
      playHref: "/?lang=en#sudoku",
    },
  },
  {
    id: "bordado",
    es: {
      path: "/bordado/",
      title: "El bordado, puzzle diario gratis · PuzzleHoy",
      description:
        "El bordado es un puzzle diario y gratis. Une los números en orden y recorre el tablero sin cruzar una pared. El mismo para todos, sin cuentas ni anuncios.",
      kicker: "PuzzleHoy",
      h1: "El bordado",
      intro:
        "El bordado es un camino por todas las casillas. Cada día hay uno nuevo, el mismo para todas las personas, en tres tamaños. Empiezas en el 1 y terminas en el número más alto.",
      how: "Cómo se juega",
      steps: [
        "Empieza en el 1 y termina en el número más alto.",
        "Muévete a una casilla de al lado: arriba, abajo, a la izquierda o a la derecha.",
        "No cruces una pared y no pases dos veces por la misma casilla.",
        "Visita los números en orden y cubre todo el tablero.",
        "Arrastra el dedo o toca la siguiente casilla. Si vuelves sobre el camino, se borra hasta ahí.",
      ],
      play: "Jugar",
      playHref: "/?lang=es#bordado",
    },
    en: {
      path: "/en/stitch/",
      title: "The stitch, a free daily puzzle · PuzzleHoy",
      description:
        "The stitch is a free daily puzzle. Connect the numbers in order and cover every square without crossing a wall. Same one for everyone. No accounts and no ads.",
      kicker: "PuzzleHoy",
      h1: "The stitch",
      intro:
        "The stitch is a path through every square. Each day there is a new one, the same for everyone, in three sizes. You start on 1 and finish on the highest number.",
      how: "How to play",
      steps: [
        "Start on 1 and finish on the highest number.",
        "Move to a neighboring square: up, down, left, or right.",
        "Do not cross a wall, and do not step on a square twice.",
        "Visit the numbers in order and cover the whole board.",
        "Drag, or tap the next square. Going back over the path erases it to that point.",
      ],
      play: "Play",
      playHref: "/?lang=en#bordado",
    },
  },
  {
    id: "trama",
    es: {
      path: "/trama/",
      title: "La trama, puzzle diario de números · PuzzleHoy",
      description:
        "La trama es un puzzle diario de números. Cada número va una sola vez en cada fila, cada columna y cada bloque. El mismo para todos, sin cuentas ni anuncios.",
      kicker: "PuzzleHoy",
      h1: "La trama",
      intro:
        "La trama es una cuadrícula de números. Cada día hay una nueva, la misma para todas las personas. Según el nivel, el tablero es de 6 por 6, de 8 por 8 o de 9 por 9.",
      how: "Cómo se juega",
      steps: [
        "Completa la cuadrícula con números del 1 al tamaño del tablero.",
        "En cada fila y en cada columna, cada número va una sola vez.",
        "En cada bloque, también.",
        "Los números que ya vienen escritos no se cambian.",
        "Toca una casilla vacía y después el número.",
      ],
      play: "Jugar",
      playHref: "/?lang=es#trama",
    },
    en: {
      path: "/en/weave/",
      title: "The weave, a free daily puzzle · PuzzleHoy",
      description:
        "The weave is a free daily number puzzle. Each digit goes once in every row, column, and block. The same puzzle for everyone, with no accounts and no ads.",
      kicker: "PuzzleHoy",
      h1: "The weave",
      intro:
        "The weave is a grid of digits. Each day there is a new one, the same for everyone. Depending on the level, the board is 6 by 6, 8 by 8, or 9 by 9.",
      how: "How to play",
      steps: [
        "Fill the grid with digits from 1 up to the size of the board.",
        "Each digit appears once in every row and once in every column.",
        "Each digit also appears once in every block.",
        "Digits that are already written stay where they are.",
        "Tap an empty square, then tap the digit.",
      ],
      play: "Play",
      playHref: "/?lang=en#trama",
    },
  },
  {
    id: "faroles",
    es: {
      path: "/faroles/",
      title: "Faroles, puzzle diario gratis · PuzzleHoy",
      description:
        "Faroles es un puzzle diario y gratis. Coloca un farol en cada fila, columna y patio, sin que dos se toquen. El mismo para todos, sin cuentas y sin anuncios.",
      kicker: "PuzzleHoy",
      h1: "Faroles",
      intro:
        "Faroles reparte un patio en casillas. Cada día hay un tablero nuevo, el mismo para todas las personas. Hay tres tamaños. El objetivo es colocar los faroles sin que se estorben.",
      how: "Cómo se juega",
      steps: [
        "Pon un farol en cada fila, cada columna y cada patio.",
        "Dos faroles no pueden tocarse, ni por un lado ni en diagonal.",
        "Cada patio se distingue por el borde y por una marca pequeña. Con la marca basta para seguirlo.",
        "Toca una casilla para poner o quitar el farol.",
      ],
      play: "Jugar",
      playHref: "/?lang=es#faroles",
    },
    en: {
      path: "/en/lanterns/",
      title: "Lanterns, a free daily puzzle · PuzzleHoy",
      description:
        "Lanterns is a free daily puzzle. Place one lantern in every row, column, and courtyard, and do not let them touch. The same puzzle for everyone. No ads.",
      kicker: "PuzzleHoy",
      h1: "Lanterns",
      intro:
        "Lanterns splits a courtyard into squares. Each day there is a new board, the same one for everyone. There are three sizes. The aim is to place the lanterns so they do not crowd each other.",
      how: "How to play",
      steps: [
        "Place one lantern in every row, every column, and every courtyard.",
        "Two lanterns cannot touch, not even at a corner.",
        "Each courtyard has its own border and a small mark. The mark is enough to follow it.",
        "Tap a square to place or remove the lantern.",
      ],
      play: "Play",
      playHref: "/?lang=en#faroles",
    },
  },
  {
    id: "palabra",
    es: {
      path: "/palabra-oculta/",
      file: null,
      title: "Palabra oculta diaria · PuzzleHoy",
      description:
        "Palabra oculta, juego diario y gratis. Pregunta sí o no hasta hallar la palabra secreta. La partida del día es la misma para todos, sin cuentas ni anuncios.",
    },
    en: {
      path: "/en/hidden-word/",
      title: "Hidden Word, a free daily puzzle · PuzzleHoy",
      description:
        "Hidden Word is a free daily puzzle. Ask yes or no questions until you find the secret word. Everyone gets the same one today. No accounts, and no ads.",
      kicker: "PuzzleHoy",
      h1: "Hidden Word",
      intro:
        "Hidden Word lays out twelve words. One of them is the secret. Each day the daily game uses the same twelve words and the same secret for everyone. You can also play a free match in this browser. Nothing about the match is sent away.",
      how: "How to play",
      steps: [
        "One of the twelve words is the secret.",
        "On your turn, do one thing: ask whether it contains a letter, or guess a word.",
        "A letter goes to the Yes row or the No row. Words that no longer fit turn face down.",
        "In the daily game, a wrong guess turns that word over and you keep going.",
        "Fewer cards on the table means you found it sooner.",
      ],
      play: "Play",
      playHref: "/palabra-oculta/?lang=en",
    },
  },
  {
    id: "about",
    es: {
      path: "/acerca/",
      title: "Acerca de PuzzleHoy",
      description:
        "PuzzleHoy publica un puzzle nuevo de cada juego, cada día, el mismo para todos. Sin cuentas, sin anuncios, y con tu progreso guardado solo en este navegador.",
      kicker: "PuzzleHoy",
      h1: "Acerca de PuzzleHoy",
      about: "es",
    },
    en: {
      path: "/en/about/",
      title: "About PuzzleHoy",
      description:
        "PuzzleHoy publishes a new puzzle for every game, every day, the same one for everyone. No accounts, no ads, and your progress stays only in this browser.",
      kicker: "PuzzleHoy",
      h1: "About PuzzleHoy",
      about: "en",
    },
  },
];

const GAMES = {
  es: [
    ["Sopa de letras", "/sopa-de-letras/"],
    ["Sudoku", "/sudoku/"],
    ["El bordado", "/bordado/"],
    ["La trama", "/trama/"],
    ["Faroles", "/faroles/"],
    ["Palabra oculta", "/palabra-oculta/"],
  ],
  en: [
    ["Word search", "/en/word-search/"],
    ["Sudoku", "/en/sudoku/"],
    ["The stitch", "/en/stitch/"],
    ["The weave", "/en/weave/"],
    ["Lanterns", "/en/lanterns/"],
    ["Hidden Word", "/en/hidden-word/"],
  ],
};

function assertCopy(text, label, min, max) {
  const banned = /\b(IQ|test|brain training)\b/i;
  if (banned.test(text)) throw new Error(`Banned wording in ${label}: ${text}`);
  if (text.length < min || text.length > max) {
    throw new Error(`${label} is ${text.length} chars, want ${min}-${max}: ${text}`);
  }
}

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function abs(path) {
  return SITE + (path === "/" ? "/" : path);
}

function head(page, lang) {
  const copy = page[lang];
  const other = lang === "es" ? "en" : "es";
  const esUrl = abs(page.es.path);
  const enUrl = abs(page.en.path);
  const locale = lang === "es" ? "es_ES" : "en_US";
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(copy.title)}</title>
  <meta name="description" content="${esc(copy.description)}" />
  <link rel="canonical" href="${abs(copy.path)}" />
  <link rel="alternate" hreflang="es" href="${esUrl}" />
  <link rel="alternate" hreflang="en" href="${enUrl}" />
  <link rel="alternate" hreflang="x-default" href="${esUrl}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="PuzzleHoy" />
  <meta property="og:locale" content="${locale}" />
  <meta property="og:title" content="${esc(copy.title)}" />
  <meta property="og:description" content="${esc(copy.description)}" />
  <meta property="og:url" content="${abs(copy.path)}" />
  <meta property="og:image" content="${SITE}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="PuzzleHoy. Puzzles y juegos diarios." />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(copy.title)}" />
  <meta name="twitter:description" content="${esc(copy.description)}" />
  <meta name="twitter:image" content="${SITE}/og.png" />
  <meta name="theme-color" content="#efe6d6" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#141210" media="(prefers-color-scheme: dark)" />
  <meta name="color-scheme" content="light dark" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="/assets/index-x5tCIob6.css" />
  <link rel="stylesheet" href="/seo.css" />${
    page.id === "home"
      ? `
  <script type="application/ld+json">
  ${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PuzzleHoy",
    url: abs(copy.path),
    inLanguage: lang,
    description: copy.description,
  })}
  </script>`
      : ""
  }
</head>`;
}

function langLink(page, lang) {
  const other = lang === "es" ? page.en : page.es;
  const label = lang === "es" ? "English" : "Español";
  const code = lang === "es" ? "en" : "es";
  const href = page.id === "palabra" && lang === "en" ? "/palabra-oculta/?lang=es" : other.path;
  return `<a class="lang-link" href="${href}" hreflang="${code}" lang="${code}">${label}</a>`;
}

function homeHref(lang) {
  return lang === "es" ? "/" : "/en/";
}

function aboutHref(lang) {
  return lang === "es" ? "/acerca/" : "/en/about/";
}

function aboutLabel(lang) {
  return lang === "es" ? "Acerca de" : "About";
}

function gameList(lang) {
  return `<ul class="seo-games">${GAMES[lang].map(([label, href]) => `<li><a href="${href}">${esc(label)}</a></li>`).join("")}</ul>`;
}

function sisterHref() {
  return "https://tidnib.com/";
}

function sisterLabel() {
  return "Tidnib Word Runner";
}

function moreGames(lang) {
  if (lang === "es") {
    return `<h2>Más juegos</h2>
        <p class="intro sister-games"><a href="${sisterHref()}">${sisterLabel()}</a> es un juego gratis de ortografía y palabras, en el navegador.</p>`;
  }
  return `<h2>More games</h2>
        <p class="intro sister-games"><a href="${sisterHref()}">${sisterLabel()}</a> is a free spelling and word arcade game in your browser.</p>`;
}

function aboutBody(lang) {
  if (lang === "es") {
    return `<p class="intro">Cada día, a medianoche en Nueva York, hay un puzzle nuevo de cada juego. Es el mismo para todas las personas que juegan ese día.</p>
        <p class="intro">No hace falta una cuenta. No hay anuncios. Lo que avanzas se guarda en este navegador. Si borras los datos del sitio, o si abres PuzzleHoy en otro navegador, ese progreso no te acompaña.</p>
        <h2>Los juegos</h2>
        ${gameList("es")}
        ${moreGames("es")}
        <h2>Privacidad</h2>
        <p class="intro">La página de los puzzles carga GoatCounter para contar las visitas. El conteo es anónimo y no usa cookies. No guarda tu nombre. Cuando empiezas o terminas un puzzle, también se puede contar ese momento, de la misma forma anónima.</p>`;
  }
  return `<p class="intro">Every day, at midnight in New York, there is a new puzzle for each game. It is the same one for everyone who plays that day.</p>
        <p class="intro">You do not need an account. There are no ads. What you finish is saved in this browser. If you clear the site data, or if you open PuzzleHoy in another browser, that progress does not come with you.</p>
        <h2>The games</h2>
        ${gameList("en")}
        ${moreGames("en")}
        <h2>Privacy</h2>
        <p class="intro">The puzzle page loads GoatCounter to count visits. The count is anonymous and does not use cookies. It does not store your name. Starting or finishing a puzzle can be counted in the same anonymous way.</p>`;
}

function body(page, lang) {
  const copy = page[lang];
  const day =
    lang === "es"
      ? "El día cambia a medianoche, hora de Nueva York."
      : "The day changes at midnight, New York time.";
  let main = "";
  if (copy.about) {
    main = aboutBody(lang);
  } else if (copy.extra === "games") {
    main = `<p class="intro">${esc(copy.intro)}</p>
        <h2>${lang === "en" ? "The games" : "Los juegos"}</h2>
        ${gameList(lang)}
        ${moreGames(lang)}
        <p class="play-row"><a class="btn primary" href="/?lang=${lang}">${lang === "en" ? "Play today's puzzles" : "Abrir los puzzles de hoy"}</a></p>`;
  } else {
    main = `<p class="intro">${esc(copy.intro)}</p>
        <h2>${esc(copy.how)}</h2>
        <ol class="rules">${copy.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>
        <p class="play-row"><a class="btn primary" href="${copy.playHref}">${esc(copy.play)}</a></p>
        <p class="day-note">${day}</p>`;
  }
  const back =
    page.id === "home"
      ? ""
      : `<p class="back"><a href="${homeHref(lang)}">${lang === "es" ? "Inicio" : "Home"}</a></p>`;
  return `<body class="seo-page">
  <div class="shell">
    <header class="top">
      <a class="brand" href="${homeHref(lang)}">
        <img class="mark" src="/icon.svg" alt="" width="44" height="44" />
        <div>
          <p class="kicker">${esc(copy.kicker)}</p>
          <h1>${esc(copy.h1)}</h1>
        </div>
      </a>
      ${langLink(page, lang)}
    </header>
    <main id="contenido">
      ${back}
      ${main}
    </main>
    <p class="footer" id="seo-footer-links"><a href="${page.id === "about" ? homeHref(lang) : aboutHref(lang)}">${page.id === "about" ? (lang === "es" ? "Inicio" : "Home") : aboutLabel(lang)}</a> · <a href="${sisterHref()}">${sisterLabel()}</a></p>
  </div>
</body>
</html>
`;
}

function writePage(page, lang) {
  const copy = page[lang];
  if (!copy.h1 && !copy.about && !copy.extra) return;
  const html = `${head(page, lang)}\n${body(page, lang)}`;
  const dir = join(ROOT, copy.path.replace(/^\//, ""));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
}

function sitemap() {
  const urls = [];
  for (const page of pages) {
    for (const lang of ["es", "en"]) {
      const copy = page[lang];
      urls.push(`  <url>
    <loc>${abs(copy.path)}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <xhtml:link rel="alternate" hreflang="es" href="${abs(page.es.path)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${abs(page.en.path)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(page.es.path)}" />
  </url>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
}

for (const page of pages) {
  for (const lang of ["es", "en"]) {
    const copy = page[lang];
    const min = page.id === "home" || page.id === "about" ? 145 : 150;
    const max = 160;
    assertCopy(copy.description, `${page.id}-${lang} description`, min, max);
    assertCopy(copy.title, `${page.id}-${lang} title`, 8, 70);
    const blob = JSON.stringify(copy);
    if (/\b(IQ|test|brain training)\b/i.test(blob)) throw new Error(`Banned wording in ${page.id}-${lang}`);
  }
}

for (const page of pages) {
  writePage(page, "es");
  writePage(page, "en");
}
writeFileSync(join(ROOT, "sitemap.xml"), sitemap());

const home = pages[0];
console.log("HOME_ES_DESC", home.es.description.length, home.es.description);
console.log("HOME_EN_DESC", home.en.description.length, home.en.description);
console.log("HOME_ES_TITLE", home.es.title);
console.log("HOME_EN_TITLE", home.en.title);
console.log("PALABRA_ES_DESC", pages.find((p) => p.id === "palabra").es.description);
console.log("wrote", pages.filter((p) => p.es.h1 || p.es.about).length, "es and", pages.filter((p) => p.en.h1 || p.en.about || p.en.extra).length, "en");
