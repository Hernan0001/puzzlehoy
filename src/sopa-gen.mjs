/**
 * Daily word-search boards. Each level has its own namespace, so the puzzle
 * for a New York date is stable and independent of the other levels.
 *
 * Every listed word is placed once. Empty cells are filled with letters that
 * do not spell a second copy of a listed word. Ñ stays its own letter.
 */

const LEVELS = {
  basic: {
    id: "basic",
    size: 8,
    count: 6,
    min: 4,
    max: 6,
    backward: false,
    namespace: "stagewise-sopa-basic-v1",
  },
  intermediate: {
    id: "intermediate",
    size: 10,
    count: 8,
    min: 4,
    max: 7,
    backward: false,
    namespace: "stagewise-sopa-intermediate-v1",
  },
  advanced: {
    id: "advanced",
    size: 12,
    count: 10,
    min: 5,
    max: 9,
    backward: true,
    namespace: "stagewise-sopa-advanced-v1",
  },
};

export const SOPA_LEVELS = ["basic", "intermediate", "advanced"].map((id) => ({
  id,
  size: LEVELS[id].size,
  words: LEVELS[id].count,
}));

const FORWARD = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];
const BACKWARD = [
  [0, -1],
  [-1, 0],
  [-1, -1],
  [-1, 1],
];
const ALL_DIRS = FORWARD.concat(BACKWARD);

const BAG = "EEEEEEEEEEEEAAAAAAAAAAAAOOOOOOOOIIIIIIIINNNNNNRRRRRRSSSSSSLLLLLDDDDDCCCCCTTTTTUUUUUMMMMPPPPBBBBGGGVVVYYQHFJZXKWNÑ";
const BAG_EN = "EEEEEEEEEEEEAAAAAAAAAAAAOOOOOOOOIIIIIIIINNNNNNRRRRRRSSSSSSLLLLLDDDDDCCCCCTTTTTUUUUUMMMMPPPPBBBBGGGVVVYYQHFJZXKW";

const RAW = `
agua amor arroz barco beso bici boca bosque cama casa cine copa foca gema isla
jugo lana loro mapa mano mesa miel mono nido nube pera pipa polo rama rana reja
sapo taco vaso vela yema niño niña años caña leña seña moño puño peña
abuelo abuela amigo amiga árbol barca calle campo cielo dulce fiesta fruta fuego
huevo jardín juego leche libro madre padre nieve playa pueblo puerta queso reloj
rueda sierra sombra tarde tigre torre trigo valle verde viento sueño otoño señor
muñeca piñata sandía melón naranja limón tomate maíz pasta pollo carne pescado
helado azúcar aceite fideo plato vaso cuchara tenedor horno estufa escoba jabón
toalla espejo cuadro lápiz papel escuela amigo recreo familia hijo hija bebé
hermano hermana primo prima cuna perro conejo caballo oveja paloma tortuga
ballena delfín ardilla mariposa abeja hormiga gallina cerdo ratón cebra jirafa
búho cisne pavo mosca grillo caracol manzana plátano papa sopa galleta chocolate
yogur cereal avena nueces almendra ciruela cereza fresa mango piña cocina patio
ventana techo suelo pared lámpara almohada manta taza nevera mercado granja
camino puente ciudad plaza tienda parque verano invierno primavera mañana noche
semana estrella lluvia trueno hoja semilla montaña piedra arena campo relámpago
dedo diente brazo pierna rodilla cabeza nariz oreja corazón música baile cuento
viaje regalo globo pelota cuerda pintura blanco negro amarillo morado azulejo
escuela maestro alumna pizarrón cometa burbuja verdura ensalada palmera cabaña
araña España nuera nieto nieta sobrino sobrina muñeco señal campaña otoñal
pañuelo jardines farola faroles farolero
`;

