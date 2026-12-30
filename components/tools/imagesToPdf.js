// Builds a PDF from JPG and PNG files, one image per page. Plain module (no
// React) so it can be run and checked in node.
//
// Two things pdf-lib does not do for a JPEG:
// - It ignores the Exif Orientation tag. Phones save a portrait shot as a
//   landscape picture plus a "turn this" note, so the photo came out sideways
//   in the PDF. The turn is applied here in the drawing matrix, which leaves
//   the compressed pixels untouched.
// - It embeds the file whole, GPS position and serial number included. The
//   metadata blocks are dropped first, again without re-encoding.
import {
  PDFDocument,
  concatTransformationMatrix,
  drawObject,
  popGraphicsState,
  pushGraphicsState,
} from "pdf-lib";
import { sniffFormat, stripJpeg } from "./stripMeta.js";

// Sizes in points (72 per inch), portrait.
export const PAPER = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
};
const MARGIN = 24;
// Acrobat refuses pages longer than 200 inches.
const MAX_PAGE = 14400;

// Exif Orientation (1-8) of a JPEG; 1 when absent or unreadable.
export function jpegOrientation(u8) {
  if (u8.length < 4 || u8[0] !== 0xff || u8[1] !== 0xd8) return 1;
  let i = 2;
  while (i + 3 < u8.length && u8[i] === 0xff) {
    const marker = u8[i + 1];
    if (marker === 0xff) {
      i++; // padding
      continue;
    }
    if (marker === 0xda || marker === 0xd9) break;
    const len = (u8[i + 2] << 8) | u8[i + 3];
    const end = i + 2 + len;
    if (len < 2 || end > u8.length) break;
    // APP1 is also used for XMP, so check for "Exif\0\0".
    const isExif =
      marker === 0xe1 && len >= 16 &&
      u8[i + 4] === 0x45 && u8[i + 5] === 0x78 && u8[i + 6] === 0x69 && u8[i + 7] === 0x66 && u8[i + 8] === 0;
    if (isExif) return tiffOrientation(u8.subarray(i + 10, end));
    i = end;
  }
  return 1;
}

function tiffOrientation(tiff) {
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const order = view.getUint16(0);
  if (order !== 0x4949 && order !== 0x4d4d) return 1;
  const le = order === 0x4949;
  const ifd = view.getUint32(4, le);
  if (ifd + 2 > tiff.length) return 1;
  const count = view.getUint16(ifd, le);
  for (let n = 0; n < count; n++) {
    const at = ifd + 2 + n * 12;
    if (at + 12 > tiff.length) break;
    if (view.getUint16(at, le) !== 0x0112) continue;
    const value = view.getUint16(at + 8, le);
    return value >= 1 && value <= 8 ? value : 1;
  }
  return 1;
}

// Cut whatever follows the end of the picture. Motion photos append a video
// there, and HDR photos a second image with its own metadata.
export function trimJpegTrailer(u8) {
  let i = 2;
  let inScan = false;
  while (i + 1 < u8.length) {
    if (u8[i] !== 0xff) {
      if (!inScan) return u8;
      i++;
      continue;
    }
    const marker = u8[i + 1];
    if (marker === 0xff) {
      i++;
      continue;
    }
    if (marker === 0xd9) return u8.subarray(0, i + 2);
    // Stuffed zero and restart markers belong to the scan data.
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    if (i + 3 >= u8.length) return u8;
    i += 2 + ((u8[i + 2] << 8) | u8[i + 3]);
    inScan = marker === 0xda;
  }
  return u8;
}

// Matrix that draws the stored unit square into the box x,y,w,h the right way
// up. w and h are the size as displayed, after the turn.
export function orientationMatrix(o, x, y, w, h) {
  switch (o) {
    case 2: return [-w, 0, 0, h, x + w, y];
    case 3: return [-w, 0, 0, -h, x + w, y + h];
    case 4: return [w, 0, 0, -h, x, y + h];
    case 5: return [0, -h, -w, 0, x + w, y + h];
    case 6: return [0, -h, w, 0, x, y + h];
    case 7: return [0, h, w, 0, x, y];
    case 8: return [0, h, -w, 0, x + w, y];
    default: return [w, 0, 0, h, x, y];
  }
}

// Page size and image box for a picture of iw x ih pixels (as displayed).
// size: "a4" | "letter" | "image"; turn: "auto" | "portrait" | "landscape".
export function layoutImage(iw, ih, { size = "a4", turn = "auto" } = {}) {
  if (size === "image") {
    const s = Math.min(1, MAX_PAGE / Math.max(iw, ih));
    return { pageW: iw * s, pageH: ih * s, x: 0, y: 0, w: iw * s, h: ih * s };
  }
  const paper = PAPER[size];
  const landscape = turn === "landscape" || (turn === "auto" && iw > ih);
  const pageW = landscape ? paper.h : paper.w;
  const pageH = landscape ? paper.w : paper.h;
  const s = Math.min((pageW - MARGIN * 2) / iw, (pageH - MARGIN * 2) / ih, 1);
  const w = iw * s;
  const h = ih * s;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}

// The format comes from the bytes: a PNG saved as .jpg is common, and pdf-lib
// throws on it. Any failure carries the file's name so the user can remove it.
export class ImageReadError extends Error {
  constructor(name, format) {
    super(`Could not read ${name}`);
    this.name = "ImageReadError";
    this.file = name;
    this.format = format;
  }
}

// images: [{ name, bytes: Uint8Array }] or an async iterable of the same.
export async function imagesToPdf(images, options) {
  const doc = await PDFDocument.create();
  for await (const { name, bytes } of images) {
    const format = sniffFormat(bytes);
    let img;
    let turn = 1;
    try {
      if (format === "png") {
        img = await doc.embedPng(bytes);
      } else if (format === "jpeg") {
        turn = jpegOrientation(bytes);
        const whole = trimJpegTrailer(bytes);
        img = await doc.embedJpg(stripJpeg(whole) || whole);
      }
    } catch {
      img = null;
    }
    if (!img) throw new ImageReadError(name, format);
    const swap = turn >= 5;
    const iw = swap ? img.height : img.width;
    const ih = swap ? img.width : img.height;
    const box = layoutImage(iw, ih, options);
    const page = doc.addPage([box.pageW, box.pageH]);
    const key = page.node.newXObject("Image", img.ref);
    page.pushOperators(
      pushGraphicsState(),
      concatTransformationMatrix(...orientationMatrix(turn, box.x, box.y, box.w, box.h)),
      drawObject(key),
      popGraphicsState()
    );
  }
  return doc.save();
}
