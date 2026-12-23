// X positions, in years, for a growth chart that must end where the result
// does: every whole year from 0, plus the exact end when the term stops part-way
// through a year (2.5 -> 0, 1, 2, 2.5). Pass the same array to MiniChart's `xs`.
export function yearPoints(years) {
  const end = Math.max(0, Number(years) || 0);
  const whole = Math.floor(end);
  const xs = Array.from({ length: whole + 1 }, (_, i) => i);
  if (end > whole) xs.push(end);
  return xs;
}
