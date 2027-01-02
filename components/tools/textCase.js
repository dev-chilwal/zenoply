// Case rules for the Case Converter. Pure functions, so they run in node too.

const words = (s) => s.split(" ");

// Words each style guide keeps lowercase inside a title. None of them can tell
// a preposition from the same word used as an adverb or as part of a verb
// ("Turn Up the Volume"), so titleNotes() lists the ones worth a look.
const ARTICLES = words("a an the");
// The short list on apastyle.apa.org. AP's rule is the same cut-off: articles,
// and prepositions and conjunctions of three letters or fewer.
const SHORT = [...ARTICLES, ...words("and as but for if nor or so yet at by in of off on per to up via vs")];
// Chicago, 18th edition: prepositions of up to four letters, "to" and "as",
// and five conjunctions. "If", "so" and "yet" are capitalized.
const CHICAGO = [
  ...ARTICLES,
  ...words("and but for or nor to as at by in of off on per up via vs"),
  ...words("amid atop down from into like near onto over past upon with"),
];
// MLA: prepositions of any length, and the seven coordinating conjunctions.
const MLA = [
  ...CHICAGO,
  ...words("so yet about above across after against along among around before behind below beneath"),
  ...words("beside besides between beyond despite during except inside outside since through throughout"),
  ...words("toward towards under underneath until within without"),
];

// lastWord: APA's rules do not mention the last word; the other three always
// capitalize it.
export const TITLE_STYLES = {
  ap: { label: "AP", minor: new Set(SHORT), lastWord: true },
  apa: { label: "APA", minor: new Set(SHORT), lastWord: false },
  chicago: { label: "Chicago", minor: new Set(CHICAGO), lastWord: true },
  mla: { label: "MLA", minor: new Set(MLA), lastWord: true },
};

const ABBREV = new Set(words("mr mrs ms dr prof st jr sr vs vol etc inc ltd fig e.g i.e a.m p.m"));
const isAbbrev = (w) => ABBREV.has(w) || /^(?!i$)\p{L}(\.\p{L})*$/u.test(w);

const LETTER = /\p{L}/u;
const upperFirst = (s) => {
  const first = String.fromCodePoint(s.codePointAt(0));
  return first.toUpperCase() + s.slice(first.length);
};
// "don't" and "l'été" are one word; o'brien is the exception worth knowing.
const capitalize = (s) =>
  /^o['’]\p{L}{2}/u.test(s) && !/^o['’]clock/.test(s) ? `O${s[1]}${upperFirst(s.slice(2))}` : upperFirst(s);

// Links, addresses and handles are not prose.
const isVerbatim = (s) => /:\/\/|^www\.|\S@\S|^[@#]\S/i.test(s);

// A capital after the first letter is deliberate: NASA, iPhone, McDonald.
const hasInnerCapital = (s) => /\p{L}[^\p{L}]*\p{Lu}/u.test(s);
const isAllCaps = (s) => !/\p{Ll}/u.test(s);

// A line typed mostly in capitals says nothing about which words are acronyms.
function isShouting(line) {
  const ws = line.match(/[\p{L}\p{M}'’]+/gu)?.filter((w) => w.length > 1) || [];
  return ws.length > 0 && ws.filter(isAllCaps).filter((w) => /\p{Lu}/u.test(w)).length * 2 > ws.length;
}

const keeps = (part, keep, shouting) =>
  keep && hasInnerCapital(part) && !(shouting && isAllCaps(part));

// Cut a line into words, spaces and dashes. Each word knows its bare text and
// whether it opens or closes a title or subtitle.
function tokens(line) {
  const out = line.split(/(\s+|—|--+)/u).filter(Boolean).map((raw) => {
    const m = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}\p{M}]*)$/su.exec(raw);
    return { raw, lead: m[1], core: m[2], tail: m[3], word: /[\p{L}\p{N}]/u.test(raw) };
  });
  let open = true;
  let prev = null;
  for (const t of out) {
    if (!t.word) {
      // A dash between words starts a subtitle. Spaces do not.
      if (/^(—|--+|–|-)$/u.test(t.raw)) { open = true; if (prev) prev.last = true; }
      continue;
    }
    t.first = open;
    open = /[:?!…]/u.test(t.tail) || (t.tail.includes(".") && !isAbbrev(t.core.toLowerCase()));
    t.last = open;
    prev = t;
  }
  if (prev) prev.last = true;
  return out;
}

const mapLines = (text, fn) => text.split("\n").map(fn).join("\n");

