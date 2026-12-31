import { Button } from "@watlas/design-system/primitives/button";
import { Notice } from "@watlas/design-system/primitives/notice";
import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { backupErrors, backupTexts } from "../i18n/backup";
import type { Locale } from "../i18n/locale";
import { applyImport, BackupError, createBackup, type ImportPlan, planImport } from "../lib/backup";
import type { DashboardWorkflow } from "../lib/bookmarks";
import { dataClient } from "../lib/data-client";
import { storedProgressIds } from "../lib/progress";
import type { Question } from "./desk/Desk";
import Titled from "./Titled";

/** Saving to a file and reading it back. Nothing leaves the browser. */
export default function BackupPanel({ locale, workflows, unusable, unchecked, message, setMessage, ask, onImported, children }: {
  locale: Locale;
  workflows: readonly DashboardWorkflow[];
  /** Stored progress that the current library cannot use. */
  unusable: readonly string[];
  /** Stored progress whose workflow data has not loaded. */
  unchecked: number;
  /** Outcome of the latest action here or in children. */
  message: string;
  setMessage: (message: string) => void;
  /** Asks before something is replaced. */
  ask: (question: Question) => void;
  onImported: () => void;
  children?: ReactNode;
}) {
  const text = backupTexts[locale];
  const failure = (error: unknown) => error instanceof BackupError ? error.message : text.noStorage;
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const review = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (plan) review.current?.focus(); }, [plan]);
  const titles = new Map(workflows.map(({ id, title }) => [id, title]));

  function download() {
    try {
      const backup = createBackup(storedProgressIds(localStorage), localStorage, new Date());
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([backup.text], { type: "application/json" }));
      link.download = `watlas-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      const outdated = unusable.filter(id => backup.ids.includes(id)).length;
      setMessage(text.created(backup.sessions, backup.bookmarks, backup.skipped, outdated, unchecked));
    } catch (error) {
      setMessage(failure(error));
    }
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    // The same file can be chosen again after a change.
    event.target.value = "";
    if (!chosen) return;
    setPlan(null);
    setBusy(true);
    setMessage(text.checking);
    try {
      if (chosen.size > 20_000_000) throw new BackupError(backupErrors[locale].tooLarge);
      const next = await planImport(await chosen.text(), new Set(titles.keys()), localStorage, id => dataClient(locale).execution(id), locale);
      const unusable = next.rejected + next.unknown;
      if (next.added.length + next.conflicts.length + next.bookmarks.length) {
        setPlan(next);
        setMessage("");
      } else {
        setMessage(unusable ? text.nothingUsable(unusable) : text.nothingNew);
      }
    } catch (error) {
      setMessage(failure(error));
    }
    setBusy(false);
  }

  function finish(outcome: string) {
    setPlan(null);
    setMessage(outcome);
    heading.current?.focus();
  }

  function run(replace: boolean) {
    if (!plan) return;
    try {
      applyImport(plan, replace, localStorage, locale);
      const count = plan.added.length + (replace ? plan.conflicts.length : 0);
      onImported();
      finish(text.imported(count, plan.bookmarks.length));
    } catch (error) {
      finish(failure(error));
    }
  }

  return (
    <section className="wrap grid desk-data" aria-labelledby="my-data">
      <h2 className="desk-name" id="my-data" ref={heading} tabIndex={-1}>{text.title}</h2>
      <div className="desk-content">
        <p>{text.intro}</p>
        <div className="desk-acts">
          <Button look="plain" onClick={download}>{text.download}</Button>
          <Button look="text" busy={busy} onClick={() => { if (!busy) file.current?.click(); }}>{text.upload}</Button>
          <input ref={file} type="file" accept=".json,application/json" hidden aria-label={text.choose} onChange={choose} />
        </div>
        <output>{message && <Notice compact onGround>{message}</Notice>}</output>
        {plan && <div className="desk-plan">
          <h3 ref={review} tabIndex={-1}>{text.review}</h3>
          <ul>
            {plan.added.length > 0 && <li>{text.added(plan.added.length)}</li>}
            {plan.bookmarks.length > 0 && <li>{text.bookmarks(plan.bookmarks.length)}</li>}
            {plan.unchanged > 0 && <li>{text.unchanged(plan.unchanged)}</li>}
            {plan.conflicts.length > 0 && <li>{text.conflicts(plan.conflicts.length)}{plan.conflicts.map(({ id }, index) => <span key={id}>{index > 0 && "; "}<Titled text={titles.get(id) ?? id} workflow={workflows.find(workflow => workflow.id === id)} /></span>)}</li>}
            {plan.rejected + plan.unknown > 0 && <li>{text.unusable(plan.rejected + plan.unknown)}</li>}
          </ul>
          <div className="desk-acts">
            {plan.added.length + plan.bookmarks.length > 0 && <Button onClick={() => run(false)}>{plan.conflicts.length ? text.importNew : text.import}</Button>}
            {plan.conflicts.length > 0 && <Button look="plain" onClick={() => ask({ text: text.confirmReplace(plan.conflicts.length), yes: text.replace, act: () => run(true) })}>{text.importAll}</Button>}
            <Button look="text" onClick={() => finish(text.cancelled)}>{text.cancel}</Button>
          </div>
        </div>}
        {children}
      </div>
    </section>
  );
}
