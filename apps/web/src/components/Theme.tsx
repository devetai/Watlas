import { useEffect, useState } from "react";
import { controlTexts } from "../i18n/controls";
import type { Locale } from "../i18n/locale";

export default function Theme({ locale }: { locale: Locale }) {
  const text = controlTexts[locale];
  const [value, setValue] = useState("system");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setValue(document.documentElement.dataset.theme ?? "system");
    setReady(true);
    // Follow a choice made in another tab.
    const sync = (event: StorageEvent) => {
      if (event.key !== "watlas:theme") return;
      const next = event.newValue === "light" || event.newValue === "dark" ? event.newValue : "system";
      setValue(next);
      document.documentElement.dataset.theme = next;
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  // The page in the other language keeps the filters, whose IDs are the same, and the place in the workspace. A keyword
  // belongs to its language, and page 2 of a list holds other entries.
  useEffect(() => {
    const follow = (event: Event) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("header a[hreflang]") : null;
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
  }, []);

  function apply(next: string) {
    setValue(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("watlas:theme", next);
    } catch {
      // The selected palette still works for this page when storage is blocked.
    }
  }

  return (
    <label className="theme">
      <span className="theme-label">{text.theme}</span>
      <select disabled={!ready} value={value} onChange={event => apply(event.target.value)}>
        <option value="system">{text.system}</option>
        <option value="light">{text.light}</option>
        <option value="dark">{text.dark}</option>
      </select>
    </label>
  );
}
