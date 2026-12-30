"use client";
import { useState } from "react";
import PdfDropzone, { fmtBytes, downloadBytes } from "./PdfDropzone";
import { imagesToPdf } from "./imagesToPdf";
import { Segmented } from "@/components/calc/Calc";

// Read one file at a time, so a long list is not held in memory twice.
async function* readFiles(files) {
  for (const file of files) {
    yield { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
  }
}

export default function JpgToPdf() {
  const [files, setFiles] = useState([]);
  const [size, setSize] = useState("a4"); // "a4" | "letter" | "image" (page matches image)
  const [turn, setTurn] = useState("auto"); // "auto" | "portrait" | "landscape"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const addFiles = (incoming) => {
    setError("");
    const imgs = incoming.filter((f) => f.type === "image/jpeg" || f.type === "image/png" || /\.(jpe?g|png)$/i.test(f.name));
    if (!imgs.length) {
      setError("Choose JPG or PNG images.");
      return;
    }
    setFiles((prev) => [...prev, ...imgs]);
  };

  const move = (i, dir) => {
    setFiles((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };
  const remove = (i) => {
    setError("");
    setFiles((prev) => prev.filter((_, idx) => idx !== i));
  };

  const build = async () => {
    setError("");
    if (!files.length) {
      setError("Add at least one image.");
      return;
    }
    setBusy(true);
    try {
      const result = await imagesToPdf(readFiles(files), { size, turn });
      downloadBytes(result, "images.pdf");
    } catch (err) {
      setError(
        err?.name === "ImageReadError"
          ? `Couldn't read ${err.file}. ${err.format === "jpeg" || err.format === "png" ? "The file may be damaged" : "It isn't really a JPG or PNG, whatever its name says"}. Remove it from the list and try again.`
          : "Couldn't build the PDF. Try again with fewer or smaller images."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PdfDropzone
        onFiles={addFiles}
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        multiple
        label="Drop JPG or PNG images here, or click to choose"
        hint="Each image becomes a page, in the order shown below."
      />
      {files.length > 0 && (
        <ul className="file-list">
          {files.map((f, i) => (
            <li className="file-item" key={i}>
              <span className="file-name">{f.name}</span>
              <span className="file-meta">{fmtBytes(f.size)}</span>
              <span className="file-ctrl">
                <button className="btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">Up</button>
                <button className="btn-sm" onClick={() => move(i, 1)} disabled={i === files.length - 1} aria-label="Move down">Down</button>
                <button className="btn-sm" onClick={() => remove(i)} aria-label="Remove">Remove</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div>
        <Segmented ariaLabel="Page size" value={size} onChange={setSize}
          options={[
            { value: "a4", label: "Fit to A4" },
            { value: "letter", label: "Fit to US Letter" },
            { value: "image", label: "Page matches image" },
          ]} />
      </div>
      {size !== "image" && (
        <Segmented ariaLabel="Page orientation" value={turn} onChange={setTurn}
          options={[
            { value: "auto", label: "Auto" },
            { value: "portrait", label: "Portrait" },
            { value: "landscape", label: "Landscape" },
          ]} />
      )}
      <p className="muted small">
        {size === "image"
          ? "Each page is the size of its image, with no margin."
          : turn === "auto"
            ? "Wide images get a landscape page and tall ones a portrait page."
            : `Every page is ${turn}.`}
        {" "}Photos are turned upright, and location data is left out of the PDF.
      </p>
      {error && <p className="error">{error}</p>}
      <div className="btn-row">
        <button className="btn" onClick={build} disabled={busy || !files.length}>
          {busy ? "Building…" : "Create PDF"}
        </button>
        {files.length > 0 && (
          <button className="btn btn-ghost" onClick={() => setFiles([])} disabled={busy}>Clear all</button>
        )}
      </div>
    </div>
  );
}
