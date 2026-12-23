// Typed width/height for Crop Image. Pure, so it can be checked in node.

export const MIN_PX = 8; // smallest crop side, in source pixels

// Resize the box from a typed width or height, keeping its top-left corner.
// With a ratio locked the two sides are limited together: clamping only the
// derived side would leave a 1:1 crop that is not square.
export function typedSize(box, key, n, nat, ratio) {
  const roomW = nat.w - box.x;
  const roomH = nat.h - box.y;
  if (!ratio) {
    return key === "w"
      ? { ...box, w: Math.min(Math.max(MIN_PX, n), roomW) }
      : { ...box, h: Math.min(Math.max(MIN_PX, n), roomH) };
  }
  if (key === "w") {
    const w = Math.max(1, Math.floor(Math.min(Math.max(MIN_PX, n), roomW, roomH * ratio)));
    return { ...box, w, h: Math.min(roomH, Math.max(1, Math.round(w / ratio))) };
  }
  const h = Math.max(1, Math.floor(Math.min(Math.max(MIN_PX, n), roomH, roomW / ratio)));
  return { ...box, h, w: Math.min(roomW, Math.max(1, Math.round(h * ratio))) };
}
