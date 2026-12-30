/** On a Mac Control+K belongs to the text fields of the system, so the search has Command there. */
export const isApple = (platform: string) => /^(?:Mac|iPhone|iPad|iPod)/.test(platform);

type Press = Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey" | "isComposing" | "repeat">;
/** The letter decides, also where a layout has it at another place. A layout without Latin letters, such as Cyrillic or Greek, has only the place. */
const isK = ({ key, code }: Press) => /^[a-z]$/i.test(key) ? key.toLowerCase() === "k" : code === "KeyK";
/** Control+K, on Apple devices Command+K, and nothing beside it. */
export const isSearchKey = (event: Press, apple: boolean) =>
  isK(event) && (apple ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)
  && !event.altKey && !event.shiftKey && !event.isComposing && !event.repeat;

/** Whether the reader is writing there: a field keeps every key for itself, and so does a list that is searched by its letters. */
export const isWriting = (target: EventTarget | null) => target instanceof HTMLElement
  && (target.isContentEditable || target.matches("textarea, select, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], [type=file], [type=range], [type=color])"));
