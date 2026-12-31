/** Layer 1: raw values. A color is named by hue and step; a higher step is darker. Nothing outside this file uses these names. */
export const primitive = {
  color: {
    white: "#fff",
    petrol50: "#f1f5f4",
    petrol100: "#eaf0ef",
    petrol150: "#e6eff1",
    petrol200: "#c3d0d3",
    petrol250: "#b9c7c8",
    petrol300: "#a5b7bd",
    petrol450: "#7a9098",
    petrol500: "#6d8087",
    petrol650: "#465a63",
    petrol750: "#33474f",
    petrol800: "#2c4450",
    petrol850: "#15262e",
    petrol875: "#10232c",
    petrol900: "#0f1e25",
    petrol925: "#0d1a20",
    petrol975: "#071014",
    plum300: "#dba0d5",
    plum700: "#843c80",
    green300: "#5cc7b0",
    green700: "#0b6759",
    ochre300: "#e3b552",
    ochre700: "#855c00",
    red400: "#ff5964",
    red600: "#c8102e",
    rust300: "#ff9b8a",
    rust700: "#a3150f",
    // Layers of light and shadow. The last digits are the opacity.
    white8: "#ffffff14",
    white12: "#ffffff1f",
    white18: "#ffffff2e",
    white32: "#ffffff52",
    gray27: "#8884",
    petrol15: "#10232c26",
    petrol60: "#10232c99",
    black67: "#000a"
  },
  font: {
    serif: 'Newsreader, Cambria, "Times New Roman", serif',
    sans: '"Be Vietnam Pro", "Segoe UI", Arial, sans-serif',
    mono: '"IBM Plex Mono", ui-monospace, monospace'
  },
  size: {
    display: "clamp(2.625rem, 1.5rem + 3.9vw, 4.75rem)",
    title: "clamp(1.875rem, 1.5rem + 1.3vw, 2.5rem)",
    head: "clamp(1.5rem, 1.35rem + .5vw, 1.875rem)",
    sub: "1.375rem",
    read: "1.1875rem",
    entry: "1.125rem",
    ui: "1rem",
    note: ".9375rem",
    small: ".875rem",
    tiny: ".8125rem"
  },
  space: {
    s1: ".25rem",
    s2: ".5rem",
    s3: ".75rem",
    s4: "1rem",
    s5: "1.5rem",
    s6: "2rem",
    s7: "3rem",
    s8: "4rem"
  },
  frame: {
    edge: "clamp(1.25rem, 4.5vw, 4rem)",
    gap: "clamp(1rem, 2.25vw, 2rem)",
    page: "clamp(88rem, 90vw, 116rem)"
  },
  /** Height of a button or field: for a finger, and for a mouse on a large screen. tokens.css chooses. */
  control: {
    touch: "2.75rem",
    mouse: "2.5rem"
  },
  /** Size of all rem values on a large screen with a mouse, of what the reader has set. */
  compact: "93.75%",
  radius: {
    small: ".625rem",
    medium: "1.25rem",
    large: "1.75rem",
    round: "99rem"
  },
  duration: {
    fast: "140ms",
    /** Signs that answer the hand. */
    calm: "240ms",
    /** The route of an entry, walked once. Nothing else may take so long. */
    walk: "700ms"
  },
  easing: {
    standard: "cubic-bezier(.3, 0, .2, 1)",
    /** Goes a little too far and comes back: small signs that answer the hand. */
    spring: "cubic-bezier(.3, 1.6, .5, 1)"
  }
} as const;

/**
 * Scales that CSS cannot read from a custom property (breakpoints), or that would only cost bytes as one. CSS writes the number;
 * `tests/tokens-use.test.ts` checks that it is one of these.
 */
export const scale = {
  /** Smallest width at which the wider layout begins. A `max-width` query ends .01rem below. */
  breakpoint: {
    tight: "22.5rem",
    header: "26rem",
    phone: "30rem",
    wide: "40rem",
    tablet: "48rem",
    grid: "60rem",
    menu: "64rem",
    columns: "75rem",
    full: "80rem"
  },
  layer: {
    raised: 1,
    dock: 4,
    tooltip: 5,
    panel: 6,
    toast: 8,
    skip: 9
  },
  weight: {
    regular: 400,
    medium: 500,
    strong: 600
  },
  lineHeight: {
    display: 1.08,
    title: 1.15,
    head: 1.2,
    sub: 1.3,
    entry: 1.35,
    lead: 1.55,
    ui: 1.6,
    read: 1.65
  },
  letterSpacing: {
    display: "-.025em",
    large: "-.02em",
    title: "-.012em",
    text: "0"
  },
  border: {
    hair: "1px",
    control: "1.5px",
    strong: "2.5px"
  }
} as const;

