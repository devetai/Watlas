import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Breadcrumb } from "../src/primitives/breadcrumb";
import { Button, ButtonLink } from "../src/primitives/button";
import { Callout } from "../src/primitives/callout";
import { Checkbox } from "../src/primitives/checkbox";
import { Chip } from "../src/primitives/chip";
import { ChoiceGroup } from "../src/primitives/choice";
import { Code } from "../src/primitives/code";
import { ConfirmDialog, ConfirmQuestion } from "../src/primitives/confirm-dialog";
import { Dialog } from "../src/primitives/dialog";
import { DialogHead } from "../src/primitives/dialog-head";
import { Dropdown } from "../src/primitives/dropdown";
import { Empty } from "../src/primitives/empty";
import { Icon, iconNames } from "../src/primitives/icon";
import { IconButton } from "../src/primitives/icon-button";
import { Key } from "../src/primitives/key";
import { Link } from "../src/primitives/link";
import { Loading } from "../src/primitives/loading";
import { Notice } from "../src/primitives/notice";
import { OptionList } from "../src/primitives/option-list";
import { Pagination } from "../src/primitives/pagination";
import { Progress } from "../src/primitives/progress";
import { Prose } from "../src/primitives/prose";
import { SearchField } from "../src/primitives/search-field";
import { Segmented } from "../src/primitives/segmented";
import { SegmentedPanels } from "../src/primitives/segmented-panels";
import { Select } from "../src/primitives/select";
import { Sign } from "../src/primitives/sign";
import { TextField } from "../src/primitives/text-field";
import { Toast, Toasts } from "../src/primitives/toast";
import { VisuallyHidden } from "../src/primitives/visually-hidden";

const html = (element: ReactNode) => renderToStaticMarkup(element);
/** Value of an attribute of the first element with this name. */
const attribute = (text: string, element: string, name: string) => new RegExp(`<${element}\\b[^>]*?\\s${name}="([^"]*)"`).exec(text)?.[1];
const nothing = () => {};
const choices = [{ value: "a", label: "First" }, { value: "b", label: "Second" }];

const every: Record<string, ReactNode> = {
  Breadcrumb: <Breadcrumb label="Path" items={[{ href: "/", label: "Home" }]} />,
  Button: <Button icon="reset">Reset</Button>,
  ButtonLink: <ButtonLink href="/">Home</ButtonLink>,
  Callout: <Callout kind="tip" title="Tip">Text</Callout>,
  Checkbox: <Checkbox label="Done" />,
  Chip: <Chip removeLabel="Remove AI">AI</Chip>,
  ChoiceGroup: <ChoiceGroup legend="Which?" options={choices} />,
  Code: <Code title="Bash" value="ls" labels={{ copy: "Copy", copied: "Copied", failed: "Press Ctrl+C" }} />,
  ConfirmDialog: <ConfirmDialog open={false} title="Delete?" action="Delete" cancel="Keep" onConfirm={nothing} onClose={nothing} />,
  ConfirmQuestion: <ConfirmQuestion title="Delete?" action="Delete" cancel="Keep" onConfirm={nothing} onClose={nothing} />,
  Dialog: <Dialog open label="Map" onClose={nothing}>Text</Dialog>,
  DialogHead: <DialogHead title="Map" closeLabel="Close" onClose={nothing} />,
  Dropdown: <Dropdown label="View">Text</Dropdown>,
  Empty: <Empty title="Nothing" />,
  Icon: <Icon name="map" />,
  IconButton: <IconButton icon="close" label="Close" />,
  Key: <Key>K</Key>,
  Link: <Link href="/" quiet alone>Home</Link>,
  Loading: <Loading>Loading</Loading>,
  Notice: <Notice kind="error" title="Failed" actions={<Button look="text">Retry</Button>}>Text</Notice>,
  OptionList: <OptionList label="View" value="a" options={choices} onChange={nothing} />,
  Pagination: <Pagination label="Pages" pages={[{ href: "?page=1", number: "1", label: "Page 1", current: true }]} next={{ href: "?page=2", label: "Next" }} />,
  Progress: <Progress label="Progress" text="1 of 2" states={["done", "open"]} />,
  Prose: <Prose lang="en"><p>Text</p></Prose>,
  SearchField: <SearchField label="Search" />,
  Segmented: <Segmented label="View" value="a" options={choices} onChange={nothing} />,
  SegmentedPanels: <SegmentedPanels label="Sample" name="sample" options={choices.map(choice => ({ ...choice, panel: choice.value }))} />,
  Select: <Select label="Field" options={choices} />,
  Sign: <Sign field="ai" />,
  TextField: <TextField label="Name" />,
  Toast: <Toast text="Saved" closeLabel="Close" onClose={nothing} />,
  Toasts: <Toasts closeLabel="Close" />,
  VisuallyHidden: <VisuallyHidden>Words</VisuallyHidden>
};

