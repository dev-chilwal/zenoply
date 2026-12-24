"use client";
import { useState, useMemo } from "react";
import OutputBox from "@/components/OutputBox";
import { jsonToCsv } from "@/components/tools/csvJson";

export default function JsonToCsv() {
  const [input, setInput] = useState("");
  const [delimiter, setDelimiter] = useState(",");
  const [header, setHeader] = useState(true);

  const result = useMemo(() => {
    if (!input.trim()) return { value: "", error: "" };
    try {
      return { ...jsonToCsv(input, { delimiter, header }), error: "" };
    } catch (e) {
      return { value: "", error: e.message || "Invalid JSON." };
    }
  }, [input, delimiter, header]);

  return (
    <div>
      <label className="field">
        <span className="field-label">JSON input (an array of objects or arrays)</span>
        <textarea
          className="ta mono"
          rows={6}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'[\n  {"name": "Ada", "age": 36},\n  {"name": "Grace", "age": 40}\n]'}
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
        Include a header row of column names
      </label>

      {result.error ? (
        <p className="error">{result.error}</p>
      ) : (
        <>
          {result.duplicates > 0 && (
            <p className="muted small">
              {result.duplicates === 1 ? "One key is" : `${result.duplicates} keys are`} repeated within the same object. The last value was used.
            </p>
          )}
          <OutputBox value={result.value} downloadName="data.csv" mimeType="text/csv" />
        </>
      )}
    </div>
  );
}