export type PrimitiveColor = keyof typeof primitive.color;
export type SystemColor = "Canvas" | "CanvasText" | "GrayText" | "Highlight" | "LinkText";

/** A color with its light and its dark value. `forced` is its value in forced colors; without it the browser decides. */
export type ColorPair = { light: PrimitiveColor; dark: PrimitiveColor; forced?: SystemColor };

/** Layer 2: colors by meaning. The key is the custom property: `--ground`. */
export const color = {
  // Grounds
  ground: { light: "petrol100", dark: "petrol925", forced: "Canvas" },
  surface: { light: "white", dark: "petrol850", forced: "Canvas" },
  tint: { light: "petrol50", dark: "petrol900", forced: "Canvas" },
  // Text and lines
  ink: { light: "petrol875", dark: "petrol150", forced: "CanvasText" },
  muted: { light: "petrol650", dark: "petrol300", forced: "CanvasText" },
  rule: { light: "petrol250", dark: "petrol750", forced: "GrayText" },
  edge: { light: "petrol500", dark: "petrol450", forced: "CanvasText" },
  // Fields of the library
  ai: { light: "plum700", dark: "plum300", forced: "CanvasText" },
  development: { light: "green700", dark: "green300", forced: "CanvasText" },
  "content-creation": { light: "ochre700", dark: "ochre300", forced: "CanvasText" },
  "on-field": { light: "white", dark: "petrol925", forced: "Canvas" },
  // Signals
  here: { light: "red600", dark: "red400", forced: "Highlight" },
  error: { light: "rust700", dark: "rust300", forced: "CanvasText" },
  // Actions; `--act` itself is an alias of ink
  "act-over": { light: "petrol800", dark: "white", forced: "LinkText" },
  // The dark band of the header, and what covers a page behind a dialog
  band: { light: "petrol875", dark: "petrol975", forced: "Canvas" },
  "on-band": { light: "white", dark: "petrol150", forced: "CanvasText" },
  veil: { light: "petrol60", dark: "black67" }
} as const satisfies Record<string, ColorPair>;

export type ColorName = keyof typeof color;

/** Colors that follow another one, also in forced colors unless they name a value. A part may set `--route` and `--focus` anew for what it contains. */
export const alias = {
  act: { of: "ink", forced: "LinkText" },
  "on-act": { of: "on-field" },
  route: { of: "ink" },
  focus: { of: "ink" }
} as const satisfies Record<string, { of: ColorName; forced?: SystemColor }>;

/** `data-field` on an element makes `--route` the color of that field. */
export const fields = ["ai", "development", "content-creation"] as const satisfies readonly ColorName[];
export type Field = (typeof fields)[number];

/**
 * Layer 3: values that serve one part, because no meaning of layer 2 fits. Each group is a file of its own
 * (`band.css`), which the part imports: a page without the part does not pay for it.
 */
export const component = {
  band: {
    "band-soft": `light-dark(${primitive.color.petrol200}, ${primitive.color.petrol300})`,
    "band-tint": primitive.color.white8,
    "band-over": primitive.color.white12,
    "band-rule": primitive.color.white18,
    "band-edge": primitive.color.white32
  },
  panel: {
    "panel-shadow": `0 .5rem 1.5rem ${primitive.color.petrol15}`
  },
  toast: {
    "toast-over": primitive.color.gray27
  }
} as const;

/** The rest of layer 2: measures by role. The key is the custom property. */
export const measure = {
  serif: primitive.font.serif,
  sans: primitive.font.sans,
  mono: primitive.font.mono,
  ...primitive.size,
  ...primitive.space,
  "edge-x": primitive.frame.edge,
  gap: primitive.frame.gap,
  page: primitive.frame.page,
  control: primitive.control.touch,
  "r-s": primitive.radius.small,
  "r-m": primitive.radius.medium,
  "r-l": primitive.radius.large,
  round: primitive.radius.round,
  fast: primitive.duration.fast,
  calm: primitive.duration.calm,
  walk: primitive.duration.walk,
  ease: primitive.easing.standard,
  spring: primitive.easing.spring
} as const;

export type TokenName = ColorName | keyof typeof alias | keyof typeof measure;
