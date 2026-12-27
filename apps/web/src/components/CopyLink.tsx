import { useEffect, useRef, useState } from "react";
import "./my-workflows.css";

/** Copies the address of the page without query or fragment. Nothing is sent anywhere. */
// The button keeps its place from the first paint; it works once the script runs.
export default function CopyLink() {
  const [url, setUrl] = useState("");
  // An object, so that a second failure is a change too and selects the address again.
  const [attempt, setAttempt] = useState<{ result?: "copied" | "failed" }>({});
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => setUrl(location.origin + location.pathname), []);
  // Without clipboard access, offer the selected address instead.
  useEffect(() => { if (attempt.result === "failed") field.current?.select(); }, [attempt]);

  async function copy() {
    // Emptied first, so that a repeated copy is announced again.
    setAttempt({});
    try {
      await navigator.clipboard.writeText(url);
      setAttempt({ result: "copied" });
    } catch { setAttempt({ result: "failed" }); }
  }

  return (
    <div className="bookmark">
      <button type="button" className="button" disabled={!url} onClick={copy}>Sao chép liên kết</button>
      <output className="bookmark-status">{attempt.result === "copied" && "Đã sao chép"}{attempt.result === "failed" && "Hãy tự sao chép địa chỉ này:"}</output>
      {attempt.result === "failed" && <input ref={field} className="saved-warning" readOnly value={url} aria-label="Địa chỉ trang" />}
    </div>
  );
}
