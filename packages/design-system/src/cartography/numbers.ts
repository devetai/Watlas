/** Numbers of drawings. In a file of its own, so that a page with nothing but signs does not load the geometry of routes. */
export const round = (n: number) => Math.round(n * 10) / 10;

/** Numbers of path data without what a reader of SVG does not need: "0.5 -4" becomes ".5-4". */
export const packed = (...numbers: readonly number[]) =>
  numbers.map(n => String(round(n)).replace(/^(-?)0\./, "$1.")).reduce((all, n) => all + (all && !n.startsWith("-") ? " " : "") + n, "");