const ENGLISH_RAW = `
apple bread butter cereal cheese cherry cookie cream grape honey lemon mango
melon olive onion pasta peach pear pizza potato salad soup sugar tomato yogurt
banana orange carrot celery flour berry waffle noodle pickle radish walnut
almond pancake cocoa beans corn peas plum raisin squash turnip cabbage lettuce
spinach muffin pretzel popcorn pudding vanilla coconut apricot pumpkin oatmeal
biscuit cracker ketchup mustard avocado broccoli cucumber blueberry pepper
garlic ginger basil thyme rosemary bagel toast syrup jelly milk juice donut
brownie cupcake granola omelet sausage bacon rice
mother father parent sister brother uncle aunt cousin grandma grandpa family
child daughter nephew niece baby infant toddler sibling husband wife spouse
household nanny relative newborn
bird duck fish frog horse lion mouse rabbit sheep tiger turtle whale zebra
bear camel deer eagle goat goose hawk lamb otter panda puppy robin snail snake
swan turkey wolf chicken donkey monkey pigeon beaver falcon lizard parrot
penguin sparrow dolphin giraffe hamster kitten lobster oyster salmon buffalo
seagull goldfish ladybug butterfly elephant kangaroo hedgehog squirrel raccoon
pony foal calf bunny hippo rhino moose bison toad cricket
house room door window table chair lamp sofa shelf clock mirror pillow blanket
curtain kitchen broom towel plate spoon fork bowl oven sink couch closet porch
attic stairs carpet candle basket drawer fridge pantry kettle napkin teapot
saucer bedroom bathroom hallway cupboard mailbox cushion quilt sheet hanger
sponge bucket vacuum dryer washer iron apron blender toaster mixer fence gate
yard lawn patio garage
river lake ocean beach forest mountain cloud rain snow wind tree flower grass
leaf stone field valley meadow island desert canyon jungle spring summer autumn
winter morning branch pebble stream rainbow sunrise sunset thunder breeze frost
shore coast cliff ridge marsh swamp pond creek brook wave tide sand dune rock
moss fern pine oak elm birch maple willow cedar spruce acorn clover daisy tulip
violet orchid cactus petal root trunk bark twig seed soil puddle shower storm
hail mist hill peak cave reef gulf cove inlet harbor weather season blossom
`;

const STRIP = {
  Á: "A",
  É: "E",
  Í: "I",
  Ó: "O",
  Ú: "U",
  Ü: "U",
  À: "A",
  È: "E",
  Ì: "I",
  Ò: "O",
  Ù: "U",
  Ä: "A",
  Ë: "E",
  Ï: "I",
  Ö: "O",
  Â: "A",
  Ê: "E",
  Î: "I",
  Ô: "O",
  Û: "U",
};

export function plainWord(text) {
  const upper = text.toLocaleUpperCase("es");
  let out = "";
  for (const ch of upper) out += ch === "Ñ" ? "Ñ" : STRIP[ch] || ch;
  return out;
}

function titleWord(text) {
  const lower = text.toLocaleLowerCase("es");
  return lower.charAt(0).toLocaleUpperCase("es") + lower.slice(1);
}

function buildPool(raw, pattern) {
  const seen = new Set();
  const words = [];
  for (const token of raw.split(/\s+/)) {
    if (!token) continue;
    const text = titleWord(token);
    const plain = plainWord(text);
    if (!pattern.test(plain)) throw new Error(`Sopa word has a letter the grid cannot show: ${token}`);
    if (plain.length < 4 || plain.length > 9) continue;
    if (plain === [...plain].reverse().join("")) continue;
    if (seen.has(plain)) continue;
    seen.add(plain);
    words.push({ text, plain });
  }
  return words;
}

const WORDS = buildPool(RAW, /^[A-ZÑ]+$/);
const ENGLISH = buildPool(ENGLISH_RAW, /^[A-Z]+$/);
if (ENGLISH.length < 220) throw new Error(`English word pool is short: ${ENGLISH.length}`);

const daily = new Map();

function fnv(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 1831565813) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, rand) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const swap = items[i];
    items[i] = items[j];
    items[j] = swap;
  }
}

function overlaps(a, b) {
  return a.includes(b) || b.includes(a);
}

function pickWords(poolSource, level, rand) {
  const pool = poolSource.slice();
  shuffle(pool, rand);
  const picked = [];
  const take = (word) => {
    if (picked.some((other) => overlaps(other.plain, word.plain))) return false;
    picked.push(word);
    return true;
  };
  for (const word of pool) {
    if (word.plain.length < Math.min(level.max, level.min + 1) || word.plain.length > level.max) continue;
    if (take(word)) break;
  }
  for (const word of pool) {
    if (word.plain.length < level.min || word.plain.length > level.max) continue;
    if (picked.includes(word)) continue;
    take(word);
    if (picked.length === level.count) break;
  }
  return picked.length === level.count ? picked : null;
}

