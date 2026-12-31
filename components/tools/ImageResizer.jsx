"use client";
import { useState, useRef, useEffect } from "react";
import ImageDropzone, { fmtBytes } from "./ImageDropzone";
import { Segmented } from "@/components/calc/Calc";
import {
  PRESET_GROUPS, PRINT_DPI, findPreset, presetSize, heightFor, widthFor, sameShape, planResize, enlargement, setDpi,
} from "./imageResize";

const FORMATS = [
  { value: "image/jpeg", label: "JPG", ext: "jpg" },
  { value: "image/png", label: "PNG", ext: "png" },
  { value: "image/webp", label: "WebP", ext: "webp" },
];

const MODES = [
  { value: "crop", label: "Crop to fill" },
  { value: "fit", label: "Fit with bars" },
  { value: "stretch", label: "Stretch" },
];

// Past this a browser either refuses the canvas or hands back a blank one.
const MAX_AREA = 40e6;
const MAX_SIDE = 16384;
const PREVIEW_MAX = 900; // longest preview side, in canvas pixels

const toPx = (v) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 1 ? n : 0;
};

export default function ImageResizer() {
  const imgRef = useRef(null);
  const previewRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [baseName, setBaseName] = useState("image");
  const [nat, setNat] = useState({ w: 0, h: 0 });
  // Kept as typed, so a box can be emptied while entering a new number.
  const [size, setSize] = useState({ w: "", h: "" });
  const [lock, setLock] = useState(true);
  const [presetId, setPresetId] = useState("");
  const [mode, setMode] = useState("crop");
  const [focus, setFocus] = useState(50);
  const [bg, setBg] = useState("white"); // white | black | transparent | custom
  const [bgColor, setBgColor] = useState("#f4efe6");
  const [format, setFormat] = useState("image/png");
  const [status, setStatus] = useState({ error: "", saved: "" });

  const [busy, setBusy] = useState(false); // a big PNG can take seconds to encode

  const clearStatus = () => setStatus({ error: "", saved: "" });

  const onImage = (img, file) => {
    imgRef.current = img;
    const n = { w: img.naturalWidth, h: img.naturalHeight };
    setNat(n);
    setBaseName((file?.name || "image").replace(/\.[^.]+$/, ""));
    setSize(n);
    setLock(true);
    setPresetId("");
    setFocus(50);
    // Keep the format that came in: a photo saved as PNG is several times bigger.
    setFormat(FORMATS.some((f) => f.value === file?.type) ? file.type : "image/png");
    clearStatus();
    setReady(true);
  };

  const typeWidth = (v) => {
    setPresetId("");
    clearStatus();
    setSize((s) => ({ w: v, h: lock ? (toPx(v) ? heightFor(toPx(v), nat) : "") : s.h }));
  };
  const typeHeight = (v) => {
    setPresetId("");
    clearStatus();
    setSize((s) => ({ h: v, w: lock ? (toPx(v) ? widthFor(toPx(v), nat) : "") : s.w }));
  };
  const toggleLock = (on) => {
    setLock(on);
    if (!on) return;
    setPresetId("");
    clearStatus();
    setSize((s) => (toPx(s.w) ? { w: s.w, h: heightFor(toPx(s.w), nat) } : nat));
  };
  const scaleTo = (pct) => {
    setLock(true);
    setPresetId("");
    clearStatus();
    const w = Math.max(1, Math.round((nat.w * pct) / 100));
    setSize({ w, h: heightFor(w, nat) });
  };
  const choosePreset = (id) => {
    setPresetId(id);
    clearStatus();
    const p = findPreset(id);
    if (!p) return;
    setLock(false);
    setSize(presetSize(p, nat));
  };

  const out = { w: toPx(size.w), h: toPx(size.h) };
  const valid = ready && out.w > 0 && out.h > 0;
  const tooBig = valid && (out.w * out.h > MAX_AREA || Math.max(out.w, out.h) > MAX_SIDE);
  const usable = valid && !tooBig;
  const differs = usable && !sameShape(nat, out);
  const plan = usable ? planResize(nat, out, mode, focus / 100) : null;
  const grow = plan ? enlargement(plan) : 1;
  const isPrint = !!findPreset(presetId)?.print;
  const fmt = FORMATS.find((f) => f.value === format);
  const isJpg = format === "image/jpeg";
  const effBg = isJpg && bg === "transparent" ? "white" : bg;
  const barFill = effBg === "transparent" ? null : effBg === "custom" ? bgColor : effBg;
  // Bars take the chosen colour. Elsewhere only JPG needs a fill, because it
  // cannot store transparency.
  const fill = differs && mode === "fit" ? barFill : isJpg ? "white" : null;
  const trimsWidth = plan ? plan.sw < nat.w : false;
  const lost = plan ? Math.round((1 - (plan.sw * plan.sh) / (nat.w * nat.h)) * 100) : 0;

  const paint = (canvas, scale) => {
    canvas.width = Math.max(1, Math.round(out.w * scale));
    canvas.height = Math.max(1, Math.round(out.h * scale));
    const ctx = canvas.getContext("2d");
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingQuality = "high";
    const kx = canvas.width / out.w;
    const ky = canvas.height / out.h;
    ctx.drawImage(
      imgRef.current,
      plan.sx, plan.sy, plan.sw, plan.sh,
      plan.dx * kx, plan.dy * ky, plan.dw * kx, plan.dh * ky
    );
  };

  // The preview is the export at reduced scale, so it shows the real crop and bars.
  useEffect(() => {
    if (!usable || !previewRef.current || !imgRef.current) return;
    paint(previewRef.current, Math.min(1, PREVIEW_MAX / Math.max(out.w, out.h)));
  });

  const download = () => {
    if (!usable || busy || !imgRef.current) return;
    setBusy(true);
    clearStatus();
    const canvas = document.createElement("canvas");
    paint(canvas, 1);
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          setBusy(false);
          setStatus({ saved: "", error: "Your browser ran out of memory for a picture this big. Try a smaller size." });
          return;
        }
        // Safari cannot write WebP and quietly returns a PNG; name it for what it is.
        const real = FORMATS.find((f) => f.value === blob.type) || fmt;
        let file = blob;
        if (isPrint) file = new Blob([setDpi(new Uint8Array(await blob.arrayBuffer()), PRINT_DPI)], { type: blob.type });
        const name = `${baseName}-${out.w}x${out.h}.${real.ext}`;
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setBusy(false);
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        setStatus({
          error: "",
          saved:
            `Saved ${name} (${fmtBytes(file.size)}).` +
            (real === fmt ? "" : ` This browser cannot save ${fmt.label}, so the file is a ${real.label}.`),
        });
      },
      format,
      format === "image/png" ? undefined : 0.92
    );
  };

  return (
    <div>
      <ImageDropzone onImage={onImage} />
      {ready && (
        <>
          <p className="muted small">Original: {nat.w}×{nat.h}px</p>
          <label className="field">
            <span className="field-label">Preset size</span>
            <select className="inp" value={presetId} onChange={(e) => choosePreset(e.target.value)}>
              <option value="">Custom size</option>
              {PRESET_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.items.map((p) => {
                    const s = presetSize(p, nat);
                    return <option key={p.id} value={p.id}>{p.label} ({s.w}×{s.h})</option>;
                  })}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="field-row">
            <label className="field">
              <span className="field-label">Width (px)</span>
              <input className="inp" type="number" min={1} value={size.w} onChange={(e) => typeWidth(e.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Height (px)</span>
              <input className="inp" type="number" min={1} value={size.h} onChange={(e) => typeHeight(e.target.value)} />
            </label>
          </div>
          <label className="check-row">
            <input type="checkbox" checked={lock} onChange={(e) => toggleLock(e.target.checked)} />
            <span>Lock aspect ratio</span>
          </label>
          <div className="chip-row" style={{ marginBottom: "1rem" }}>
            {[25, 50, 75].map((p) => (
              <button key={p} type="button" className="btn btn-ghost btn-sm" onClick={() => scaleTo(p)}>{p}%</button>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => scaleTo(100)}>Original size</button>
          </div>

          {!valid && <p className="error">Enter a width and height of at least 1 pixel.</p>}
          {tooBig && (
            <p className="error">
              {out.w}×{out.h}px is more than browsers can draw reliably. Stay under 40 million pixels in total and {MAX_SIDE} pixels on each side.
            </p>
          )}

          {differs && (
            <>
              <p className="muted small">This size has a different shape from your picture. Choose how to fill it:</p>
              <Segmented ariaLabel="How to fill the new shape" value={mode} onChange={(m) => { setMode(m); clearStatus(); }} options={MODES} />
              {mode === "crop" && (
                <label className="field" style={{ marginTop: ".85rem" }}>
                  <span className="field-label">
                    Part to keep: {focus === 50 ? "center" : focus < 50 ? (trimsWidth ? "more of the left" : "more of the top") : trimsWidth ? "more of the right" : "more of the bottom"}
                  </span>
                  <input type="range" min={0} max={100} step={1} value={focus} onChange={(e) => { setFocus(Number(e.target.value)); clearStatus(); }} />
                </label>
              )}
              {mode === "fit" && (
                <div className="field-row" style={{ marginTop: ".85rem" }}>
                  <label className="field">
                    <span className="field-label">Bar color</span>
                    <select className="inp" value={effBg} onChange={(e) => { setBg(e.target.value); clearStatus(); }}>
                      <option value="white">White</option>
                      <option value="black">Black</option>
                      {!isJpg && <option value="transparent">Transparent</option>}
                      <option value="custom">Custom color</option>
                    </select>
                  </label>
                  {effBg === "custom" && (
                    <label className="field">
                      <span className="field-label">Color</span>
                      <input className="qr-color" type="color" value={bgColor} onChange={(e) => { setBgColor(e.target.value); clearStatus(); }} />
                    </label>
                  )}
                </div>
              )}
            </>
          )}

          {usable && (
            <>
              <div className={"svg-stage" + (fill ? "" : " svg-stage-alpha")} style={{ marginTop: ".85rem" }}>
                <canvas ref={previewRef} className="rotate-canvas" aria-label="Preview of the resized image" />
              </div>
              <p className="muted small">
                {out.w}×{out.h}px.
                {differs && mode === "crop" && ` About ${lost}% of the picture is trimmed from the ${trimsWidth ? "sides" : "top and bottom"}.`}
                {differs && mode === "fit" && ` The whole picture is kept, with bars ${plan.dw < out.w ? "at the sides" : "above and below"}.`}
                {differs && mode === "stretch" && " The picture is distorted to fill this shape."}
                {isPrint && ` Your picture has about ${Math.round(PRINT_DPI / grow)} real pixels per inch at this print size.`}
                {grow > 1.005 && ` It is being enlarged ${grow.toFixed(grow < 1.1 ? 2 : 1)}×, so it will look softer than the original.`}
              </p>
            </>
          )}

          <Segmented ariaLabel="Output format" value={format} onChange={(f) => { setFormat(f); clearStatus(); }} options={FORMATS.map((f) => ({ value: f.value, label: f.label }))} />
          {isJpg && <p className="muted small">JPG cannot store transparency, so see-through areas are filled in.</p>}
          <div className="btn-row">
            <button className="btn" onClick={download} disabled={!usable || busy}>{busy ? "Preparing…" : `Download resized ${fmt.label}`}</button>
          </div>
          {status.error && <p className="error">{status.error}</p>}
          {status.saved && <p className="muted small" role="status">{status.saved}</p>}
        </>
      )}
    </div>
  );
}
