import { type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";
import { SearchDialog } from "../../src/components/search-dialog";
import { BookmarkButton } from "../../src/components/bookmark-button";
import { Button } from "../../src/primitives/button";
import { ChoiceGroup } from "../../src/primitives/choice";
import { ConfirmDialog } from "../../src/primitives/confirm-dialog";
import { Dialog } from "../../src/primitives/dialog";
import { DialogHead } from "../../src/primitives/dialog-head";
import { IconButton } from "../../src/primitives/icon-button";
import { Toasts, toast } from "../../src/primitives/toast";
import "../../src/tokens/tokens.css";
import "../../src/foundations/base.css";
import "../../src/foundations/play.css";

/**
 * Situations that no page should show: a caller that refuses, a form around a locked button, a part that comes and goes.
 * showcase/build.mjs makes dist/lab.html of it. The tests open it with ?case= and read what was called from `data-log`.
 */
const log = (text: string) => {
  const { dataset } = document.body;
  dataset.log = dataset.log ? `${dataset.log}, ${text}` : text;
};

function Form() {
  return (
    <form onSubmit={event => { event.preventDefault(); log("sent"); }}>
      <input aria-label="Words" />
      <Button type="submit" lockedBy="why" onClick={() => log("asked")}>Locked</Button>
      <p id="why">One is missing.</p>
      <Button type="submit" busy onClick={() => log("acted")}>Busy</Button>
      <Button type="submit">Free</Button>
      <BookmarkButton saved={false} words="Save" workflow="Debug" lockedBy="why" onToggle={() => log("saved")} />
      <BookmarkButton saved={false} label="Save: Test" lockedBy="why" onToggle={() => log("saved")} />
      <BookmarkButton saved={false} label="Save: Read" busy onToggle={() => log("saved")} />
    </form>
  );
}

function Dialogs() {
  const [open, setOpen] = useState<"text" | "question" | "kept">();
  const [refusing, setRefusing] = useState(true);
  const close = () => {
    log("closed");
    setOpen(undefined);
  };
  return (
    <>
      <Button onClick={() => setOpen("text")}>Open text</Button>
      <Button onClick={() => setOpen("question")}>Open question</Button>
      <Button onClick={() => setOpen("kept")}>Open kept</Button>
      <Dialog open={open === "text"} onClose={close} label="Text"><DialogHead title="Text" closeLabel="Close" onClose={close} /><p>Some words that a reader selects.</p></Dialog>
      <ConfirmDialog open={open === "question"} onClose={close} onConfirm={() => log("done")} title="Delete?" action="Delete" cancel="Keep">Gone for good.</ConfirmDialog>
      <Dialog open={open === "kept"} onClose={() => { log("asked"); if (!refusing) setOpen(undefined); }} label="Kept">
        <Button onClick={() => setRefusing(false)}>Allow</Button>
      </Dialog>
    </>
  );
}

const results = [{ id: "one", href: "#one", title: "One" }, { id: "two", href: "#two", title: "Two" }];
function Search() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open search</Button>
      <SearchDialog
        open={open}
        onClose={() => { log("closed"); setOpen(false); }}
        value={value}
        onChange={setValue}
        onFollow={href => log(`follow ${href}`)}
        groups={[{ name: "Workflows", results }]}
        labels={{ region: "Search", field: "Words", placeholder: "Task", hint: "One word", clear: "Clear", close: "Close", results: "Results" }}
        status="2 results"
      />
    </>
  );
}

function Tips() {
  const [there, setThere] = useState(true);
  return (
    <>
      <Button onClick={() => setThere(!there)}>Switch</Button>
      {there && <><IconButton icon="close" label="Close" /><IconButton icon="save" label="Save" /></>}
    </>
  );
}

function Messages() {
  const [there, setThere] = useState(true);
  const again = () => toast("Saved again", { undo: { label: "Undo", onAct: () => log("undone") } });
  return (
    <>
      {there && <Button onClick={() => toast("Removed", { undo: { label: "Undo", onAct: again } })}>Remove</Button>}
      <Button onClick={() => { setThere(false); toast("Gone", { undo: { label: "Undo", onAct: () => log("undone") } }); }}>Remove row</Button>
      <Toasts closeLabel="Close" />
    </>
  );
}

function Choices() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <>
      <ChoiceGroup legend="Which?" value={value} onChange={setValue} options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />
      <Button onClick={() => setValue(null)}>None</Button>
    </>
  );
}

const CASES: Record<string, ReactNode> = { form: <Form />, dialogs: <Dialogs />, search: <Search />, tips: <Tips />, messages: <Messages />, choices: <Choices /> };
const root = document.getElementById("root");
if (root) createRoot(root).render(<main tabIndex={-1} data-ready="">{CASES[new URLSearchParams(location.search).get("case") ?? ""]}</main>);
