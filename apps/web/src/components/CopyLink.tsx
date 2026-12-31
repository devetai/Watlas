import { Button } from "@watlas/design-system/primitives/button";
import { TextField } from "@watlas/design-system/primitives/text-field";
import { useEffect, useRef, useState } from "react";
import { controlTexts } from "../i18n/controls";
import type { Locale } from "../i18n/locale";

/** Copies the address of the page without query or fragment. Nothing is sent anywhere. */
// The button keeps its place from the first paint; it works once the script runs.
export default function CopyLink({ locale }: { locale: Locale }) {
  const text = controlTexts[locale];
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
    <>
      <Button look="text" icon="link" busy={!url} onClick={copy}>{text.copyLink}</Button>
      <output>{attempt.result === "copied" && text.copied}{attempt.result === "failed" && text.copyFailed}</output>
      {attempt.result === "failed" && <TextField ref={field} label={text.address} readOnly value={url} />}
    </>
  );
}
