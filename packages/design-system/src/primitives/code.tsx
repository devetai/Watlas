import { useEffect, useRef, useState } from "react";
import { Button } from "./button";
import "./code.css";

export type CodeProps = {
  value: string;
  /** Name of the language, or the title of a prompt. */
  title: string;
  /** A prompt is read, so it wraps. Code keeps its lines and scrolls. */
  kind?: "code" | "prompt";
  labels: {
    copy: string;
    copied: string;
    /** Shown when the browser refuses: the text is then selected, and this says how to copy it. */
    failed: string;
  };
};

export function Code({ value, title, kind = "code", labels }: CodeProps) {
  const [result, setResult] = useState<"copied" | "failed">();
  const [scrolls, setScrolls] = useState(false);
  const text = useRef<HTMLPreElement>(null);

  // Only what scrolls gets a stop for the keyboard. The font may load only when the box is first shown. It widens the text without a change of the box, so measure again then.
  // biome-ignore lint/correctness/useExhaustiveDependencies: another text has another width
  useEffect(() => {
    const box = text.current;
    if (!box) return;
    const measure = () => setScrolls(box.scrollWidth > box.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    document.fonts.addEventListener("loadingdone", measure);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", measure);
    };
  }, [value]);
  useEffect(() => {
    if (result !== "copied") return;
    const timer = setTimeout(() => setResult(undefined), 4000);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    // The same words are read out again only when the region was empty between, long enough for a screen reader to see it.
    const again = result !== undefined;
    setResult(undefined);
    const next = await navigator.clipboard.writeText(value).then(() => "copied" as const, () => "failed" as const);
    if (again) await new Promise(done => setTimeout(done, 100));
    setResult(next);
    if (next === "failed") {
      if (text.current) getSelection()?.selectAllChildren(text.current);
    }
  };
  const said = result ? labels[result] : "";
  return (
    <figure className="code" data-kind={kind === "prompt" ? kind : undefined}>
      <figcaption>
        <span>{title}</span>
        <Button look="text" icon={result === "copied" ? "check" : "copy"} onClick={copy} aria-label={`${labels.copy}: ${title}`}>
          {result === "copied" ? labels.copied : labels.copy}
        </Button>
        <output className={result === "failed" ? "code-said" : "said"}>{said}</output>
      </figcaption>
      <pre ref={text} {...(scrolls ? { tabIndex: 0, role: "group", "aria-label": title } : {})}><code>{value}</code></pre>
    </figure>
  );
}
