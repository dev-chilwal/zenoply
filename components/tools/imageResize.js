// Geometry and print-density helpers for the Image Resizer. No DOM, so every
// function here can be checked in node.

export const PRINT_DPI = 300;

export const PRESET_GROUPS = [
  {
    label: "Social media",
    items: [
      { id: "ig-square", label: "Instagram square", w: 1080, h: 1080 },
      { id: "ig-portrait", label: "Instagram portrait", w: 1080, h: 1350 },
      { id: "story", label: "Story or Reel", w: 1080, h: 1920 },
      { id: "yt-thumb", label: "YouTube thumbnail", w: 1280, h: 720 },
      { id: "link", label: "Link preview", w: 1200, h: 630 },
    ],
  },
  {
    label: "Screen",
    items: [
      { id: "hd", label: "Full HD", w: 1920, h: 1080 },
      { id: "4k", label: "4K", w: 3840, h: 2160 },
      { id: "thumb", label: "Thumbnail", w: 150, h: 150 },
    ],
  },
  {
    label: `Print at ${PRINT_DPI} DPI`,
    items: [
      { id: "4x6", label: "4 × 6 in photo", w: 1200, h: 1800, print: true },
      { id: "5x7", label: "5 × 7 in photo", w: 1500, h: 2100, print: true },
      { id: "8x10", label: "8 × 10 in photo", w: 2400, h: 3000, print: true },
      { id: "a4", label: "A4", w: 2480, h: 3508, print: true },
      { id: "letter", label: "US Letter", w: 2550, h: 3300, print: true },
    ],
  },
];

export const findPreset = (id) => PRESET_GROUPS.flatMap((g) => g.items).find((p) => p.id === id) || null;

// Paper has no fixed way up, so a wide photo gets a wide sheet. Screen and
// social sizes are used exactly as listed.
export function presetSize(preset, nat) {
  return preset.print && nat.w > nat.h ? { w: preset.h, h: preset.w } : { w: preset.w, h: preset.h };
}

// The other side at the source's proportions.
export const heightFor = (w, nat) => Math.max(1, Math.round((w * nat.h) / nat.w));
export const widthFor = (h, nat) => Math.max(1, Math.round((h * nat.w) / nat.h));

// True when the target has the source's shape, allowing for whole-pixel rounding.
export const sameShape = (nat, out) => heightFor(out.w, nat) === out.h || widthFor(out.h, nat) === out.w;

// Where to read from in the source (sx..sh) and where to draw it (dx..dh).
//   crop    - fill the target, trimming whichever side is too long
//   fit     - whole picture inside the target, bars on the short side
//   stretch - fill the target, ignoring proportions
// `focus` (0 to 1) picks which part survives a crop: 0 keeps the left or top.
export function planResize(nat, out, mode, focus = 0.5) {
  const whole = { sx: 0, sy: 0, sw: nat.w, sh: nat.h };
  const full = { dx: 0, dy: 0, dw: out.w, dh: out.h };
  if (mode === "stretch" || sameShape(nat, out)) return { ...whole, ...full };
  if (mode === "fit") {
    const s = Math.min(out.w / nat.w, out.h / nat.h);
    const dw = Math.min(out.w, Math.max(1, Math.round(nat.w * s)));
    const dh = Math.min(out.h, Math.max(1, Math.round(nat.h * s)));
    return { ...whole, dx: Math.floor((out.w - dw) / 2), dy: Math.floor((out.h - dh) / 2), dw, dh };
  }
  const s = Math.max(out.w / nat.w, out.h / nat.h);
  const sw = Math.min(nat.w, out.w / s);
  const sh = Math.min(nat.h, out.h / s);
  return { sx: (nat.w - sw) * focus, sy: (nat.h - sh) * focus, sw, sh, ...full };
}

// Largest enlargement on either axis; above 1 the picture is being blown up.
export const enlargement = (plan) => Math.max(plan.dw / plan.sw, plan.dh / plan.sh);

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

// Write the print density into a freshly encoded PNG or JPG, so Word and photo
// editors open it at its paper size. Pixels are untouched. Anything that does
// not look as expected (WebP has no density field) is returned as it came.
export function setDpi(bytes, dpi) {
  // JPG: the JFIF header has units at byte 13 and two 16-bit densities after it.
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    const jfif = bytes[2] === 0xff && bytes[3] === 0xe0 && String.fromCharCode(...bytes.subarray(6, 10)) === "JFIF";
    if (!jfif) return bytes;
    const out = bytes.slice();
    out.set([1, dpi >> 8, dpi & 0xff, dpi >> 8, dpi & 0xff], 13);
    return out;
  }
  // PNG: a pHYs chunk (pixels per metre) right after IHDR, which ends at byte 33.
  if (bytes[0] === 0x89 && bytes[1] === 0x50) {
    for (let i = 33; i + 12 <= bytes.length; ) {
      const type = String.fromCharCode(...bytes.subarray(i + 4, i + 8));
      if (type === "pHYs") return bytes;
      if (type === "IDAT") break;
      i += 12 + new DataView(bytes.buffer, bytes.byteOffset + i, 4).getUint32(0);
    }
    const chunk = new Uint8Array(21);
    const view = new DataView(chunk.buffer);
    const ppm = Math.round(dpi / 0.0254);
    view.setUint32(0, 9);
    chunk.set([0x70, 0x48, 0x59, 0x73], 4);
    view.setUint32(8, ppm);
    view.setUint32(12, ppm);
    chunk[16] = 1;
    view.setUint32(17, crc32(chunk.subarray(4, 17)));
    const out = new Uint8Array(bytes.length + 21);
    out.set(bytes.subarray(0, 33));
    out.set(chunk, 33);
    out.set(bytes.subarray(33), 54);
    return out;
  }
  return bytes;
}
