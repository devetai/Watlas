import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BookmarkButton } from "../src/components/bookmark-button";
import { Checklist } from "../src/components/checklist";
import { Checkpoint } from "../src/components/checkpoint";
import { CollectionCover } from "../src/components/collection-cover";
import { CollectionEntry, CollectionGroup } from "../src/components/collection-entry";
import { CollectionForm } from "../src/components/collection-forms";
import { DashList } from "../src/components/dash-list";
import { DecisionOptions } from "../src/components/decision-options";
import { ErrorState } from "../src/components/error-state";
import { Facts } from "../src/components/facts";
import { FieldNav } from "../src/components/field-nav";
import { PageNav } from "../src/components/page-nav";
import { PathOrder } from "../src/components/path-order";
import { PathBrief } from "../src/components/path-brief";
import { PathEntry } from "../src/components/path-entry";
import { PathRow } from "../src/components/path-row";
import { ProgressSummary } from "../src/components/progress-summary";
import { Related } from "../src/components/related";
import { Resume } from "../src/components/resume";
import { SearchDialog } from "../src/components/search-dialog";
import { SectionLinks } from "../src/components/section-links";
import { SiteFooter } from "../src/components/site-footer";
import { SiteHeader, type SiteHeaderProps } from "../src/components/site-header";
import { StepAction } from "../src/components/step-action";
import { StepHeading } from "../src/components/step-heading";
import { StepTurn } from "../src/components/step-turn";
import { TopicNav } from "../src/components/topic-nav";
import { WorkflowEntry } from "../src/components/workflow-entry";
import { SaveEntry } from "../src/components/workflow-entry-save";
import { WorkflowLead } from "../src/components/workflow-lead";
import { WorkflowState } from "../src/components/workflow-state";
import { WorkflowRow, WorkflowTable } from "../src/components/workflow-table";

const html = (element: ReactNode) => renderToStaticMarkup(element);
const nothing = () => {};
const drawing = <svg aria-hidden="true" />;
const turn = { label: "Previous", title: "First step", onSelect: nothing };
const options = [{ id: "a", label: "Stable", leadsTo: "Reduce" }, { id: "b", label: "Sometimes", leadsTo: "Collect" }];
const items = [{ id: "one", label: "Case saved", note: "Required", checked: true }, { id: "two", label: "Signals noted", note: "Required, missing", checked: false, missing: true }];
const heads = { title: "Workflow", topic: "Topic", difficulty: "Level", minutes: "Time", save: "Save" };
const row = <WorkflowRow title="Debug" href="/debug" lang="en" field={{ id: "development", name: "Development" }} topic="Bugs" difficulty="Beginner" minutes="5 min" />;
const header: SiteHeaderProps = {
  skip: { href: "#main", label: "Skip" },
  home: { href: "/", label: "Watlas" },
  navLabel: "Main",
  pages: [{ href: "/explore", label: "Explore", current: "location" }, { href: "/collections", label: "Collections" }, { href: "/about", label: "About" }],
  fields: [{ id: "ai", href: "/explore/ai", label: "AI", current: true }],
  saved: { href: "/my", label: "Mine" },
  search: { label: "Search", onOpen: nothing },
  language: { href: "/en", lang: "en", name: "English" },
  theme: { label: "Theme", value: "system", names: { system: "System", light: "Light", dark: "Dark" }, onChange: nothing },
  menuLabel: "Menu"
};
const search = (more: Partial<Parameters<typeof SearchDialog>[0]> = {}) => (
  <SearchDialog
    open
    onClose={nothing}
    value="bug"
    onChange={nothing}
    onFollow={nothing}
    groups={[{ name: "Workflows", total: "2", results: [{ id: "x", href: "/x", title: "Debug" }, { id: "y", href: "/y", title: "Test" }] }]}
    labels={{ region: "Search", field: "Words", placeholder: "Task", hint: "One word", clear: "Clear", close: "Close", results: "Results" }}
    status="2 results"
    {...more}
  />
);

