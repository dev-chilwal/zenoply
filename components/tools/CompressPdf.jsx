"use client";
import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import PdfDropzone, { fmtBytes, downloadBytes } from "./PdfDropzone";
import { loadPdfjs, renderPage } from "./pdfjs";
import { Segmented } from "@/components/calc/Calc";

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

const LEVELS = {
  high: { label: "Smaller file", quality: 0.5, scale: 1.3 },
  medium: { label: "Balanced", quality: 0.7, scale: 1.5 },
  low: { label: "Better quality", quality: 0.85, scale: 2 },
};

export default function CompressPdf() {
  const [file, setFile] = useState(null);
  const [level, setLevel] = useState("medium");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const onFiles = (incoming) => {
    setError("");
    setResult(null);
    const f = incoming[0];
    if (f) setFile(f);
  };

  const compress = async () => {
    setError("");
    setResult(null);
    if (!file) return;
    setBusy(true);
    setProgress("");
    try {
      const { quality, scale } = LEVELS[level];
      const pdfjs = await loadPdfjs();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const src = await pdfjs.getDocument({ data: bytes }).promise;
      const out = await PDFDocument.create();
      for (let n = 1; n <= src.numPages; n++) {
        setProgress(`Compressing page ${n} of ${src.numPages}…`);
        const page = await src.getPage(n);
        const viewport = page.getViewport({ scale });
        // The page's own size in points. The render scale only decides how many
        // pixels the image has; it must not leak into the page box, or an A4 page
        // comes out 1.5x too big.
        const size = page.getViewport({ scale: 1 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await renderPage(page, { canvasContext: ctx, viewport });
        const blob = await canvasToBlob(canvas, "image/jpeg", quality);
        const jpgBytes = new Uint8Array(await blob.arrayBuffer());
        const img = await out.embedJpg(jpgBytes);
        const pdfPage = out.addPage([size.width, size.height]);
        pdfPage.drawImage(img, { x: 0, y: 0, width: size.width, height: size.height });
      }
      const compressed = await out.save();
      const newSize = compressed.byteLength;
      // A rebuilt text PDF is often bigger than the original and has lost its
      // selectable text, so there is nothing worth handing over.
      if (newSize < file.size) downloadBytes(compressed, "compressed.pdf");
      setResult({ before: file.size, after: newSize });
      setProgress("");
    } catch (err) {
      setError(
        err?.name === "PdfRenderTimeoutError"
          ? "This PDF is taking too long to render. Try a smaller file."
          : "Couldn't compress this PDF. It may be corrupted or password-protected."
      );
      setProgress("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PdfDropzone onFiles={onFiles} multiple={false} hint="Choose a PDF. Works best on scanned or image-heavy documents." />
      {file && (
        <>
          <p className="muted small">{file.name} — {fmtBytes(file.size)}</p>
          <Segmented ariaLabel="Compression level" value={level} onChange={setLevel}
            options={Object.entries(LEVELS).map(([key, v]) => ({ value: key, label: v.label }))} />
          <p className="muted small">
            Pages are re-rendered as compressed images, so selectable text becomes part of the picture. Best for scans
            and image-heavy PDFs rather than plain text documents.
          </p>
          <div className="btn-row">
            <button className="btn" onClick={compress} disabled={busy}>
              {busy ? "Compressing…" : "Compress PDF"}
            </button>
          </div>
          {progress && <p className="muted small">{progress}</p>}
          {result && (
            <div className="result-list">
              <div className="result-row">
                <span className="result-label">Before</span>
                <code className="result-val">{fmtBytes(result.before)}</code>
              </div>
              <div className="result-row">
                <span className="result-label">After</span>
                <code className="result-val">{fmtBytes(result.after)}</code>
              </div>
              <div className="result-row result-row-hl">
                <span className="result-label">Saved</span>
                <code className="result-val">
                  {result.after < result.before
                    ? `${Math.round((1 - result.after / result.before) * 100)}% smaller`
                    : "Nothing, so no file was downloaded"}
                </code>
              </div>
            </div>
          )}
          {result && result.after >= result.before && (
            <p className="muted small">
              This PDF is already compact: turning its pages into images would not make it smaller. Keep your original,
              or try a stronger level.
            </p>
          )}
        </>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
