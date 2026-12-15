// Stamp text onto PDF pages where the reader sees it. Shared by Add Page
// Numbers and Watermark PDF; kept out of the components so the placement can be
// run and checked in node against a real pdf.js viewport.
//
// Two things a naive page.getSize() + drawText() gets wrong:
//
//   1. /Rotate. A scanned landscape document is often stored portrait with
//      /Rotate 90, and the reader turns the whole sheet clockwise for display.
//      pdf-lib draws in unrotated page space, so a "bottom centre" number lands
//      on the side of the page the reader sees, running sideways.
//   2. The visible box. What a reader shows is the CropBox clipped to the
//      MediaBox, and neither has to start at (0, 0). Placing against the raw
//      width and height puts stamps outside the visible area on such pages.
//
// So everything here is placed in *visible* coordinates — origin at the
// bottom-left corner the reader sees, u to the right, v up — and mapped into
// page space through the same displayToPage() the crop and sign tools use. Text
// is then turned R degrees anticlockwise, which the clockwise /Rotate R undoes,
// so the baseline reads left-to-right on screen.
// Extensions included so this module runs directly under node as well as
// through webpack.
import { degrees } from "pdf-lib";
import { pageBox, displaySize, displayToPage, normRotation } from "./pdfCrop.js";

/** Visible frame of a pdf-lib page: { box, rotation, width, height }. */
export function stampFrame(page) {
  const box = pageBox(page.getMediaBox(), page.getCropBox());
  const rotation = normRotation(page.getRotation().angle);
  const { w, h } = displaySize(box, rotation);
  return { box, rotation, width: w, height: h };
}

/** Visible point (u right, v up from the visible bottom-left) -> page space. */
export function toPage(frame, u, v) {
  return displayToPage(frame.box, frame.rotation, u, frame.height - v);
}

/**
 * Origin for text of width `textWidth` and glyph height `textHeight`, turned
 * `angle` degrees anticlockwise on screen, whose centre sits at visible point
 * (cu, cv). pdf-lib rotates text about its origin, so the origin is the centre
 * minus the rotated half-extent.
 */
export function centredOrigin(cu, cv, textWidth, textHeight, angle) {
  const t = (angle * Math.PI) / 180;
  const hw = textWidth / 2;
  const hh = textHeight / 2;
  return {
    u: cu - (hw * Math.cos(t) - hh * Math.sin(t)),
    v: cv - (hw * Math.sin(t) + hh * Math.cos(t)),
  };
}

/**
 * Draw `text` with its baseline origin at visible point (u, v), turned `angle`
 * degrees anticlockwise as the reader sees it. `opts` passes through to
 * pdf-lib's drawText (font, size, color, opacity).
 */
export function drawVisibleText(page, frame, text, u, v, angle, opts) {
  const { x, y } = toPage(frame, u, v);
  page.drawText(text, { ...opts, x, y, rotate: degrees(frame.rotation + angle) });
}

/** Characters in `text` that a standard-14 font (WinAnsi) cannot draw. */
export function unsupportedChars(font, text) {
  const set = new Set(font.getCharacterSet());
  const bad = [];
  for (const ch of text) {
    if (ch === "\n" || ch === "\r") continue;
    if (!set.has(ch.codePointAt(0)) && !bad.includes(ch)) bad.push(ch);
  }
  return bad;
}
