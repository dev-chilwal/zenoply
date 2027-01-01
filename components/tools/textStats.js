// Counting rules for the Word Counter. Pure functions, so they run in node too.

// Chinese and Japanese put no spaces between words. Word processors count each
// character as a word, so this does the same. Korean uses spaces.
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
// A chunk left over after the CJK characters are taken out is only a word if it
// holds something other than punctuation ("。" after a sentence is not a word).
const HAS_TEXT = /[\p{L}\p{N}]/u;

export function countWords(text) {
  let n = 0;
  for (const chunk of text.split(/\s+/)) {
    if (!chunk) continue;
    const cjk = chunk.match(CJK);
    if (!cjk) { n++; continue; }
    n += cjk.length;
    for (const rest of chunk.replace(CJK, " ").split(" ")) if (HAS_TEXT.test(rest)) n++;
  }
  return n;
}

// One emoji on screen can be many code points: a flag is two, a family is
// seven. Flags, keycaps, skin tones, tag sequences and joined emoji all match
// as one unit here.
const ONE = "\\p{Extended_Pictographic}(?:\\p{Emoji_Modifier}|\\uFE0F)?(?:[\\u{E0020}-\\u{E007E}]+\\u{E007F})?";
const EMOJI = new RegExp(
  `\\p{Regional_Indicator}{2}|[0-9#*]\\uFE0F?\\u20E3|${ONE}(?:\\u200D${ONE})*`,
  "gu"
);

const codePoints = (s) => {
  let n = s.length;
  // Every surrogate pair is two units but one character.
  const pairs = s.match(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g);
  if (pairs) n -= pairs.length;
  return n;
};

// Characters as a reader sees them: an emoji is 1, and a letter typed as
// letter + accent is 1. Vowel signs in Hindi and similar scripts stay separate,
// which is how word processors and upload forms count them.
export const countChars = (text) => codePoints(text.normalize("NFC").replace(EMOJI, "x"));

// Full stops here do not end a sentence.
const ABBR = /(?:^|[\s("'\u2018\u201C])(?:Mr|Mrs|Ms|Dr|Prof|Rs|vs|Fig|e\.g|i\.e)\.$/i;

export function countSentences(text) {
  let n = 0;
  // A blank line always ends a sentence, so headings are not glued to the text below.
  for (const block of text.split(/\n[^\S\n]*\n/)) {
    let start = 0;
    const end = /[.!?\u2026]+["'\u2019\u201D)\]]*(?=\s|$)|[\u3002\uFF01\uFF1F\u0964\u0965]+["'\u2019\u201D\u300D\u300F)\]]*/g;
    let m;
    while ((m = end.exec(block))) {
      const stop = m.index + m[0].length;
      if (m[0] === ".") {
        if (ABBR.test(block.slice(Math.max(start, stop - 8), stop))) continue;
        // "approx. ten" carries on in lowercase, so it is the same sentence.
        if (/^\s+\p{Ll}/u.test(block.slice(stop, stop + 12))) continue;
      }
      if (HAS_TEXT.test(block.slice(start, stop))) n++;
      start = stop;
    }
    if (HAS_TEXT.test(block.slice(start))) n++;
  }
  return n;
}

export function textStats(text) {
  return {
    words: countWords(text),
    chars: countChars(text),
    charsNoSpaces: countChars(text.replace(/\s/g, "")),
    sentences: countSentences(text),
    paragraphs: text.split("\n").filter((l) => l.trim()).length,
  };
}

// X counts Latin and most other alphabets as 1, and everything else (emoji,
// Chinese, Japanese, Korean) as 2. Any http(s) link is 23. These ranges are the
// ones in X's open-source twitter-text library.
const X_SINGLE = [[0, 4351], [8192, 8205], [8208, 8223], [8242, 8247]];

export function xLength(text) {
  let links = 0;
  const rest = text.normalize("NFC").replace(/https?:\/\/[^\s/?#]+\.[^\s]*[^\s.,;:!?)\]"']/gi, () => { links++; return ""; });
  let emoji = 0;
  const plain = rest.replace(EMOJI, (m) => {
    // (c), (r) and similar old symbols are in the single-weight range.
    if (m.length === 1 && m.codePointAt(0) <= 4351) return m;
    emoji++;
    return "";
  });
  let n = links * 23 + emoji * 2;
  for (const ch of plain) {
    const c = ch.codePointAt(0);
    n += X_SINGLE.some(([a, b]) => c >= a && c <= b) ? 1 : 2;
  }
  return n;
}

// The GSM 03.38 alphabet. Extension characters take two places.
const GSM = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?" +
  "¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà"
);
const GSM_EXT = new Set("^{}\\[~]|€\f");

// Returns the places used, how many messages that makes, how many places those
// messages hold, and the first character that forced the short 70-place format.
export function smsParts(text) {
  let odd = null;
  for (const ch of text) if (!GSM.has(ch) && !GSM_EXT.has(ch)) { odd = ch; break; }
  const size = (ch) => (odd ? ch.length : GSM_EXT.has(ch) ? 2 : 1);
  const [single, multi] = odd ? [70, 67] : [160, 153];
  let units = 0;
  for (const ch of text) units += size(ch);
  if (units <= single) return { units, parts: units ? 1 : 0, room: single, odd };
  // A two-place character never straddles two messages.
  let parts = 1, used = 0;
  for (const ch of text) {
    const s = size(ch);
    if (used + s > multi) { parts++; used = 0; }
    used += s;
  }
  return { units, parts, room: parts * multi, odd };
}

export const READING_WPM = 238;

export function duration(words, wpm) {
  const sec = Math.round((words / wpm) * 60);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h} hr ${m} min`;
  if (m) return s ? `${m} min ${s} sec` : `${m} min`;
  return `${words ? Math.max(1, s) : 0} sec`;
}