describe("every primitive", () => {
  it.each(Object.entries(every))("%s renders without a browser, without style attributes and without empty classes", (_, element) => {
    const text = html(element);
    expect(text).not.toBe("");
    expect(text).not.toMatch(/\sstyle=/);
    expect(text).not.toMatch(/class="(\s|undefined|")/);
    // A button without a type sends the form around it.
    for (const button of text.match(/<button\b[^>]*>/g) ?? []) expect(button).toContain('type="button"');
    for (const svg of text.match(/<svg\b[^>]*>/g) ?? []) expect(svg).toContain('aria-hidden="true"');
  });
});

describe("Button", () => {
  it("is locked with a reason and stays in the tab order", () => {
    const text = html(<Button lockedBy="why" aria-describedby="more">Go</Button>);
    expect(attribute(text, "button", "aria-disabled")).toBe("true");
    expect(attribute(text, "button", "aria-describedby")).toBe("more why");
    expect(text).not.toMatch(/\sdisabled/);
  });
  it("has a large form for the one action of a page", () => expect(attribute(html(<Button size="large">Go</Button>), "button", "data-size")).toBe("large"));
  it("says that it is working", () => expect(attribute(html(<Button busy>Go</Button>), "button", "aria-busy")).toBe("true"));
  it("passes attributes on", () => {
    const text = html(<Button look="plain" type="submit" className="home-go" id="go" aria-expanded={false}>Go</Button>);
    expect(attribute(text, "button", "class")).toBe("button plain home-go");
    expect(attribute(text, "button", "type")).toBe("submit");
    expect(attribute(text, "button", "aria-expanded")).toBe("false");
  });
  it("is a link when it leads to a page", () => expect(html(<ButtonLink href="/x">Go</ButtonLink>)).toBe('<a href="/x" class="button main"><span>Go</span></a>'));
});

describe("names", () => {
  it("gives an icon button its name, and the tooltip only repeats it", () => {
    const text = html(<IconButton icon="saved" label="Saved" aria-pressed />);
    expect(attribute(text, "button", "aria-label")).toBe("Saved");
    expect(attribute(text, "button", "aria-pressed")).toBe("true");
    expect(text).toContain('<span class="tooltip" aria-hidden="true">Saved</span>');
  });
  it.each([
    ["input", <SearchField key="a" label="Search" hideLabel />],
    ["input", <TextField key="b" label="Name" />],
    ["select", <Select key="c" label="Field" options={choices} any="all" />]
  ])("ties the label to the %s", (element, field) => {
    const text = html(field);
    expect(attribute(text, element, "id")).toBeTruthy();
    expect(attribute(text, "label", "for")).toBe(attribute(text, element, "id"));
  });
  it("keeps an id that the caller gives", () => expect(attribute(html(<TextField label="Name" id="own" />), "label", "for")).toBe("own"));
  it("names groups, bars and navigations", () => {
    expect(html(<Segmented label="View" value="a" options={choices} onChange={nothing} />)).toContain('role="group" aria-label="View"');
    expect(html(<Breadcrumb label="Path" items={[]} />)).toContain('<nav class="crumbs" aria-label="Path">');
  });
  it("draws every icon", () => expect(iconNames.every(name => /<(path|circle|rect)/.test(html(<Icon name={name} />)))).toBe(true));
});