const every: Record<string, ReactNode> = {
  BookmarkButton: <BookmarkButton saved label="Saved: Debug" onToggle={nothing} />,
  Checklist: <Checklist legend="Checklist" items={items} onToggle={nothing} />,
  Checkpoint: <Checkpoint legend="Checkpoint" items={items} onToggle={nothing} confirm={{ label: "I compared", checked: false, onChange: nothing }} />,
  CollectionForm: <CollectionForm form="row"><CollectionEntry title="Debugging" href="/c" size="medium" /></CollectionForm>,
  CollectionEntry: <CollectionGroup><CollectionEntry title="Debugging" href="/c" size="large" cover={<CollectionCover field="ai" fill size="large">{drawing}</CollectionCover>} facts={<Facts>4 workflows</Facts>} /></CollectionGroup>,
  DashList: <DashList items={["A report"]} />,
  DecisionOptions: <DecisionOptions label="Choose" options={options} leadsLabel="Leads to:" chosen="a" chosenLabel="Chosen" onChoose={nothing} />,
  ErrorState: <ErrorState title="Failed" retry={{ label: "Retry", onPress: nothing }}>The list still works.</ErrorState>,
  Facts: <Facts field={{ id: "ai", name: "AI" }}>5 steps</Facts>,
  FieldNav: <FieldNav label="Fields" items={[{ href: "/ai", name: "AI", count: "3", field: "ai", current: true }, { href: "/", name: "All", count: "9" }]} />,
  PageNav: <PageNav title="Here" items={[{ href: "#a", label: "First" }]} />,
  PathOrder: <PathOrder steps={["a", "b"].map(id => ({ id, field: "ai", strand: drawing, entry: <p>{id}</p> }))} />,
  PathBrief: <ul><PathBrief title="Path" href="/p" chain={drawing} /></ul>,
  PathEntry: <ul><PathEntry title="Path" href="/p" chain={drawing} workflows={[{ href: "/a", title: "A" }]} /></ul>,
  PathRow: <ul><PathRow title="Path" href="/p" chain={drawing} /></ul>,
  ProgressSummary: <ul><ProgressSummary title="Debug" href="/debug" field="ai" at="You are at A" strip={drawing} count="1 of 3" actions={null} /></ul>,
  Related: <Related title="Related">{[<WorkflowEntry key="a" title="A" href="/a" />]}</Related>,
  Resume: <Resume label="Continue" field="ai" sign={drawing} at="You are at A" title="Debug" count="1 of 3" action={null} />,
  SearchDialog: search(),
  SectionLinks: <SectionLinks links={[{ href: "/a", title: "A", field: "ai" }]} />,
  SiteFooter: <SiteFooter home={{ href: "/", label: "Watlas" }} navLabel="Footer" pages={[{ href: "/g", label: "Guide", current: "page" }]} language={{ href: "/en", lang: "en", name: "English" }} source={{ href: "https://example.com", label: "Source" }} note="Local" legal="License" />,
  SiteHeader: <SiteHeader {...header} />,
  StepAction: <StepAction label="Complete" missing="1 left" ready="All done" onPress={nothing} />,
  StepHeading: <StepHeading title="Reduce" note="Step 2" />,
  StepTurn: <StepTurn label="Steps" previous={turn} wait="Depends on your choice" />,
  TopicNav: <TopicNav unit="workflows" topics={[{ href: "/t", name: "Bugs", count: "3" }]} all={{ href: "/all", label: "All" }} />,
  WorkflowLead: <WorkflowLead title="Debug" href="/debug" summary="Text" />,
  SaveEntry: <SaveEntry title="Debug" href="/debug" save={<BookmarkButton saved={false} label="Save: Debug" onToggle={nothing} />} split />,
  WorkflowEntry: <WorkflowEntry title="Debug" href="/debug" summary="Text" lang="en" figure={drawing} facts={<Facts>5 steps</Facts>} />,
  WorkflowState: <WorkflowState sign={drawing} href="/work">Under way</WorkflowState>,
  WorkflowTable: <WorkflowTable labelledBy="h" heads={heads} onSort={nothing}>{row}</WorkflowTable>
};

