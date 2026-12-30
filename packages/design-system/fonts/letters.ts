/** Letters that the cut fonts hold. A letter outside is drawn with the fallback font. tests/fonts.test.ts compares them with the content. */
const range = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => String.fromCodePoint(first + i)).join("");
const punctuation = "\u00a0§©®°±²³µ¶·×÷«»–—‘’“”„•…‹›€™←↑→↓−√≈≠≤≥";
// Vietnamese letters without a range of their own, then the usual ones in European names.
const letters = "ÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúý" + "ÄÅÇÑÖØÜßäåçëïîñöøûü";
export const latin = `${range(0x20, 0x7e)}${punctuation}${letters}`;
/** Must stay inside the unicode-range of fonts.css. */
export const vietnamese = `ĂăĐđĨĩŨũƠơƯư${range(0x1ea0, 0x1ef9)}₫`;