describe("states", () => {
  it("has every panel in the page and one chosen radio, so the choice needs no script", () => {
    const text = html(every.SegmentedPanels);
    expect(text).toContain('<legend class="said">Sample</legend>');
    expect(text.match(/type="radio"/g)).toHaveLength(2);
    expect(text.match(/checked=""/g)).toHaveLength(1);
    expect(text).toContain('<div class="panel">a</div><div class="panel">b</div>');
  });
  it("reads hint and error with the field", () => {
    const text = html(<TextField label="Name" hint="Only .json" error="Wrong file" />);
    const help = attribute(text, "input", "aria-describedby");
    expect(attribute(text, "input", "aria-invalid")).toBe("true");
    expect(text).toContain(`<div id="${help}" class="field-help"><p>Only .json</p>`);
    expect(html(<TextField label="Name" />)).not.toMatch(/aria-(invalid|describedby)/);
  });
  it("marks a missing item in the box as well", () => {
    const text = html(<Checkbox label="Done" note="Required, missing" missing />);
    expect(text).toContain("data-missing");
    expect(attribute(text, "input", "aria-invalid")).toBe("true");
  });
  it("gives the radios of a group one name, and each group its own", () => {
    const text = html(<><ChoiceGroup legend="One" options={choices} defaultValue="b" /><ChoiceGroup legend="Two" options={choices} /></>);
    const names = [...text.matchAll(/ name="([^"]+)"/g)].map(match => match[1]);
    expect(names).toHaveLength(4);
    expect(new Set(names).size).toBe(2);
    expect(text.match(/checked/g)).toHaveLength(1);
  });
  it("presses exactly the chosen view", () => {
    for (const text of [html(<Segmented label="View" value="b" options={choices} onChange={nothing} />), html(<OptionList label="View" value="b" options={choices} onChange={nothing} />)]) {
      expect([...text.matchAll(/aria-pressed="(\w+)"/g)].map(match => match[1])).toEqual(["false", "true"]);
    }
  });
  it("counts progress in numbers and words, without steps that are not taken", () => {
    const text = html(<Progress label="Progress" text="2 of 3" states={["done", "done", "skipped", "active"]} />);
    expect(text).toContain('aria-valuemin="0" aria-valuemax="3" aria-valuenow="2" aria-valuetext="2 of 3"');
    const open = html(<Progress label="Progress" text="1 done, 3 to 4 in all" states={["done", "active", "open", "maybe"]} />);
    expect(open).toContain('aria-valuetext="1 done, 3 to 4 in all"');
    expect(open).not.toMatch(/aria-value(?:now|max)/);
  });
  it("lets only an error speak at once", () => {
    expect(html(<Notice kind="error">Failed</Notice>)).toContain('role="alert"');
    expect(html(<Notice kind="warning">Careful</Notice>)).not.toContain("role=");
    // A list or a paragraph may stand inside.
    expect(html(<Notice><ul><li>One</li></ul></Notice>)).toContain("<div><ul><li>One</li></ul></div>");
  });
  it("marks the page that is shown", () => {
    const text = html(<Pagination label="Pages" pages={[1, 2].map(n => ({ href: `?page=${n}`, number: `${n}`, label: `Page ${n} of 2`, current: n === 2 }))} previous={{ href: "?page=1", label: "Previous" }} />);
    expect(text).toMatch(/href="\?page=2" aria-label="Page 2 of 2" aria-current="page"/);
    expect(text).toContain('rel="prev"');
    expect(text).not.toContain('rel="next"');
  });
});

describe("dialogs and messages", () => {
  it("keeps a closed dialog empty and named", () => {
    const text = html(<Dialog open={false} label="Map" onClose={nothing}>Text</Dialog>);
    expect(text).toBe('<dialog class="dialog" aria-label="Map"></dialog>');
  });
  it("starts a question on the safe answer and describes it", () => {
    const text = html(<ConfirmDialog open title="Delete?" action="Delete" cancel="Keep" onConfirm={nothing} onClose={nothing}>It is lost.</ConfirmDialog>);
    expect(attribute(text, "dialog", "role")).toBe("alertdialog");
    expect(text).toMatch(/data-first=""[^>]*><span>Keep/);
    expect(text).toContain(`id="${attribute(text, "dialog", "aria-describedby")}">It is lost.`);
  });
  it("has the region of the toasts before there is a toast", () => expect(html(<Toasts closeLabel="Close" />)).toBe('<div class="toasts" role="status"></div>'));
  it("gives code no tab stop as long as it does not scroll", () => {
    const text = html(every.Code);
    expect(text).not.toContain("tabindex");
    expect(attribute(text, "button", "aria-label")).toBe("Copy: Bash");
  });
});
