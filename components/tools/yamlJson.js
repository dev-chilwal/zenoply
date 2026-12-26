// YAML to JSON, written out from the parsed YAML tree rather than through
// JavaScript values. `JSON.stringify(YAML.parse(text))` edits the data on the
// way: a 20-digit ID is rounded, 1.50 becomes 1.5, keys that look like integers
// move to the front and .inf turns into null. Here every number is copied from
// the YAML text and keys stay in the order they were written.
//
// The parser is the `yaml` package. It is passed in, not imported, because
// every tool page shares one bundle and only this tool should download it.
import { roundedTo } from "./jsonFormat.js";

const JSON_NUMBER = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/;

// Aliases let a few lines of YAML expand to gigabytes of JSON.
const MAX_ALIASED_VALUES = 500000;

// Plainer wording for the errors people hit most.
const EXPLAIN = {
  BLOCK_AS_IMPLICIT_KEY:
    "Found a second 'key:' where a value should be. Put the value in quotes if it contains a colon followed by a space, or check the indentation",
  TAB_AS_INDENT: "Tabs cannot be used for indentation in YAML; use spaces",
};

const at = ({ line, col }) => ` (line ${line}, column ${col})`;

function parserError(e) {
  const pos = e.linePos?.[0];
  const text = EXPLAIN[e.code] || e.message.split("\n")[0]
    .replace(/ at line \d+, column \d+:?$/, "")
    .replace(/^Missing closing (['"])quote$/, "This quoted text is missing its closing $1");
  return new Error(text + (pos ? at(pos) : ""));
}

// A YAML number as a JSON literal with the same digits: +5, 007, .5, 5. and
// 0x1F are fine in YAML but not in JSON.
function jsonNumber(source, value) {
  const s = source.trim();
  if (JSON_NUMBER.test(s) && Number(s) === value) return s;
  if (/^0[xo][0-9a-f]+$/i.test(s)) return BigInt(s.toLowerCase()).toString();
  const fixed = s
    .replace(/^\+/, "")
    .replace(/^(-?)0+(?=[0-9])/, "$1")
    .replace(/^(-?)\./, "$10.")
    .replace(/\.(?=$|[eE])/, "");
  if (JSON_NUMBER.test(fixed) && Number(fixed) === value) return fixed;
  return String(value); // YAML 1.1 forms such as 1_000 and 1:30
}

export function yamlToJson(YAML, source, indent = 2) {
  const { isAlias, isMap, isSeq, isScalar } = YAML;
  const lines = new YAML.LineCounter();
  // uniqueKeys compares every pair of keys, which takes seconds on a long file;
  // entries() below rejects repeats with a Set instead.
  const parsed = YAML.parseAllDocuments(source, {
    merge: true, resolveKnownTags: false, uniqueKeys: false, lineCounter: lines,
  });
  const all = Array.isArray(parsed) ? parsed : [];

  for (const doc of all) if (doc.errors.length) throw parserError(doc.errors[0]);

  // Comment-only documents, such as the ones Helm prints, hold no value.
  const isEmpty = (doc) =>
    !doc.contents || (isScalar(doc.contents) && doc.contents.value === null && !doc.contents.source);
  const docs = all.filter((doc) => !isEmpty(doc));

  const notes = { documents: docs.length, tags: [], rounded: 0, firstRounded: null, special: 0 };
  const tags = new Set();
  for (const doc of docs) {
    for (const w of doc.warnings) {
      const tag = w.code === "TAG_RESOLVE_FAILED" && /^Unresolved tag: (\S+)/.exec(w.message);
      if (tag) tags.add(tag[1].replace(/^tag:yaml\.org,2002:/, "!!"));
    }
  }
  notes.tags = [...tags];

  const where = (node) => {
    const offset = node?.range?.[0];
    return offset === undefined ? "" : at(lines.linePos(offset));
  };
  const fail = (message, node) => { throw new Error(message + where(node)); };

  const targets = new Map(); // alias node -> the node it points to
  const active = new Set(); // aliased nodes being written, to catch loops
  let aliased = 0;

  // An alias means the most recent anchor of that name above it.
  function linkAliases(doc) {
    const anchors = new Map();
    YAML.visit(doc, {
      Node(_, node) {
        if (isAlias(node)) {
          if (!anchors.has(node.source)) fail(`Alias *${node.source} has no matching &${node.source} above it`, node);
          targets.set(node, anchors.get(node.source));
        } else if (node.anchor) anchors.set(node.anchor, node);
      },
    });
  }

  function follow(node) {
    while (isAlias(node)) node = targets.get(node);
    return node;
  }

  function keyText(node) {
    const key = follow(node);
    if (key === null) return "";
    if (!isScalar(key)) {
      fail("A key here is itself a map or a list, which JSON cannot hold. If this is a template placeholder like {{ name }}, put it in quotes", key);
    }
    return typeof key.value === "string" ? key.value : key.source ?? String(key.value);
  }

  const isMerge = (key) => isScalar(key) && key.type === "PLAIN" && key.source === "<<";

  // A mapping as key -> value node, with << merges applied: the mapping's own
  // keys win over merged ones, and earlier merge sources win over later ones.
  function entries(map, open = new Set()) {
    if (open.has(map)) fail("This mapping merges itself", map);
    open.add(map);
    const out = new Map();
    const own = new Set();
    for (const { key, value } of map.items) {
      if (isMerge(key)) {
        const from = follow(value);
        for (const item of isSeq(from) ? from.items : [from]) {
          const base = follow(item);
          if (!isMap(base)) fail("<< can only merge a mapping or a list of mappings", key);
          for (const [k, v] of entries(base, open)) {
            if (++aliased > MAX_ALIASED_VALUES) fail("The aliases in this file expand to too much data to convert here", key);
            if (!out.has(k)) out.set(k, v);
          }
        }
        continue;
      }
      const name = keyText(key);
      if (own.has(name)) fail(`The key "${name}" appears twice in one mapping`, key);
      own.add(name);
      out.set(name, value);
    }
    open.delete(map);
    return out;
  }

  const out = [];
  const newline = indent > 0 ? (depth) => out.push("\n" + " ".repeat(indent * depth)) : () => {};
  const colon = indent > 0 ? ": " : ":";

  function scalar(node) {
    const { value, source: raw } = node;
    if (typeof value === "number") {
      if (Number.isNaN(value) || (!Number.isFinite(value) && /inf/i.test(raw || ""))) {
        notes.special++;
        return JSON.stringify(raw);
      }
      const literal = jsonNumber(raw ?? String(value), value);
      if (literal.length > 15 || /[eE]/.test(literal)) {
        const becomes = roundedTo(literal);
        if (becomes !== null) {
          notes.rounded++;
          notes.firstRounded ||= { raw: literal, becomes, line: lines.linePos(node.range[0]).line };
        }
      }
      return literal;
    }
    if (value === null || typeof value === "boolean") return String(value);
    // Anything else (a YAML 1.1 date) has no JSON type, so its text is kept.
    return JSON.stringify(typeof value === "string" ? value : raw ?? String(value));
  }

  function write(node, depth, inAlias) {
    if (isAlias(node)) {
      const target = follow(node);
      if (active.has(target)) fail(`Alias *${node.source} points back to a block that contains it`, node);
      write(target, depth, true);
      return;
    }
    if (inAlias && ++aliased > MAX_ALIASED_VALUES) fail("The aliases in this file expand to too much data to convert here", node);
    if (node === null || node === undefined) { out.push("null"); return; }
    if (isScalar(node)) { out.push(scalar(node)); return; }

    active.add(node);
    const map = isMap(node);
    const items = map ? [...entries(node)] : node.items;
    out.push(map ? "{" : "[");
    items.forEach((item, i) => {
      if (i > 0) out.push(",");
      newline(depth + 1);
      if (map) out.push(JSON.stringify(item[0]), colon);
      write(map ? item[1] : item, depth + 1, inAlias);
    });
    if (items.length > 0) newline(depth);
    out.push(map ? "}" : "]");
    active.delete(node);
  }

  docs.forEach(linkAliases);
  if (docs.length === 0) out.push("null");
  else if (docs.length === 1) write(docs[0].contents, 0, false);
  else {
    // Several documents in one file become one JSON array.
    out.push("[");
    docs.forEach((doc, i) => {
      if (i > 0) out.push(",");
      newline(1);
      write(doc.contents, 1, false);
    });
    newline(0);
    out.push("]");
  }
  return { value: out.join(""), ...notes };
}
