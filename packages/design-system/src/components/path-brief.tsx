import type { ReactNode } from "react";
import "./path-brief.css";

export type PathBriefProps = {
  title: string;
  href: string;
  lang?: string;
  /** Chain of its workflows. */
  chain: ReactNode;
  facts?: ReactNode;
};

/** A learning path that a text recommends: its name is no heading of that text. Put it into a `ul`. */
export function PathBrief({ title, href, lang, chain, facts }: PathBriefProps) {
  return <li className="path-brief"><a href={href} lang={lang}>{title}</a>{chain}{facts}</li>;
}
