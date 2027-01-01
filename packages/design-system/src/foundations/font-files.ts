import sans from "./fonts/be-vietnam-pro-400-latin.woff2?url";
import sansVietnamese from "./fonts/be-vietnam-pro-400-vietnamese.woff2?url";
import bold from "./fonts/be-vietnam-pro-600-latin.woff2?url";
import boldVietnamese from "./fonts/be-vietnam-pro-600-vietnamese.woff2?url";
import italic from "./fonts/newsreader-italic-latin.woff2?url";
import italicVietnamese from "./fonts/newsreader-italic-vietnamese.woff2?url";
import serif from "./fonts/newsreader-latin.woff2?url";
import serifVietnamese from "./fonts/newsreader-vietnamese.woff2?url";

/**
 * Addresses of the faces for `<link rel="preload" as="font" fetchpriority="low" crossorigin>`. The bundler gives them the same names as in
 * fonts.css. A face that only the style sheet names is asked for with the highest priority and holds up the scripts of the page. So a
 * page names each face it uses, and no other, with a low one: the text stands there in the letters of the system until then.
 */
export const fontFiles = {
  serif: { latin: serif, vietnamese: serifVietnamese },
  italic: { latin: italic, vietnamese: italicVietnamese },
  sans: { latin: sans, vietnamese: sansVietnamese },
  bold: { latin: bold, vietnamese: boldVietnamese }
} as const;
