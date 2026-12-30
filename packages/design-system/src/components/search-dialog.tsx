import { type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject, useEffect, useId, useRef, useState } from "react";
import { Button } from "../primitives/button";
import { Dialog } from "../primitives/dialog";
import { Icon } from "../primitives/icon";
import { IconButton } from "../primitives/icon-button";
import { SearchGroup, SearchResult, type SearchResultProps } from "./search-result";
import "./search-dialog.css";

export type SearchDialogGroup = {
  name: string;
  total?: string;
  results: readonly (Pick<SearchResultProps, "href" | "title" | "lang" | "field" | "more"> & { id: string })[];
};
export type SearchDialogProps = {
  open: boolean;
  onClose: () => void;
  value: string;
  onChange: (value: string) => void;
  /** Called instead of the link. Presses for a new tab stay with the browser. */
  onFollow: (href: string) => void;
  groups: readonly SearchDialogGroup[];
  /** The groups still belong to earlier words. Enter waits for the new ones and then opens the first; with a `message` it opens nothing. */
  stale?: boolean;
  labels: {
    /** Name of the dialog. */
    region: string;
    field: string;
    placeholder: string;
    hint: string;
    clear: string;
    close: string;
    results: string;
  };
  /** The text field, for a caller whose `more` or `message` has a button that goes away when it is pressed: the focus belongs here then. */
  input?: RefObject<HTMLInputElement | null>;
  /** Number of results or "searching", for screen readers. */
  status: string;
  /** Loading, an ErrorState, or one sentence that nothing was found. */
  message?: ReactNode;
  /** Button under the list: all results. */
  more?: ReactNode;
  /** Last line: number of results and a way to the filters. */
  foot?: ReactNode;
  /** The key that opens the search, and the way to turn it off: in that line while there are no words. */
  shortcut?: ReactNode;
  /** Hints about keys, at the end of that line. */
  keys?: ReactNode;
};

/** Search over the page. It moves through the results with the arrows; what is found and where a result leads is up to the caller. */
export function SearchDialog({ open, onClose, labels, ...rest }: SearchDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label={labels.region} className="search" screen>
      <Panel {...rest} labels={labels} onClose={onClose} />
    </Dialog>
  );
}

function Panel({ onClose, value, onChange, onFollow, groups, stale, labels, status, message, more, foot, shortcut, keys, input: given }: Omit<SearchDialogProps, "open">) {
  const id = useId();
  const [chosen, setChosen] = useState(0);
  const own = useRef<HTMLInputElement>(null);
  const input = given ?? own;
  const list = useRef<HTMLDivElement>(null);
  const results = groups.flatMap(group => group.results);
  const active = Math.min(chosen, results.length - 1);
  // The selected result comes into view after a key, not after the pointer: a list that moves under the pointer selects another one.
  const [reveal, setReveal] = useState(0);
  useEffect(() => {
    if (reveal) list.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [reveal]);

  // Words can stand here before the first key: typed while the panel was loading, or left by the page before. The reader goes on at their end.
  useEffect(() => {
    const field = input.current;
    field?.setSelectionRange(field.value.length, field.value.length);
  }, [input]);

  const waits = useRef(false);
  const first = results[0]?.href;
  // biome-ignore lint/correctness/useExhaustiveDependencies: only the arrival of the results matters
  useEffect(() => {
    if (stale || !waits.current) return;
    waits.current = false;
    // Beside a message stand other ways on, not what the words asked for.
    if (first && !message) onFollow(first);
  }, [stale, first]);

  const type = (next: string) => {
    waits.current = false;
    onChange(next);
    setChosen(0);
    list.current?.scrollTo(0, 0);
  };
  const clear = () => {
    type("");
    input.current?.focus();
  };
  const press = (event: KeyboardEvent) => {
    // While Vietnamese is being composed, Enter and the arrows belong to the input method.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (stale && event.key === "Enter") {
      event.preventDefault();
      waits.current = true;
      return;
    }
    if (!results.length) return;
    const count = results.length;
    const next = { ArrowDown: (active + 1) % count, ArrowUp: (active - 1 + count) % count, Home: 0, End: count - 1 }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      setChosen(next);
      setReveal(times => times + 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const result = results[active];
      if (result) onFollow(result.href);
    }
  };
  const follow = (href: string) => (event: MouseEvent) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    onFollow(href);
  };
  let place = -1;
  return (
    <>
      <header className="search-top">
        <Icon name="search" />
        <label htmlFor={`${id}field`} className="said">{labels.field}</label>
        <input
          ref={input}
          id={`${id}field`}
          data-first=""
          type="text"
          inputMode="search"
          enterKeyHint="go"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={200}
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={`${id}list`}
          aria-autocomplete="list"
          aria-activedescendant={results.length ? `${id}${active}` : undefined}
          aria-describedby={`${id}hint`}
          placeholder={labels.placeholder}
          value={value}
          onChange={event => type(event.target.value)}
          onKeyDown={press}
        />
        {value && <Button look="text" onClick={clear}>{labels.clear}</Button>}
        <IconButton icon="close" label={labels.close} onClick={onClose} />
      </header>
      <output className="said">{status}</output>
      <p id={`${id}hint`} className="said">{labels.hint}</p>
      <div className="search-list" ref={list}>
        {message && <div className="search-message">{message}</div>}
        <div id={`${id}list`} role="listbox" aria-label={labels.results}>
          {groups.map(group => (
            <SearchGroup key={group.name} name={group.name} total={group.total}>
              {group.results.map(result => {
                const index = ++place;
                return (
                  <SearchResult
                    key={result.id}
                    id={`${id}${index}`}
                    href={result.href}
                    title={result.title}
                    lang={result.lang}
                    field={result.field}
                    more={result.more}
                    selected={index === active}
                    onPoint={() => index !== active && setChosen(index)}
                    onFollow={follow(result.href)}
                  />
                );
              })}
            </SearchGroup>
          ))}
        </div>
        {more}
      </div>
      {(foot || shortcut || keys) && (
        <footer className="search-foot">
          {foot}
          {shortcut && <span className="search-keys">{shortcut}</span>}
          {keys && <span className="search-keys end" aria-hidden="true">{keys}</span>}
        </footer>
      )}
    </>
  );
}
