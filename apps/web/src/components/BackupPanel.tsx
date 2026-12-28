import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { backupErrors, backupTexts } from "../i18n/backup";
import type { Locale } from "../i18n/locale";
import { applyImport, BackupError, createBackup, type ImportPlan, planImport } from "../lib/backup";
import type { DashboardWorkflow } from "../lib/bookmarks";
import { dataClient } from "../lib/data-client";
import { storedProgressIds } from "../lib/progress";
import Titled from "./Titled";

/** Saving to a file and reading it back. Nothing leaves the browser. */
export default function BackupPanel({ locale, workflows, unusable, unchecked, message, setMessage, onImported, children }: {
  locale: Locale;
  workflows: readonly DashboardWorkflow[];
  /** Stored progress that the current library cannot use. */
  unusable: readonly string[];
  /** Stored progress whose workflow data has not loaded. */
  unchecked: number;
  /** Outcome of the latest action here or in children. */
  message: string;
  setMessage: (message: string) => void;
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
    if (replace && !window.confirm(text.confirmReplace(plan.conflicts.length))) return;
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
    <section className="backup" aria-labelledby="my-data">
      <h2 id="my-data" ref={heading} tabIndex={-1}>{text.title}</h2>
      <p>{text.intro}</p>
      <div className="saved-actions">
        <button type="button" className="button" onClick={download}>{text.download}</button>
        <button type="button" className="button" disabled={busy} onClick={() => file.current?.click()}>{text.upload}</button>
        <input ref={file} type="file" accept=".json,application/json" hidden aria-label={text.choose} onChange={choose} />
      </div>
      <output>{message}</output>
      {plan && <div className="backup-plan">
        <h3 ref={review} tabIndex={-1}>{text.review}</h3>
        <ul>
          {plan.added.length > 0 && <li>{text.added(plan.added.length)}</li>}
          {plan.bookmarks.length > 0 && <li>{text.bookmarks(plan.bookmarks.length)}</li>}
          {plan.unchanged > 0 && <li>{text.unchanged(plan.unchanged)}</li>}
          {plan.conflicts.length > 0 && <li>{text.conflicts(plan.conflicts.length)}{plan.conflicts.map(({ id }, index) => <span key={id}>{index > 0 && "; "}<Titled text={titles.get(id) ?? id} workflow={workflows.find(workflow => workflow.id === id)} /></span>)}</li>}
          {plan.rejected + plan.unknown > 0 && <li>{text.unusable(plan.rejected + plan.unknown)}</li>}
        </ul>
        <div className="saved-actions">
          {plan.added.length + plan.bookmarks.length > 0 && <button type="button" className="button primary" onClick={() => run(false)}>{plan.conflicts.length ? text.importNew : text.import}</button>}
          {plan.conflicts.length > 0 && <button type="button" className="button" onClick={() => run(true)}>{text.importAll}</button>}
          <button type="button" className="button quiet" onClick={() => finish(text.cancelled)}>{text.cancel}</button>
        </div>
      </div>}
      {children}
    </section>
  );
}