function fits(grid, size, word, r, c, dr, dc) {
  for (let i = 0; i < word.length; i++) {
    const rr = r + dr * i;
    const cc = c + dc * i;
    if (rr < 0 || cc < 0 || rr >= size || cc >= size) return false;
    const current = grid[rr * size + cc];
    if (current && current !== word[i]) return false;
  }
  return true;
}

function writeWord(grid, size, word, r, c, dr, dc) {
  const written = [];
  const cells = [];
  for (let i = 0; i < word.length; i++) {
    const index = (r + dr * i) * size + (c + dc * i);
    cells.push(index);
    if (!grid[index]) {
      grid[index] = word[i];
      written.push(index);
    }
  }
  return { written, cells };
}

function erase(grid, written) {
  for (const index of written) grid[index] = "";
}

function countWord(letters, size, plain) {
  let count = 0;
  const last = plain.length - 1;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      for (const [dr, dc] of ALL_DIRS) {
        const er = r + dr * last;
        const ec = c + dc * last;
        if (er < 0 || ec < 0 || er >= size || ec >= size) continue;
        let ok = true;
        for (let i = 0; i < plain.length; i++) {
          if (letters[(r + dr * i) * size + (c + dc * i)] !== plain[i]) {
            ok = false;
            break;
          }
        }
        if (ok) count++;
      }
    }
  }
  return count;
}

function createsExtra(letters, size, words, cell) {
  const r = Math.floor(cell / size);
  const c = cell % size;
  for (const word of words) {
    const last = word.plain.length - 1;
    for (const [dr, dc] of ALL_DIRS) {
      for (let offset = 0; offset <= last; offset++) {
        const sr = r - dr * offset;
        const sc = c - dc * offset;
        const er = sr + dr * last;
        const ec = sc + dc * last;
        if (sr < 0 || sc < 0 || er < 0 || ec < 0 || sr >= size || sc >= size || er >= size || ec >= size) continue;
        let ok = true;
        for (let i = 0; i <= last; i++) {
          if (letters[(sr + dr * i) * size + (sc + dc * i)] !== word.plain[i]) {
            ok = false;
            break;
          }
        }
        if (ok) return true;
      }
    }
  }
  return false;
}

function letterOrder(rand, bag) {
  const letters = bag.split("");
  shuffle(letters, rand);
  const order = [];
  const seen = new Set();
  for (const ch of letters) {
    if (seen.has(ch)) continue;
    seen.add(ch);
    order.push(ch);
  }
  return order;
}

function fill(letters, size, words, rand, bag) {
  const empties = [];
  for (let i = 0; i < letters.length; i++) if (!letters[i]) empties.push(i);
  const orders = empties.map(() => letterOrder(rand, bag));
  let nodes = 0;
  const rec = (index) => {
    if (index === empties.length) return true;
    if (++nodes > 6000) return false;
    const cell = empties[index];
    for (const ch of orders[index]) {
      letters[cell] = ch;
      if (!createsExtra(letters, size, words, cell) && rec(index + 1)) return true;
    }
    letters[cell] = "";
    return false;
  };
  return rec(0);
}

function isBackward(dr, dc) {
  return dr < 0 || (dr === 0 && dc < 0);
}

function place(words, level, rand, bag) {
  const size = level.size;
  const grid = Array(size * size).fill("");
  const dirs = level.backward ? FORWARD.concat(BACKWARD) : FORWARD.slice();
  const order = words.map((word, index) => ({ word, index }));
  order.sort((a, b) => b.word.plain.length - a.word.plain.length || a.index - b.index);
  const paths = Array(words.length);
  const steps = Array(words.length);
  let nodes = 0;
  const search = (cursor) => {
    if (cursor === order.length) return true;
    if (++nodes > 25000) return false;
    const { word, index } = order[cursor];
    const options = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        for (const dir of dirs) {
          if (fits(grid, size, word.plain, r, c, dir[0], dir[1])) options.push([r, c, dir]);
        }
      }
    }
    shuffle(options, rand);
    const limit = Math.min(options.length, 36);
    for (let i = 0; i < limit; i++) {
      const [r, c, dir] = options[i];
      const laid = writeWord(grid, size, word.plain, r, c, dir[0], dir[1]);
      paths[index] = laid.cells;
      steps[index] = dir;
      if (search(cursor + 1)) return true;
      erase(grid, laid.written);
      paths[index] = null;
    }
    return false;
  };
  if (!search(0)) return null;
  if (level.backward && !steps.some((dir) => dir && isBackward(dir[0], dir[1]))) return null;
  for (const word of words) {
    if (countWord(grid, size, word.plain) !== 1) return null;
  }
  if (!fill(grid, size, words, rand, bag)) return null;
  for (const word of words) {
    if (countWord(grid, size, word.plain) !== 1) return null;
  }
  return { letters: grid, paths, steps };
}