describe("every component", () => {
  it.each(Object.entries(every))("%s renders without a browser, without style attributes and with whole references", (_, element) => {
    const text = html(element);
    expect(text).not.toBe("");
    expect(text).not.toMatch(/\sstyle=/);
    expect(text).not.toMatch(/class="(\s|undefined|")/);
    const ids = new Set([...text.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]));
    const wanted = [...text.matchAll(/\s(?:aria-describedby|aria-labelledby|aria-controls|for)="([^"]+)"/g)].flatMap(match => (match[1] ?? "").split(" "));
    expect(wanted.filter(id => !ids.has(id) && id !== "h")).toEqual([]);
  });
});

describe("lists of workflows", () => {
  it("tells details under a point from the points of a workflow", () => {
    expect(html(<DashList items={["A report"]} />)).toContain('<ul class="dash-list">');
    expect(html(<DashList quiet items={[<b key="b">Item</b>]} />)).toMatch(/^<ul><li><b>Item<\/b>/);
  });
  it("has no link inside a link and keeps the language of the title", () => {
    const text = html(<SaveEntry title="Debug" href="/debug" lang="en" summary="Text" level="h2" save={<BookmarkButton saved={false} label="Save: Debug" onToggle={nothing} />} />);
    expect(text).toContain('<h2 lang="en"><a href="/debug">Debug</a></h2>');
    expect(text.match(/<a /g)).toHaveLength(1);
    expect(text).toMatch(/aria-pressed="false"[^>]*aria-label="Save: Debug"/);
  });
  it("keeps the meaning of the table and says how it is sorted", () => {
    const text = html(<WorkflowTable labelledBy="h" heads={heads} sorted={{ column: "minutes", direction: "descending" }} onSort={nothing}>{row}</WorkflowTable>);
    expect(text).toContain('role="table" aria-labelledby="h"');
    expect(text.match(/role="columnheader"/g)).toHaveLength(5);
    expect(text.match(/role="cell"/g)).toHaveLength(4);
    expect(text).toMatch(/data-col="minutes" aria-sort="descending"/);
    expect(text.match(/aria-sort/g)).toHaveLength(1);
    // The column of the save buttons has no order.
    expect(text.match(/<button/g)).toHaveLength(4);
    expect(text).toContain('<span class="said">Development: </span>');
  });
  it("counts as a list and hides the drawn numbers", () => {
    const text = html(every.PathOrder);
    expect(text).toContain('<b aria-hidden="true">1</b><svg');
    // Nothing follows the last one.
    expect(text).toContain('<b aria-hidden="true">2</b><div>');
  });
  it("says numbers of topics with their unit", () => expect(html(every.TopicNav)).toContain('Bugs<small><span class="said">, </span>3<span class="said"> workflows</span></small>'));
  it("leaves out an empty list of links", () => expect(html(<SectionLinks links={[]} />)).toBe(""));
});

