import { useEffect, useState } from "react";

export default function Theme() {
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
      <span className="theme-label">Giao diện</span>
      <select disabled={!ready} value={value} onChange={event => apply(event.target.value)}>
        <option value="system">Hệ thống</option>
        <option value="light">Sáng</option>
        <option value="dark">Tối</option>
      </select>
    </label>
  );
}
