import { useEffect, useRef, useState } from "react";

/** Copies the address of the page without query or fragment. Nothing is sent anywhere. */
// The button keeps its place from the first paint; it works once the script runs.
export default function CopyLink() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => setUrl(location.origin + location.pathname), []);
  // Without clipboard access, offer the selected address instead.
  useEffect(() => { if (state === "failed") field.current?.select(); }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch { setState("failed"); }
  }

  return (
    <div className="bookmark">
      <button type="button" className="button" disabled={!url} onClick={copy}>Sao chép liên kết</button>
      <output className="bookmark-status">{state === "copied" && "Đã sao chép"}{state === "failed" && "Hãy tự sao chép địa chỉ này:"}</output>
      {state === "failed" && <input ref={field} className="saved-warning" readOnly value={url} aria-label="Địa chỉ trang" />}
    </div>
  );
}
