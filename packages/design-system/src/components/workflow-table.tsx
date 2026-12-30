import type { ReactNode } from "react";
import { type FieldId, Sign } from "../primitives/sign";
import { VisuallyHidden } from "../primitives/visually-hidden";
import "./workflow-table.css";

export type WorkflowColumn = "title" | "topic" | "difficulty" | "minutes" | "steps" | "route" | "save";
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

const COLUMNS: readonly WorkflowColumn[] = ["title", "topic", "difficulty", "minutes", "steps", "route", "save"];
/** Browsers drop the meaning of table elements when `display` changes, so the roles say it again. */
const ROLE = {
  table: { role: "table" },
  group: { role: "rowgroup" },
  row: { role: "row" },
  columnHead: { role: "columnheader" },
  rowHead: { role: "rowheader" },
  cell: { role: "cell" }
} as const;
/** A drawing and a button have no order. */
const sortable = (column: WorkflowColumn) => column !== "route" && column !== "save";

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
                  : onSort && sortable(column) ? (
                    <button type="button" onClick={() => onSort(column)}>
                      {heads[column]}
                      <svg className="explore-arrow" viewBox="0 0 10 14" aria-hidden="true"><path d="M2 5.5 5 2.500l3 3" /><path d="m2 8.500 3 3 3-3" /></svg>
                    </button>
                  ) : heads[column]}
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
  lang?: string;
  field: { id: FieldId; name: string };
  topic: string;
  difficulty: string;
  minutes: string;
  steps: string;
  /** Figure of the route. */
  figure?: ReactNode;
  /** BookmarkButton. */
  save?: ReactNode;
  /** WorkflowState. */
  state?: ReactNode;
};

export function WorkflowRow({ title, href, lang, field, topic, difficulty, minutes, steps, figure, save, state }: WorkflowRowProps) {
  return (
    <tr {...ROLE.row} data-field={field.id}>
      <th {...ROLE.rowHead} scope="row" data-col="title">
        <Sign field={field.id} />
        <VisuallyHidden>{field.name}: </VisuallyHidden>
        <span className="explore-name"><a href={href} lang={lang}>{title}</a>{state}</span>
      </th>
      <td {...ROLE.cell} data-col="topic">{topic}</td>
      <td {...ROLE.cell} data-col="difficulty">{difficulty}</td>
      <td {...ROLE.cell} data-col="minutes">{minutes}</td>
      <td {...ROLE.cell} data-col="steps">{steps}</td>
      <td {...ROLE.cell} data-col="route">{figure}</td>
      <td {...ROLE.cell} data-col="save">{save}</td>
    </tr>
  );
}
