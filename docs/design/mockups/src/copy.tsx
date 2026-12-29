/** Copies the address of the page. Same behavior and texts as CopyLink.tsx of the site: without clipboard access it offers the selected address. */
import { useEffect, useRef, useState } from "react";
import { controlTexts } from "../../../../apps/web/src/i18n/controls";
import type { Locale } from "./data";
import { Button, Field } from "./ui";
export function CopyLink({ l }: { l: Locale }) {
  const t = controlTexts[l], [result, setResult] = useState<"" | "copied" | "failed">(""), box = useRef<HTMLSpanElement>(null), url = location.href.replace(/\?[^#?]*$/, "");
  useEffect(() => { if (result === "failed") box.current?.querySelector("input")?.select(); if (result !== "copied") return; const id = setTimeout(() => setResult(""), 4000); return () => clearTimeout(id); }, [result]);
  return <><Button look="text" icon={result === "copied" ? "check" : "link"} onClick={() => navigator.clipboard.writeText(url).then(() => setResult("copied"), () => setResult("failed"))}>{result === "copied" ? t.copied : t.copyLink}</Button><span className="said" role="status">{result === "copied" ? t.copied : result ? t.copyFailed : ""}</span>{result === "failed" && <span ref={box}><Field label={t.address} readOnly value={url} hint={t.copyFailed} /></span>}</>;
}
