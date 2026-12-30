/** Joins the class names that are set; undefined when there is none, so that no empty attribute is written. */
export const classNames = (...names: (string | false | undefined)[]): string | undefined => names.filter(Boolean).join(" ") || undefined;
