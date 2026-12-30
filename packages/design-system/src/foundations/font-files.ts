import serif from "./fonts/newsreader-latin.woff2?url";
import serifVietnamese from "./fonts/newsreader-vietnamese.woff2?url";

/**
 * Addresses of the letters of the headline, for `<link rel="preload" as="font" crossorigin>`. The bundler gives them the same names as in
 * fonts.css. All other faces load when their letters appear: each further file here holds up the first paint on a slow line.
 */
export const firstFonts = {
  latin: serif,
  vietnamese: serifVietnamese
} as const;
