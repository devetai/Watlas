import { useEffect, useState } from "react";

export default function Theme() {
  const [value, setValue] = useState("system");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setValue(document.documentElement.dataset.theme ?? "system");
    setReady(true);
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

  return ready ? (
    <label className="theme">
      Giao diện
      <select value={value} onChange={event => apply(event.target.value)}>
        <option value="system">Hệ thống</option>
        <option value="light">Sáng</option>
        <option value="dark">Tối</option>
      </select>
    </label>
  ) : null;
}
