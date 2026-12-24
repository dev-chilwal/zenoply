"use client";
import { useState } from "react";
import OutputBox from "@/components/OutputBox";
import { formatJson } from "@/components/tools/jsonFormat";

export default function JsonFormatter() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [notes, setNotes] = useState([]);

  const format = (indent) => {
    setError("");
    setNotes([]);
    if (!input.trim()) { setOutput(""); return; }
    try {
      const { value, duplicates, rounded, firstRounded } = formatJson(input, indent);
      const found = [];
      if (firstRounded) {
        found.push(
          `${rounded === 1 ? "One number" : `${rounded} numbers`} cannot be held exactly in JavaScript. ` +
          `Every digit is unchanged here, but JSON.parse would turn ${firstRounded.raw} (line ${firstRounded.line} of your input) into ${firstRounded.becomes}. ` +
          "If it is an ID, send it as a string."
        );
      }
      if (duplicates > 0) {
        found.push(
          `${duplicates === 1 ? "One key is" : `${duplicates} keys are`} repeated within the same object. ` +
          "Both copies are kept here, but most parsers use only the last."
        );
      }
      setOutput(value);
      setNotes(found);
    } catch (e) {
      setOutput("");
      setError(e.message);
    }
  };

  return (
    <div>
      <label className="field-label" htmlFor="json-input">JSON input</label>
      <textarea
        id="json-input"
        className="ta mono"
        rows={7}
        placeholder='Paste JSON here, e.g. {"name":"zenoply","tools":12}'
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <div className="btn-row">
        <button className="btn" onClick={() => format(2)}>Beautify (2 spaces)</button>
        <button className="btn" onClick={() => format(4)}>Beautify (4 spaces)</button>
        <button className="btn" onClick={() => format(0)}>Minify</button>
      </div>
      {error && <p className="error">Invalid JSON: {error}</p>}
      {notes.map((n) => <p className="muted small" key={n} style={{ overflowWrap: "anywhere" }}>{n}</p>)}
      <OutputBox value={output} downloadName="formatted.json" mimeType="application/json" />
    </div>
  );
}