function tryOnce(level, rand, pool, bag) {
  const words = pickWords(pool, level, rand);
  if (!words) return null;
  shuffle(words, rand);
  const laid = place(words, level, rand, bag);
  if (!laid) return null;
  return {
    size: level.size,
    words: words.map((word) => ({ text: word.text, plain: word.plain })),
    letters: laid.letters,
    paths: laid.paths,
  };
}

export function auditSopa(board, levelId) {
  const level = LEVELS[levelId];
  const problems = [];
  if (!board || board.size !== level.size || board.letters.length !== level.size * level.size) problems.push("size");
  if (!board || board.words.length !== level.count) problems.push("count");
  if (problems.length) return { ok: false, problems };
  const alphabet = board.lang === "en" ? /^[A-Z]$/ : /^[A-ZÑ]$/;
  if (board.letters.some((letter) => !letter || !alphabet.test(letter))) problems.push("letters");
  if (board.lang === "en" && board.words.some((word) => !/^[A-Z]+$/.test(word.plain))) problems.push("ascii");
  const seen = new Set();
  for (let i = 0; i < board.words.length; i++) {
    const word = board.words[i];
    if (seen.has(word.plain)) problems.push("duplicate-list");
    seen.add(word.plain);
    for (let j = 0; j < i; j++) {
      if (overlaps(word.plain, board.words[j].plain)) problems.push("substring");
    }
    if (plainWord(word.text) !== word.plain) problems.push("accent");
    if (countWord(board.letters, board.size, word.plain) !== 1) problems.push(`copies:${word.plain}`);
    const path = board.paths[i];
    if (!path || path.length !== word.plain.length) {
      problems.push("path");
      continue;
    }
    const spelled = path.map((cell) => board.letters[cell]).join("");
    if (spelled !== word.plain) problems.push("spell");
    const dr = Math.floor(path[1] / board.size) - Math.floor(path[0] / board.size);
    const dc = (path[1] % board.size) - (path[0] % board.size);
    if (!ALL_DIRS.some((dir) => dir[0] === dr && dir[1] === dc)) problems.push("dir");
    if (!level.backward && isBackward(dr, dc)) problems.push("backward");
    if (path.some((cell, step) => step > 0 && (Math.floor(cell / board.size) !== Math.floor(path[0] / board.size) + dr * step || cell % board.size !== (path[0] % board.size) + dc * step))) {
      problems.push("straight");
    }
  }
  if (level.backward) {
    const anyBack = board.paths.some((path) => {
      const dr = Math.floor(path[1] / board.size) - Math.floor(path[0] / board.size);
      const dc = (path[1] % board.size) - (path[0] % board.size);
      return isBackward(dr, dc);
    });
    if (!anyBack) problems.push("no-backward");
  }
  return { ok: problems.length === 0, problems };
}

export function generateSopa(date, levelId, lang = "es") {
  const level = LEVELS[levelId];
  if (!level) throw new Error(`Unknown sopa level: ${levelId}`);
  const language = lang === "en" ? "en" : "es";
  const pool = language === "en" ? ENGLISH : WORDS;
  const bag = language === "en" ? BAG_EN : BAG;
  const namespace = language === "en" ? `stagewise-sopa-en-${level.id}-v1` : level.namespace;
  const key = `${language}|${levelId}|${date}`;
  const cached = daily.get(key);
  if (cached) return cached;
  for (let attempt = 0; attempt < 80; attempt++) {
    const rand = mulberry32(fnv(`${namespace}|${date}|${attempt}`));
    const board = tryOnce(level, rand, pool, bag);
    if (!board) continue;
    const record = { ...board, level: levelId, lang: language };
    const check = auditSopa(record, levelId);
    if (!check.ok) continue;
    daily.set(key, record);
    return record;
  }
  throw new Error(`No sopa for ${language} ${levelId} on ${date}`);
}
