"use client";
import { useState, useMemo, useEffect } from "react";
import OutputBox from "@/components/OutputBox";
import { yamlToJson } from "@/components/tools/yamlJson";

let yamlPromise = null;
const loadYaml = () =>
  (yamlPromise ||= import("yaml").catch((e) => {
    yamlPromise = null; // let the next edit try again
    throw e;
  }));

function notesFor({ documents, tags, rounded, firstRounded, special }) {
  const notes = [];
  if (documents > 1) {
    notes.push(`This file holds ${documents} YAML documents separated by ---. They are listed in one JSON array, in order.`);
  }
  if (tags.length > 0) {
    notes.push(`JSON has no tags, so ${tags.join(", ")} ${tags.length === 1 ? "was" : "were"} dropped and only the value after it was kept.`);
  }
  if (firstRounded) {
    notes.push(
      `${rounded === 1 ? "One number" : `${rounded} numbers`} cannot be held exactly in JavaScript. ` +
      `Every digit is kept here, but JSON.parse would turn ${firstRounded.raw} (line ${firstRounded.line} of your YAML) into ${firstRounded.becomes}. ` +
      "If it is an ID, put it in quotes in the YAML."
    );
  }
  if (special > 0) notes.push("JSON has no infinity or not-a-number, so .inf and .nan are written as text.");
  return notes;
}

export default function YamlToJson() {
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState(true);
  const [yaml, setYaml] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const hasInput = input.trim() !== "";

  useEffect(() => {
    if (!hasInput || yaml) return;
    let live = true;
    loadYaml().then(
      (lib) => { if (live) { setYaml(lib); setLoadFailed(false); } },
      () => { if (live) setLoadFailed(true); }
    );
    return () => { live = false; };
  }, [input, hasInput, yaml]);

  const result = useMemo(() => {
    if (!hasInput || !yaml) return { value: "", error: "", notes: [] };
    try {
      const converted = yamlToJson(yaml, input, indent ? 2 : 0);
      return { value: converted.value, error: "", notes: notesFor(converted) };
    } catch (e) {
      return { value: "", error: e.message || "Could not parse that YAML.", notes: [] };
    }
  }, [input, hasInput, indent, yaml]);

  return (
    <div>
      <label className="field">
        <span className="field-label">YAML to convert</span>
        <textarea
          className="ta mono"
          rows={8}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={"name: Zenoply\ntools:\n  - word counter\n  - json formatter\nscript: |\n  npm ci\n  npm test"}
        />
      </label>
      <label className="check-row">
        <input type="checkbox" checked={indent} onChange={(e) => setIndent(e.target.checked)} />
        <span>Pretty-print with 2-space indentation</span>
      </label>
      <p className="muted small">
        Handles multi-line text (| and &gt;), anchors and aliases, merge keys and files with several
        documents. Numbers keep their exact digits. Comments are left out, because JSON has none.
      </p>
      {hasInput && !yaml && (loadFailed
        ? <p className="error">The YAML parser could not be loaded. Check your connection and edit the text to try again.</p>
        : <p className="muted small">Loading the YAML parser…</p>)}
      {result.error ? (
        <p className="error" style={{ overflowWrap: "anywhere" }}>{result.error}</p>
      ) : (
        <>
          {result.notes.map((n) => <p className="muted small" key={n} style={{ overflowWrap: "anywhere" }}>{n}</p>)}
          <OutputBox value={result.value} downloadName="data.json" mimeType="application/json" />
        </>
      )}
    </div>
  );
}
