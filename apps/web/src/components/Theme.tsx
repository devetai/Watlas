import { useEffect, useState } from "react";
import { controlTexts } from "../i18n/controls";
import type { Locale } from "../i18n/locale";
import { followLanguage } from "../lib/language-link";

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

  useEffect(() => followLanguage("header a[hreflang]"), []);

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
