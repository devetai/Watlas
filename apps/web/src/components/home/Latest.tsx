import type { StepSign } from "@watlas/design-system/cartography/step-sign";
import { Resume } from "@watlas/design-system/components/resume";
import { ButtonLink } from "@watlas/design-system/primitives/button";
import { useEffect, useState } from "react";
import { type Locale, localePath } from "../../i18n/locale";
import { searchTexts } from "../../i18n/search";
import { unfinishedIds } from "../../lib/stored-progress";
import type { LatestWorkflow } from "./find-latest";

/** The way back for someone who left a workflow half done. */
export function Latest({ locale, untranslated }: { locale: Locale; untranslated: readonly string[] }) {
  const text = searchTexts[locale];
  const [state, setState] = useState<LatestWorkflow & { Sign: typeof StepSign } | "any" | null>(null);
  useEffect(() => {
    let run = 0;
    const read = () => {
      const mine = ++run;
      let ids: string[] = [];
      try { ids = unfinishedIds(localStorage); } catch { /* Nothing to resume without storage. */ }
      const next = ids.length ? Promise.all([
        import("./find-latest").then(({ findLatest }) => findLatest(locale, ids, untranslated)),
        // Needed only with something to resume, so it comes with it.
        import("@watlas/design-system/cartography/step-sign")
      ]).then(([latest, { StepSign }]) => latest === null || latest === "any" ? latest : { ...latest, Sign: StepSign }).catch(() => "any" as const) : Promise.resolve(null);
      void next.then(found => { if (mine === run) setState(found); });
    };
    read();
    window.addEventListener("pageshow", read);
    return () => {
      run = -1;
      window.removeEventListener("pageshow", read);
    };
  }, [locale, untranslated]);

  // Going on is then the main action of the page. The buttons of the samples are static HTML, so their look is changed there.
  const waiting = state !== null;
  useEffect(() => {
    for (const link of document.querySelectorAll(".home-samples a.button")) {
      link.classList.toggle("main", !waiting);
      link.classList.toggle("plain", waiting);
    }
  }, [waiting]);

  const saved = localePath(locale, "my-workflows/");
  if (!state) return null;
  if (state === "any") return <p className="home-resume"><ButtonLink href={saved} iconEnd="next">{text.resumeAny}</ButtonLink></p>;
  const { workflow, others, place, Sign } = state;
  return (
    <div className="home-resume">
      <Resume
        label={text.resumeAny}
        field={workflow.domain}
        sign={<Sign kind={place?.kind ?? "action"} state="active" size={40} />}
        at={text.at}
        title={workflow.title}
        count={place && text.done(place.completed, ...place.range)}
        others={others > 0 ? { href: saved, label: text.others(others) } : undefined}
        action={<ButtonLink href={localePath(locale, `workflows/${workflow.id}/#workflow-workspace`)} iconEnd="next" aria-label={text.resume(workflow.title)}>{text.go}</ButtonLink>}
      />
    </div>
  );
}
