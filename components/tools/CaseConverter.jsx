"use client";
import { useState, useMemo, useDeferredValue } from "react";
import { Segmented } from "@/components/calc/Calc";
import {
  TITLE_STYLES, titleCase, titleNotes, capitalizeWords, sentenceCase,
  camelCase, pascalCase, snakeCase, kebabCase, constantCase,
} from "./textCase";

const STYLE_OPTIONS = Object.entries(TITLE_STYLES).map(([value, s]) => ({ value, label: s.label }));

// Notes about single words help with a headline. On a page of text they are noise.
const NOTES_MAX_WORDS = 30;

export default function CaseConverter() {
  const [input, setInput] = useState("");
  // Typing stays smooth in a very long text: the results catch up just after.
  const text = useDeferredValue(input);
  const [style, setStyle] = useState("ap");
  const [keep, setKeep] = useState(true);
  const [copied, setCopied] = useState("");
  const copy = (val, key) => { navigator.clipboard?.writeText(val); setCopied(key); setTimeout(() => setCopied(""), 1200); };

  const writing = useMemo(() => [
    [`Title Case (${TITLE_STYLES[style].label})`, titleCase(text, style, keep)],
    ["Sentence case", sentenceCase(text, keep)],
    ["Capitalize Each Word", capitalizeWords(text, keep)],
    ["UPPERCASE", text.toUpperCase()],
    ["lowercase", text.toLowerCase()],
  ], [text, style, keep]);
  const code = useMemo(() => [
    ["camelCase", camelCase(text)],
    ["PascalCase", pascalCase(text)],
    ["snake_case", snakeCase(text)],
    ["kebab-case", kebabCase(text)],
    ["CONSTANT_CASE", constantCase(text)],
  ], [text]);
  const notes = useMemo(() => {
    const t = text.trim();
    return t && t.split(/\s+/).length <= NOTES_MAX_WORDS ? titleNotes(t, style) : [];
  }, [text, style]);

  const row = ([name, out], i, list) => (
    <div key={i} className={list === writing && i === 0 ? "result-row result-row-hl" : "result-row"} style={{ flexWrap: "wrap" }}>
      <span className="result-label" style={{ flex: "0 0 10.5rem" }}>{name}</span>
      <span
        className="result-val"
        style={{ flex: "1 1 12rem", minWidth: 0, whiteSpace: "pre-wrap", wordBreak: "normal", overflowWrap: "anywhere" }}
      >
        {out || <span className="muted">—</span>}
      </span>
      <button className="btn-sm" disabled={!out} aria-label={`Copy ${name}`} onClick={() => copy(out, name)}>
        {copied === name ? "Copied" : "Copy"}
      </button>
    </div>
  );

  return (
    <div>
      <label className="field-label" htmlFor="cc-input">Your text</label>
      <textarea id="cc-input" className="ta" rows={5} placeholder="Type or paste a title or any text…" value={input} onChange={(e) => setInput(e.target.value)} />

      <p className="field-label" style={{ marginTop: "1rem" }}>Title style</p>
      <Segmented ariaLabel="Title style" value={style} onChange={setStyle} options={STYLE_OPTIONS} />
      <label className="check-row">
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
        <span>Keep capitals in words like NASA and iPhone</span>
      </label>

      <div className="result-list">{writing.map(row)}</div>
      {notes.length > 0 && (
        <div className="muted small" style={{ marginTop: ".75rem" }}>
          Worth checking in your title:
          <ul style={{ margin: ".25rem 0 0", paddingLeft: "1.25rem" }}>
            {notes.map((n) => (
              <li key={n.advice}><strong>{n.words.join(", ")}</strong>: {n.advice}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="field-label" style={{ marginTop: "1.5rem" }}>For code and file names</p>
      <div className="result-list" style={{ marginTop: 0 }}>{code.map(row)}</div>
    </div>
  );
}
