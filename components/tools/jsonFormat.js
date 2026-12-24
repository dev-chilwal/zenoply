// JSON beautify / minify that changes whitespace and nothing else.
//
// `JSON.stringify(JSON.parse(text))` is the usual way to do this and it edits
// the data: 12345678901234567890 is rounded to 12345678901234567000, 1.50
// becomes 1.5, 1e400 becomes null, the first of two duplicate keys disappears
// and keys that look like integers are moved to the front. So the text is
// scanned once here and every token is copied out exactly as it was written.
//
// It is a loop with an explicit stack rather than a recursive parser, so deeply
// nested input cannot overflow the call stack.

const STRING = /"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y;
const NUMBER = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
const WORD = /true|false|null/y;
const SPACE = /[ \t\n\r]*/y;

// Significant digits and power of ten, so 1.50, 1.5 and 15e-1 compare equal.
function canonical(literal) {
  const m = /^-?([0-9]+)(?:\.([0-9]+))?(?:[eE]([+-]?[0-9]+))?$/.exec(literal);
  if (!m) return literal; // Infinity
  const fraction = m[2] || "";
  const digits = (m[1] + fraction).replace(/^0+/, "");
  if (digits === "") return "0";
  const trimmed = digits.replace(/0+$/, "");
  const exponent = Number(m[3] || 0) - fraction.length + digits.length - trimmed.length;
  return trimmed + "e" + exponent;
}

// What JSON.parse would turn this literal into, or null when it survives.
export function roundedTo(literal) {
  const parsed = String(Number(literal));
  return canonical(literal) === canonical(parsed) ? null : parsed;
}

export function formatJson(source, indent = 2) {
  const text = source.replace(/^\uFEFF/, "");
  const n = text.length;
  const out = [];
  const stack = []; // { close, keys: Set | null }
  const rounded = [];
  let duplicates = 0;
  let i = 0;

  const newline = indent > 0
    ? () => out.push("\n" + " ".repeat(indent * stack.length))
    : () => {};
  const colon = indent > 0 ? ": " : ":";

  function lineOf(at) {
    let line = 1;
    let start = 0;
    for (let k = text.indexOf("\n"); k !== -1 && k < at; k = text.indexOf("\n", k + 1)) {
      line++;
      start = k + 1;
    }
    return { line, column: at - start + 1 };
  }
  function fail(message, at = i) {
    const { line, column } = lineOf(at);
    throw new Error(`${message} (line ${line}, column ${column})`);
  }
  const found = () => (i >= n ? "the end of the input" : `'${String.fromCodePoint(text.codePointAt(i))}'`);
  function take(re) {
    re.lastIndex = i;
    const m = re.exec(text);
    if (!m) return null;
    i = re.lastIndex;
    return m[0];
  }
  const space = () => take(SPACE);

  function string() {
    const s = take(STRING);
    if (s !== null) return s;
    // Walk the bad string to name the exact character that breaks it.
    const start = i;
    for (i++; i < n; i++) {
      const c = text[i];
      if (c === "\n" || c === "\r") fail("Line break inside a string; close the quote or write \\n");
      if (c < " ") fail("Unescaped control character inside a string");
      if (c === "\\") {
        if (!/^\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})/.test(text.slice(i, i + 6))) fail("Invalid escape inside a string");
        i++;
      }
    }
    fail("This string is never closed", start);
  }

  function key() {
    if (text[i] === "'") fail("Keys need double quotes, not single quotes");
    if (text[i] !== '"') fail(`Expected a key in double quotes but found ${found()}`);
    const raw = string();
    const { keys } = stack[stack.length - 1];
    const name = raw.includes("\\") ? JSON.parse(raw) : raw.slice(1, -1);
    if (keys.has(name)) duplicates++;
    else keys.add(name);
    space();
    if (text[i] !== ":") fail(`Expected ':' after the key but found ${found()}`);
    i++;
    out.push(raw, colon);
  }

  for (;;) {
    // One value starts here.
    space();
    const c = text[i];
    if (c === "{" || c === "[") {
      const close = c === "{" ? "}" : "]";
      i++;
      space();
      if (text[i] === close) {
        i++;
        out.push(c + close);
      } else {
        out.push(c);
        stack.push({ close, keys: c === "{" ? new Set() : null });
        newline();
        if (c === "{") key();
        continue;
      }
    } else if (c === '"') {
      out.push(string());
    } else {
      const at = i;
      const number = take(NUMBER);
      if (number !== null) {
        if (/[0-9.eE+-]/.test(text[i] || "")) fail(`Invalid number`, at);
        // Up to 15 plain digits always survives, so skip the comparison.
        if (number.length > 15 || /[eE]/.test(number)) {
          const becomes = roundedTo(number);
          if (becomes !== null) rounded.push({ raw: number, becomes, at });
        }
        out.push(number);
      } else {
        const word = take(WORD);
        if (word === null) {
          if (c === "'") fail("Strings need double quotes, not single quotes");
          if (c === "/") fail("Comments are not allowed in JSON");
          if (c === "]" || c === "}") fail(`Expected a value but found '${c}'; check for a trailing comma`);
          fail(`Expected a value but found ${found()}`);
        }
        out.push(word);
      }
    }

    // The value is finished: close what ends here, then find the next one.
    for (;;) {
      space();
      if (stack.length === 0) {
        if (i < n) fail(`Unexpected ${found()} after the end of the JSON`);
        const first = rounded[0];
        return {
          value: out.join(""),
          duplicates,
          rounded: rounded.length,
          firstRounded: first ? { raw: first.raw, becomes: first.becomes, line: lineOf(first.at).line } : null,
        };
      }
      const top = stack[stack.length - 1];
      if (text[i] === top.close) {
        i++;
        stack.pop();
        newline();
        out.push(top.close);
        continue;
      }
      if (text[i] !== ",") fail(`Expected ',' or '${top.close}' but found ${found()}`);
      i++;
      space();
      if (text[i] === top.close) fail(`Trailing comma before '${top.close}'`);
      out.push(",");
      newline();
      if (top.keys) key();
      break;
    }
  }
}
