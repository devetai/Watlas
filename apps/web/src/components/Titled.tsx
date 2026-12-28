import type { DashboardWorkflow } from "../lib/bookmarks";

/** A sentence that names a workflow. A title without translation is read aloud in the language it has. */
export default function Titled({ text, workflow }: { text: string; workflow?: DashboardWorkflow | null | undefined }) {
  const at = workflow?.lang ? text.indexOf(workflow.title) : -1;
  if (!workflow || at < 0) return text;
  return <>{text.slice(0, at)}<span lang={workflow.lang}>{workflow.title}</span>{text.slice(at + workflow.title.length)}</>;
}
