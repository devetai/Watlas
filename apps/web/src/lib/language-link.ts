/**
 * The page in the other language keeps the filters, whose IDs are the same, and the place in the workspace. A keyword
 * belongs to its language, and page 2 of a list holds other entries.
 * The address of the link is written at the press, because filters change without a new page.
 */
export function followLanguage(selector: string): () => void {
  const follow = (event: Event) => {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>(selector) : null;
    if (!link) return;
    const filters = new URLSearchParams(location.search);
    filters.delete("q");
    filters.delete("page");
    link.search = filters.toString();
    link.hash = location.hash === "#workflow-workspace" && !link.ariaLabel ? location.hash : "";
  };
  // A press covers every mouse button, a click the keyboard.
  const events = ["pointerdown", "click"];
  for (const name of events) document.addEventListener(name, follow, true);
  return () => { for (const name of events) document.removeEventListener(name, follow, true); };
}
