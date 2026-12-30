import type { ReactNode } from "react";
import { type FieldId, Sign } from "../primitives/sign";
import { VisuallyHidden } from "../primitives/visually-hidden";
import "./workflow-table.css";

export type WorkflowColumn = "title" | "topic" | "difficulty" | "minutes" | "save";
export type WorkflowTableProps = {
  /** Id of the heading that names the table. */
  labelledBy: string;
  /** Names of the columns. That of `save` is only read out. */
  heads: Readonly<Record<WorkflowColumn, string>>;
  sorted?: { column: WorkflowColumn; direction: "ascending" | "descending" };
  /** Without it the heads are plain text. */
  onSort?: (column: WorkflowColumn) => void;
  /** WorkflowRow elements. */
  children: ReactNode;
};

const COLUMNS: readonly WorkflowColumn[] = ["title", "topic", "difficulty", "minutes", "save"];
/** Browsers drop the meaning of table elements when `display` changes, so the roles say it again. */
const ROLE = {
  table: { role: "table" },
  group: { role: "rowgroup" },
  row: { role: "row" },
  columnHead: { role: "columnheader" },
  rowHead: { role: "rowheader" },
  cell: { role: "cell" }
} as const;
/** Words of a head that sorts. A page with static rows puts it into their heads once its script runs. */
export function SortButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick}>
      {children}
      <svg className="icon explore-arrow" viewBox="0 0 10 14" aria-hidden="true"><path d="M2 5.5 5 2.500l3 3" /><path d="m2 8.500 3 3 3-3" /></svg>
    </button>
  );
}

/** The library, one line for each workflow. In a narrow box the same table looks like a list. */
export function WorkflowTable({ labelledBy, heads, sorted, onSort, children }: WorkflowTableProps) {
  return (
    <div className="explore-box">
      <table className="explore-table" {...ROLE.table} aria-labelledby={labelledBy}>
        <thead {...ROLE.group}>
          <tr {...ROLE.row}>
            {COLUMNS.map(column => (
              <th key={column} {...ROLE.columnHead} scope="col" data-col={column} aria-sort={sorted?.column === column ? sorted.direction : undefined}>
                {column === "save" ? <VisuallyHidden>{heads.save}</VisuallyHidden>
                  : onSort ? <SortButton onClick={() => onSort(column)}>{heads[column]}</SortButton> : heads[column]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody {...ROLE.group}>{children}</tbody>
      </table>
    </div>
  );
}

export type WorkflowRowProps = {
  title: string;
  href: string;
  /** At most two lines under the title. */
  summary?: string;
  lang?: string;
  field: { id: FieldId; name: string };
  topic: string;
  difficulty: string;
  minutes: string;
  /** BookmarkButton. */
  save?: ReactNode;
  /** WorkflowState. */
  state?: ReactNode;
};

export function WorkflowRow({ title, href, summary, lang, field, topic, difficulty, minutes, save, state }: WorkflowRowProps) {
  return (
    <tr {...ROLE.row} data-field={field.id}>
      <th {...ROLE.rowHead} scope="row" data-col="title">
        <Sign field={field.id} />
        <VisuallyHidden>{field.name}: </VisuallyHidden>
        <a href={href} lang={lang}>{title}</a>
        {state && <div>{state}</div>}
        {summary && <small lang={lang}>{summary}</small>}
      </th>
      <td {...ROLE.cell} data-col="topic">{topic}</td>
      <td {...ROLE.cell} data-col="difficulty">{difficulty}</td>
      <td {...ROLE.cell} data-col="minutes">{minutes}</td>
      <td {...ROLE.cell} data-col="save">{save}</td>
    </tr>
  );
}
