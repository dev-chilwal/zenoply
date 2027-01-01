"use client";
import { useState, useMemo, useDeferredValue } from "react";
import { textStats, xLength, smsParts, duration, READING_WPM } from "./textStats";

const PACES = [
  { wpm: 110, label: "Slow (110 words a minute)" },
  { wpm: 130, label: "Normal (130 words a minute)" },
  { wpm: 150, label: "Brisk (150 words a minute)" },
];

const fmt = (n) => n.toLocaleString("en-US");
const left = (used, max) =>
  used > max ? `${fmt(used)} / ${fmt(max)}, ${fmt(used - max)} over` : `${fmt(used)} / ${fmt(max)}, ${fmt(max - used)} left`;

export default function WordCounter() {
  const [text, setText] = useState("");
  const [pace, setPace] = useState(130);
  const [limit, setLimit] = useState("");
  const [unit, setUnit] = useState("words");
  // Typing stays smooth in a very long text: the counts catch up just after.
  const counted = useDeferredValue(text);
  const stats = useMemo(() => textStats(counted), [counted]);
  const x = useMemo(() => xLength(counted), [counted]);
  const sms = useMemo(() => smsParts(counted), [counted]);

  const max = Math.floor(Number(limit));
  const limits = [
    ["X post", x, 280],
    ["Instagram caption", stats.chars, 2200],
    ["LinkedIn post", stats.chars, 3000],
    ["Meta description", stats.chars, 160],
  ];

  return (
    <div>
      <label className="field-label" htmlFor="wc-input">Your text</label>
      <textarea
        id="wc-input"
        className="ta"
        rows={8}
        placeholder="Type or paste your text here…"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="stat-grid">
        <Stat label="Words" value={stats.words} />
        <Stat label="Characters" value={stats.chars} />
        <Stat label="No spaces" value={stats.charsNoSpaces} />
        <Stat label="Sentences" value={stats.sentences} />
        <Stat label="Paragraphs" value={stats.paragraphs} />
      </div>

      <div className="field-row" style={{ marginTop: "1.25rem" }}>
        <label className="field">
          <span className="field-label">Speaking pace</span>
          <select className="inp" value={pace} onChange={(e) => setPace(Number(e.target.value))}>
            {PACES.map((p) => <option key={p.wpm} value={p.wpm}>{p.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Your limit (optional)</span>
          <input className="inp" type="number" min={1} inputMode="numeric" placeholder="e.g. 500"
            value={limit} onChange={(e) => setLimit(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Limit counts</span>
          <select className="inp" value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="words">Words</option>
            <option value="chars">Characters</option>
            <option value="charsNoSpaces">Characters, no spaces</option>
          </select>
        </label>
      </div>

      <div className="result-list">
        {max > 0 && <Row label="Your limit" value={left(stats[unit], max)} over={stats[unit] > max} highlight />}
        <Row label="Reading time" value={duration(stats.words, READING_WPM)} />
        <Row label="Speaking time" value={duration(stats.words, pace)} />
      </div>

      <p className="field-label" style={{ marginTop: "1.5rem" }}>Platform limits</p>
      <div className="result-list" style={{ marginTop: 0 }}>
        {limits.map(([label, used, cap]) => (
          <Row key={label} label={label} value={left(used, cap)} over={used > cap} />
        ))}
        <Row
          label="Text message"
          value={`${fmt(sms.units)} / ${fmt(sms.room)}, ${sms.parts === 1 ? "1 message" : `${fmt(sms.parts)} messages`}`}
        />
      </div>
      {sms.odd && (
        <p className="muted small">
          &ldquo;{sms.odd}&rdquo; is not in the basic text message alphabet, so each message holds 70
          characters instead of 160.
        </p>
      )}
      <p className="muted small">X counts a link as 23 characters, and an emoji as 2.</p>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat-num">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

function Row({ label, value, over, highlight }) {
  return (
    <div className={highlight ? "result-row result-row-hl" : "result-row"}>
      <span className="result-label">{label}</span>
      <span className="result-val" style={{ wordBreak: "normal", ...(over ? { color: "var(--error)" } : null) }}>{value}</span>
    </div>
  );
}
