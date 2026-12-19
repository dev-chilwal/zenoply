"use client";
import { useState, useMemo } from "react";
import OutputBox from "@/components/OutputBox";

import { yamlToObject } from "./yamlParse";

export default function YamlToJson() {
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState(true);

  const result = useMemo(() => {
    if (!input.trim()) return { value: "", error: "" };
    try {
      const obj = yamlToObject(input);
      return { value: JSON.stringify(obj, null, indent ? 2 : 0), error: "" };
    } catch (e) {
      return { value: "", error: e.message || "Could not parse that YAML." };
    }
  }, [input, indent]);

  return (
    <div>
      <label className="field">
        <span className="field-label">YAML to convert</span>
        <textarea
          className="inp mono"
          rows={8}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={"name: Zenoply\ntools:\n  - word counter\n  - json formatter\nlive: true"}
        />
      </label>
      <label className="check-row">
        <input type="checkbox" checked={indent} onChange={(e) => setIndent(e.target.checked)} />
        <span>Pretty-print with 2-space indentation</span>
      </label>
      <p className="muted small">Handles mappings, lists, nested blocks, inline arrays/objects, quoted strings, numbers and booleans. Anchors, tags and block scalars are not supported.</p>
      {result.error ? (
        <p className="error">{result.error}</p>
      ) : (
        <OutputBox value={result.value} downloadName="data.json" mimeType="application/json" />
      )}
    </div>
  );
}