function titleLine(line, style, keep, onMinor) {
  const shouting = isShouting(line);
  return tokens(line).map((t) => {
    if (!t.word || isVerbatim(t.raw)) return t.raw;
    // "state-of-the-art" and "and/or" are cased piece by piece.
    const parts = t.core.split(/([-‐‑/])/u);
    return t.lead + parts.map((part, i) => {
      if (i % 2 || !part) return part;
      const low = part.toLowerCase();
      if (style?.minor.has(low)) {
        const edge = (t.first && i === 0) || (style.lastWord && t.last && i === parts.length - 1);
        if (!edge) {
          onMinor?.(low);
          return low;
        }
        return upperFirst(low);
      }
      return keeps(part, keep, shouting) ? part : capitalize(low);
    }).join("") + t.tail;
  }).join("");
}

export const titleCase = (text, styleKey, keep = true) =>
  mapLines(text, (l) => titleLine(l, TITLE_STYLES[styleKey], keep));

export const capitalizeWords = (text, keep = true) => mapLines(text, (l) => titleLine(l, null, keep));

export function sentenceCase(text, keep = true) {
  return mapLines(text, (line) => {
    const shouting = isShouting(line);
    let start = true;
    return line.split(/(\s+)/u).map((raw) => {
      if (!/[\p{L}\p{N}]/u.test(raw)) return raw;
      const bare = raw.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}]+$/gu, "");
      let out = raw;
      if (!isVerbatim(raw)) {
        out = raw.split(/([-‐‑/—])/u).map((p) => (keeps(p, keep, shouting) ? p : p.toLowerCase())).join("");
        // "I", "I'm", "I'll", but not "i.e."
        out = out.replace(/^([^\p{L}\p{N}]*)i(?=$|['’]|[^\p{L}\p{N}.]|\.$)/u, "$1I");
        if (start && !keeps(raw, keep, shouting)) {
          const at = out.search(/[\p{L}\p{N}]/u);
          if (LETTER.test(String.fromCodePoint(out.codePointAt(at)))) out = out.slice(0, at) + upperFirst(out.slice(at));
        }
      }
      const tail = /[^\p{L}\p{N}\p{M}]*$/u.exec(raw)[0];
      start = /[?!]/.test(tail) || (tail.includes(".") && !isAbbrev(bare));
      return out;
    }).join("");
  });
}

// Words of an identifier: breaks at spaces, punctuation and camelCase humps.
// Apostrophes vanish, so "user's" is one word.
const pieces = (line) =>
  line
    .replace(/['’]/g, "")
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .toLowerCase()
    .match(/[\p{L}\p{N}\p{M}]+/gu) || [];

const code = (join) => (text) => mapLines(text, (l) => join(pieces(l)));
export const camelCase = code((w) => w.map((s, i) => (i ? upperFirst(s) : s)).join(""));
export const pascalCase = code((w) => w.map(upperFirst).join(""));
export const snakeCase = code((w) => w.join("_"));
export const kebabCase = code((w) => w.join("-"));
export const constantCase = code((w) => w.join("_").toUpperCase());

const PARTICLES = new Set(words("up off on in by down over along around through"));
const CLAUSE = new Set(words("after before since until"));
const ADVERBS = new Set(words("so yet"));
const OTHER = new Set(words("like near past"));

// What the word lists cannot decide, for the words this title really contains.
export function titleNotes(text, styleKey) {
  const found = new Set();
  mapLines(text, (l) => titleLine(l, TITLE_STYLES[styleKey], true, (w) => found.add(w)));
  const pick = (set) => [...found].filter((w) => set.has(w));
  const notes = [];
  const add = (list, advice) => { if (list.length) notes.push({ words: list, advice }); };
  if (styleKey === "ap") add(pick(new Set(["to"])), "capitalize it before a verb, as in “How To Cook Rice”.");
  add(pick(PARTICLES), "capitalize it if it belongs to the verb, as in “Turn Up the Volume”.");
  if (styleKey === "mla") {
    add(pick(CLAUSE), "capitalize it if a subject and verb follow, as in “Look Before You Leap”.");
    add(pick(new Set(["as"])), "capitalize it if a subject and verb follow, as in “Do As I Say”.");
  }
  add(pick(ADVERBS), "capitalize it if it is an adverb, as in “Not So Fast”.");
  add(pick(OTHER), "capitalize it if it is not a preposition, as in “Kids Like Math”.");
  return notes;
}
