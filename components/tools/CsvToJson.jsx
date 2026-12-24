"use client";
import { useState, useMemo } from "react";
import OutputBox from "@/components/OutputBox";
import { csvToJson } from "@/components/tools/csvJson";

export default function CsvToJson() {
  const [input, setInput] = useState("");
  const [delimiter, setDelimiter] = useState(",");
  const [header, setHeader] = useState(true);
  const [typed, setTyped] = useState(true);

  const result = useMemo(() => {
    if (!input.trim()) return { value: "", error: false };
    try {
      return csvToJson(input, { delimiter, header, typed });
    } catch {
      return { value: "", error: true };
    }
  }, [input, delimiter, header, typed]);

  return (
    <div>
      <label className="field">
        <span className="field-label">CSV input</span>
        <textarea
          className="ta mono"
          rows={6}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={"name,age,active\nAda,36,true\nGrace,40,false"}
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span className="field-label">Delimiter</span>
          <select className="inp" value={delimiter} onChange={(e) => setDelimiter(e.target.value)}>
            <option value=",">Comma ,</option>
            <option value=";">Semicolon ;</option>
            <option value={"\t"}>Tab</option>
            <option value="|">Pipe |</option>
          </select>
        </label>
      </div>

      <label className="check-row">
        <input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} />
        First row is a header (use as object keys)
      </label>
      <label className="check-row">
        <input type="checkbox" checked={typed} onChange={(e) => setTyped(e.target.checked)} />
        Convert numbers and true/false to typed values
      </label>

      {result.error ? (
        <p className="error">Could not parse that CSV. Check for unbalanced quotes.</p>
      ) : (
        <>
          {result.keptAsText > 0 && (
            <p className="muted small">
              {result.keptAsText === 1 ? "One number was" : `${result.keptAsText} numbers were`} kept as text because
              JavaScript would round {result.keptAsText === 1 ? "it" : "them"}.
            </p>
          )}
          {result.repeated?.length > 0 && (
            <p className="muted small" style={{ overflowWrap: "anywhere" }}>
              Repeated column {result.repeated.length === 1 ? "name" : "names"}: {result.repeated.map((k) => k || "(blank)").join(", ")}.
              A JSON object needs unique keys, so only the last column of each name is kept. Rename the others to keep them.
            </p>
          )}
          <OutputBox value={result.value} downloadName="data.json" mimeType="application/json" />
        </>
      )}
    </div>
  );
}