describe("steps", () => {
  it("locks the action with its reason, and tells when it is free", () => {
    const locked = html(<StepAction label="Complete" missing="1 left" ready="All done" onPress={nothing} />);
    const why = /aria-describedby="([^"]+)"/.exec(locked)?.[1];
    expect(locked).toContain('aria-disabled="true"');
    expect(locked).toContain(`<p id="${why}" role="status">1 left</p>`);
    const free = html(<StepAction label="Complete" ready="All done" onPress={nothing} />);
    expect(free).not.toContain("aria-disabled");
    expect(free).toContain('class="said" role="status">All done</p>');
    expect(html(<StepAction label="Start" note="Opens the first step" onPress={nothing} />)).toMatch(/<p id="[^"]+" role="status">Opens the first step<\/p>/);
  });
  it("shows the choice by state and words", () => {
    const text = html(<DecisionOptions label="Choose" options={options} leadsLabel="Leads to:" chosen="a" chosenLabel="Chosen" onChoose={nothing} />);
    expect(text).toMatch(/aria-pressed="true"[^>]*><strong>Stable<\/strong>.*Chosen/);
    // Where it leads is a part of its name, so it is not said again as a description.
    expect(text).not.toContain("aria-describedby");
    expect(text.match(/aria-pressed="false"/g)).toHaveLength(1);
    expect(text).not.toContain("aria-disabled");
  });
  it("names the language of the choices only", () => {
    const text = html(<DecisionOptions label="Chọn" lang="en" options={options} leadsLabel="Dẫn đến:" chosen="a" chosenLabel="Đã chọn" onChoose={nothing} />);
    expect(text.match(/lang="en"/g)).toHaveLength(4);
    expect(text).toContain('<strong lang="en">Stable</strong>');
    expect(text).toContain('>Dẫn đến: <span lang="en">Reduce</span></small>');
    expect(text).not.toMatch(/<button[^>]*lang=/);
  });
  it("keeps the workflow in the name of a bookmark with words, and locks it with a reason", () => {
    const text = html(<BookmarkButton saved={false} words="Save workflow" workflow="Debug" lockedBy="why" onToggle={nothing} />);
    expect(text).toContain('aria-label="Save workflow: Debug"');
    expect(html(<BookmarkButton saved={false} label="Save: Debug" lockedBy="why" onToggle={nothing} />)).toMatch(/aria-disabled="true" aria-describedby="why"/);
    expect(text).toMatch(/aria-disabled="true" aria-describedby="why"/);
  });
  it("locks all choices with a reason", () => {
    const text = html(<><DecisionOptions label="Choose" options={options} leadsLabel="Leads to:" chosenLabel="Chosen" onChoose={nothing} lockedBy="why" /><p id="why">Reading ahead</p></>);
    expect(text.match(/aria-disabled="true"/g)).toHaveLength(2);
    expect(text.match(/aria-describedby="why"/g)).toHaveLength(2);
  });
  it("ends a checkpoint with the confirmation and can be read only", () => {
    const text = html(<Checkpoint legend="Checkpoint" items={items} disabled onToggle={nothing} confirm={{ label: "I compared", checked: true, onChange: nothing }} />);
    expect(text).toContain('<fieldset class="checklist" disabled=""><legend>Checkpoint</legend>');
    expect(text.indexOf("I compared")).toBeGreaterThan(text.indexOf("Signals noted"));
    expect(text.match(/type="checkbox"/g)).toHaveLength(3);
  });
  it("takes the focus on the heading of a step", () => expect(html(<StepHeading title="Reduce" lang="en" />)).toContain('<h2 tabindex="-1" lang="en">'));
});

describe("SiteHeader", () => {
  const text = html(<SiteHeader {...header} />);
  it("begins with the link past itself", () => expect(text.startsWith('<a class="skip" href="#main">Skip</a><header')).toBe(true));
  it("marks where the reader is", () => {
    expect(text.match(/href="\/explore" aria-current="location"/g)).toHaveLength(2);
    expect(text).toContain('href="/explore/ai" aria-current="page"');
  });
  it("opens search and menu with what they need", () => {
    expect(text).toContain('aria-haspopup="dialog" aria-keyshortcuts="Control+K"');
    expect(html(<SiteHeader {...header} search={{ label: "Search", keys: "Meta+K", onOpen: nothing }} />)).toContain('aria-keyshortcuts="Meta+K"');
    const menu = /class="menu-button" aria-expanded="false" aria-controls="([^"]+)"/.exec(text)?.[1];
    expect(text).toContain(`<div id="${menu}" class="menu">`);
  });
  it("names the language in itself, and leaves it out where there is no other", () => {
    expect(text).toContain('href="/en" hrefLang="en" lang="en">English</a>');
    expect(html(<SiteHeader {...header} language={undefined} />)).not.toContain("hrefLang");
  });
});

describe("SearchDialog", () => {
  it("is a combobox that points at the selected result", () => {
    const text = html(search());
    const active = /aria-activedescendant="([^"]+)"/.exec(text)?.[1];
    expect(text).toMatch(new RegExp(`<a id="${active}" href="/x" role="option" tabindex="-1" aria-selected="true"`));
    expect(text.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(text).toContain('role="combobox" aria-expanded="true"');
    expect(text).toContain('<output class="said">2 results</output>');
  });
  it("points at nothing when nothing is found", () => {
    const text = html(search({ groups: [], message: <p>Nothing</p> }));
    expect(text).not.toContain("aria-activedescendant");
    expect(text).toContain('aria-expanded="false"');
    expect(text).toContain('<div class="search-message"><p>Nothing</p></div>');
  });
});
