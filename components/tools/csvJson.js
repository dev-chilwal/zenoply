// JSON <-> CSV conversion, kept out of the components so it runs in node.
//
// Neither direction goes through JavaScript numbers. JSON -> CSV uses the
// number-preserving parser in jsonYaml.js, and CSV -> JSON writes each number
// with the characters the cell held, so 1.50 stays 1.50 both ways.
import { parseJson } from "./jsonYaml.js";
import { roundedTo } from "./jsonFormat.js";

// ---- JSON -> CSV ----

function compact(node) {
  if (node.t === "object") {
    return "{" + node.entries.map((e) => JSON.stringify(e.key) + ":" + compact(e.value)).join(",") + "}";
  }
  if (node.t === "array") return "[" + node.items.map(compact).join(",") + "]";
  if (node.t === "string") return JSON.stringify(node.v);
  if (node.t === "number") return node.raw;
  return node.t === "bool" ? String(node.v) : "null";
}

// Quote only when the value holds the delimiter, a quote or a line break, and
// double embedded quotes, per RFC 4180.
function field(s, delimiter) {
  return s.includes('"') || s.includes(delimiter) || s.includes("\n") || s.includes("\r")
    ? '"' + s.replace(/"/g, '""') + '"'
    : s;
}

function cell(node, delimiter) {
  if (!node || node.t === "null") return "";
  return field(node.t === "string" ? node.v : compact(node), delimiter);
}

export function jsonToCsv(text, { delimiter = ",", header = true } = {}) {
  const { root, duplicates } = parseJson(text.replace(/^\uFEFF/, ""));
  if (root.t !== "array") throw new Error("Top-level JSON must be an array.");
  const items = root.items;
  if (items.length === 0) return { value: "", duplicates };
  const eol = "\r\n";

  if (items[0].t === "array") {
    const bad = items.findIndex((row) => row.t !== "array");
    if (bad !== -1) throw new Error(`Item ${bad + 1} is not an array, but the first item is. Every row must have the same shape.`);
    return {
      value: items.map((row) => row.items.map((v) => cell(v, delimiter)).join(delimiter)).join(eol),
      duplicates,
    };
  }

  // The union of keys, in the order each is first written in the text.
  const columns = new Set();
  const rows = items.map((item) => {
    const row = new Map(item.t === "object" ? item.entries.map((e) => [e.key, e.value]) : []);
    for (const k of row.keys()) columns.add(k);
    return row;
  });
  const keys = [...columns];
  const lines = header ? [keys.map((k) => field(k, delimiter)).join(delimiter)] : [];
  for (const row of rows) lines.push(keys.map((k) => cell(row.get(k), delimiter)).join(delimiter));
  return { value: lines.join(eol), duplicates };
}

// ---- CSV -> JSON ----

// RFC 4180: quoted fields, embedded delimiters and newlines, "" for a quote.
export function parseCsv(text, delimiter) {
  const rows = [];
  let row = [];
  let value = "";
  let inQuotes = false;
  let i = 0;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { value += '"'; i += 2; continue; }
        inQuotes = false;
      } else value += c;
      i++;
      continue;
    }
    if (c === '"') inQuotes = true;
    else if (c === delimiter) { row.push(value); value = ""; }
    else if (c === "\n") { row.push(value); rows.push(row); row = []; value = ""; }
    else if (c !== "\r") value += c;
    i++;
  }
  if (value !== "" || row.length > 0) { row.push(value); rows.push(row); }
  return rows;
}

// The JSON text for one cell. A number is only written as a number when it is
// already a valid JSON literal ("007" and "1,000" are not) and reading it back
// gives the same value; a 20-digit ID would be rounded by whatever parses this
// output, so it stays text, as a leading-zero code does.
function typed(value, note) {
  const t = value.trim();
  if (t === "true" || t === "false") return t;
  if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(t)) {
    if (roundedTo(t) === null) return t;
    note.keptAsText++;
  }
  return JSON.stringify(value);
}

export function csvToJson(text, { delimiter = ",", header = true, typed: useTypes = true } = {}) {
  const rows = parseCsv(text.replace(/^\uFEFF/, ""), delimiter).filter((r) => !(r.length === 1 && r[0] === ""));
  const note = { keptAsText: 0 };
  if (rows.length === 0) return { value: "", repeated: [], ...note };
  const cast = (v) => (useTypes ? typed(v, note) : JSON.stringify(v));
  const block = (open, parts, close, pad) =>
    parts.length ? `${open}\n${parts.map((p) => pad + "  " + p).join(",\n")}\n${pad}${close}` : open + close;

  let items;
  const repeated = new Set();
  if (header) {
    // A Map rather than an object, which would move keys like "2024" to the
    // front and swallow "__proto__". A repeated name keeps its last column.
    const last = new Map();
    rows[0].forEach((k, idx) => {
      if (last.has(k)) repeated.add(k);
      last.set(k, idx);
    });
    items = rows.slice(1).map((r) =>
      block("{", [...last].map(([k, idx]) => `${JSON.stringify(k)}: ${cast(r[idx] === undefined ? "" : r[idx])}`), "}", "  "));
  } else {
    items = rows.map((r) => block("[", r.map(cast), "]", "  "));
  }
  return { value: block("[", items, "]", ""), repeated: [...repeated], ...note };
}
