/** Shared parts. Every page uses these; a page adds layout, never another kind of button, field or list. */
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { formatMinutes, type Locale } from "../../../../apps/web/src/i18n/locale";
import { workspaceTexts } from "../../../../apps/web/src/i18n/workspace";
import { type Block, definition, type Item, label } from "./data";
import { Figure, type StepState } from "./drawings";
import { stepRange } from "./route";
import { to, usePlace } from "./router";
import { bookmark, bookmarks, box, changed, useStore } from "./store";

const TEXT = {
  vi: { close: "Đóng", cancel: "Không, giữ nguyên", plain: "Văn bản", undo: "Hoàn tác" },
  en: { close: "Close", cancel: "No, keep it", plain: "Text", undo: "Undo" },
};

const ICON = {
  search: <><circle cx="8.5" cy="8.5" r="5.5" /><path d="m12.5 12.5 5 5" /></>, save: <path d="M5 2.5h10v15l-5-4-5 4z" />, saved: <path className="solid" d="M5 2.5h10v15l-5-4-5 4z" />,
  link: <path d="M8 12.5 12.5 8M9 6l2.5-2.5a3.5 3.5 0 0 1 5 5L14 11M11 14l-2.5 2.5a3.5 3.5 0 0 1-5-5L6 9" />, reset: <path d="M4 10a6 6 0 1 0 2-4.5L3.5 8M3.5 3.5V8H8" />,
  next: <path d="M2.5 10h14M12 5l5 5-5 5" />, back: <path d="M17.5 10h-14M8 5l-5 5 5 5" />, down: <path d="m4.5 7.5 5.5 5.5 5.5-5.5" />, check: <path d="m3.5 10.5 4 4 9-10" />, close: <path d="m4 4 12 12M16 4 4 16" />,
  map: <path d="M10 1.5V6M10 6C3.5 7.5 3.5 12.5 10 14M10 6c6.5 1.5 6.5 6.5 0 8M10 14v4.5" />, theme: <><circle cx="10" cy="10" r="7" /><path className="solid" d="M10 3a7 7 0 0 1 0 14z" /></>, menu: <path d="M2.5 6h15M2.5 14h15" />,
  filter: <path d="M2.5 5.5h15M5.5 10h9M8.5 14.5h3" />, warning: <><path d="M10 3 18 16.5H2z" /><path d="M10 8v4M10 14v.6" /></>, copy: <><rect x="6.5" y="6.5" width="10.5" height="10.5" rx="2.5" /><path d="M13.5 6.5v-1A2.5 2.5 0 0 0 11 3H5.5A2.5 2.5 0 0 0 3 5.5V11a2.5 2.5 0 0 0 2.5 2.5h1" /></>,
  tip: <path d="M10 2.5a5.5 5.5 0 0 0-3 10.1V15h6v-2.4a5.5 5.5 0 0 0-3-10.1zM8 17.5h4" />, system: <><rect x="2.5" y="3.5" width="15" height="10" rx="2.5" /><path d="M7 17h6" /></>, light: <><circle cx="10" cy="10" r="3.75" /><path d="M10 1.75v1.5M10 16.75v1.5M1.75 10h1.5M16.75 10h1.5M4.2 4.2l1 1M14.8 14.8l1 1M4.2 15.8l1-1M14.8 5.2l1-1" /></>, dark: <path d="M16.5 12A7 7 0 0 1 8 3.5 7 7 0 1 0 16.5 12z" />, enter: <path d="M16.5 4v5a3 3 0 0 1-3 3H4M7.5 8.5 4 12l3.5 3.5" />,
};
export type IconName = keyof typeof ICON;
export const Icon = ({ name }: { name: IconName }) => <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">{ICON[name]}</svg>;

/** Signs of the three fields. The name always stands beside the sign. */
export const Sign = ({ field }: { field: string }) => <span className="sign" data-field={field} aria-hidden="true">{field === "ai" ? <span className="near"><b>~</b><b>~</b></span> : field === "development" ? "{ }" : "¶"}</span>;

type Button = ButtonHTMLAttributes<HTMLButtonElement> & { icon?: IconName; iconEnd?: IconName; look?: "main" | "plain" | "text"; busy?: boolean };
const inner = (icon?: IconName, children?: ReactNode, end?: IconName) => <>{icon && <Icon name={icon} />}{children && <span>{children}</span>}{end && <Icon name={end} />}</>;
/** main: one per view. plain: outlined, beside it. text: everything else. A locked button stays in the tab order (aria-disabled) and says why through aria-describedby. */
export const Button = ({ icon, iconEnd, look = "main", busy, children, className = "", ...rest }: Button) => <button type="button" className={`button ${look} ${className}`} aria-busy={busy || undefined} {...rest}>{inner(icon, children, iconEnd)}</button>;
export const ButtonLink = ({ href, icon, iconEnd, look = "main", children, className = "" }: { href: string; icon?: IconName; iconEnd?: IconName; look?: Button["look"]; children: ReactNode; className?: string }) => <a href={href} className={`button ${look} ${className}`}>{inner(icon, children, iconEnd)}</a>;
export const IconButton = ({ icon, label, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) => <button type="button" className="icon-button" aria-label={label} {...rest}><Icon name={icon} /><Tooltip>{label}</Tooltip></button>;
/** Repeats the name of an icon button for people who see. CSS shows it on hover and keyboard focus; the pointer may rest on it; Escape hides it until the next move. */
export const Tooltip = ({ children }: { children: ReactNode }) => <span className="tooltip" aria-hidden="true">{children}</span>;
addEventListener("keydown", e => { if (e.key === "Escape") document.documentElement.dataset.tips = "off"; });
for (const type of ["pointerover", "focusin"]) addEventListener(type, () => { delete document.documentElement.dataset.tips; });

export const SearchField = ({ label, hideLabel, action, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hideLabel?: boolean; action?: ReactNode }) => { const id = useId(); return <div className="search-field"><label htmlFor={id} className={hideLabel ? "said" : ""}>{label}</label><input id={id} type="search" autoComplete="off" {...rest} />{action ?? <span className="search-sign"><Icon name="search" /></span>}</div>; };
export const Select = ({ label, options, any, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; any?: string; options: { id: string; label: string }[] }) => { const id = useId(); return <span className="select"><label htmlFor={id}>{label}</label><select id={id} {...rest}>{any !== undefined && <option value="">{any}</option>}{options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select></span>; };
/** Text field. The hint stays; an error stands under it, is read out with the field and is never only a color. */
export const Field = ({ label, hint, error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) => { const id = useId(); return <div className="field"><label htmlFor={id}>{label}</label><input id={id} aria-invalid={!!error || undefined} aria-describedby={hint || error ? `${id}-help` : undefined} {...rest} /><div id={`${id}-help`} className="field-help">{hint && <p>{hint}</p>}{error && <p className="field-error"><Icon name="warning" />{error}</p>}</div></div>; };
type Tick = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode; note?: ReactNode; missing?: boolean };
const tick = (type: "checkbox" | "radio", { label, note, missing, ...rest }: Tick) => <label className="check" data-missing={missing || undefined}><input type={type} {...rest} /><span><span className="check-name">{label}</span>{note && <small>{note}</small>}</span></label>;
/** One item of a checklist. `note`: "Bắt buộc". `missing`: asked for after an attempt to go on. */
export const Check = (p: Tick) => tick("checkbox", p);
/** One radio choice, square on its corner like the decision on the map. Put several into a <fieldset className="choices"> with a legend and one `name`. */
export const Choice = (p: Tick) => tick("radio", p);
/** Button that opens a small panel under it. Closes with Escape, a press outside, or when focus leaves. */
export function Dropdown({ label, icon, children, end, iconOnly }: { label: string; icon?: IconName; iconOnly?: boolean; end?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), id = useId();
  useEffect(() => { if (!open) return; const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; addEventListener("pointerdown", out); addEventListener("focusin", out); return () => { removeEventListener("pointerdown", out); removeEventListener("focusin", out); }; }, [open]);
  const shared = { "aria-expanded": open, "aria-controls": open ? id : undefined, onClick: () => setOpen(!open) };
  return <div className="dropdown" ref={box} onKeyDown={e => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); box.current?.querySelector("button")?.focus(); } }}>
    {iconOnly && icon ? <IconButton icon={icon} label={label} {...shared} /> : <Button look="plain" icon={icon} iconEnd="down" {...shared}>{label}</Button>}
    {open && <div id={id} className="dropdown-panel" data-end={end || undefined}>{children}</div>}
  </div>;
}

/** Choice between a few views. Buttons with aria-pressed, not ARIA tabs, because they change a view of the same content. */
export const Switch = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void }) => <div className="switch" role="group" aria-label={label}>{options.map(o => <button type="button" key={o.id} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>{o.label}</button>)}</div>;
/** The same choice as a list with a tick, for a dropdown. */
export const Options = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string; icon?: IconName }[]; onChange: (v: T) => void }) => <div className="options" role="group" aria-label={label}>{options.map(o => <button type="button" key={o.id} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>{o.icon && <Icon name={o.icon} />}<span>{o.label}</span>{o.id === value && <Icon name="check" />}</button>)}</div>;
export const Chip = ({ children, onRemove, removeLabel }: { children: ReactNode; onRemove: () => void; removeLabel: string }) => <button type="button" className="chip" onClick={onRemove} aria-label={removeLabel}><span>{children}</span><Icon name="close" /></button>;
/** role="status" region: it must stay mounted; only its text changes. */
export const Notice = ({ kind = "info", title, children, actions }: { kind?: "info" | "warning" | "error" | "success"; title?: string; children?: ReactNode; actions?: ReactNode }) => <div className="notice" data-kind={kind} role={kind === "error" ? "alert" : undefined}>{kind !== "info" && <Icon name={kind === "success" ? "check" : "warning"} />}<div>{title && <strong>{title}</strong>}{children && <p>{children}</p>}{actions && <p className="actions">{actions}</p>}</div></div>;
export const Lines = ({ n = 3 }: { n?: number }) => <div className="skeleton" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</div>;
/** Words first: the lines only hold the room. */
export const Loading = ({ children, n }: { children: ReactNode; n?: number }) => <div className="loading" aria-busy="true"><p>{children}</p><Lines n={n} /></div>;
/** Nothing here: one sentence and a way on. No picture. */
export const Empty = ({ title, children, actions, level: H = "h3" }: { title: string; children?: ReactNode; actions?: ReactNode; level?: "h2" | "h3" | "p" }) => <div className="empty"><H className="empty-title">{title}</H>{children && <p>{children}</p>}{actions && <div className="empty-actions">{actions}</div>}</div>;
/** One piece for each step on the way; `maybe` while the way is still open. `text` says the same in words. */
export const Progress = ({ label, text, states, field }: { label: string; text: string; states: (StepState | "maybe")[]; field?: string }) => <div className="progress" data-field={field}><div className="progress-line" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={states.length} aria-valuenow={states.filter(s => s === "done").length} aria-valuetext={text}>{states.map((s, i) => <i key={i} data-state={s} />)}</div><span>{text}</span></div>;
/** Keys without Ctrl (/, J, K, X) can be switched off everywhere at once, because they disturb speech input. */
export const useKeys = () => { useStore(); return [box.getItem("keys") !== "off", (on: boolean) => { if (on) box.removeItem("keys"); else box.setItem("keys", "off"); changed(); }] as const; };
export const Key = ({ children }: { children: string }) => <kbd>{children}</kbd>;
export const Crumbs = ({ label, items }: { label: string; items: [string, string][] }) => <nav className="crumbs" aria-label={label}><ol>{items.map(([href, name]) => <li key={href}><a href={href}>{name}</a></li>)}</ol></nav>;

/** Native modal dialog: traps focus, closes with Escape and on the backdrop, gives focus back. */
export function Dialog({ open, onClose, label, className = "", head, role, children }: { open: boolean; onClose: () => void; label: string; className?: string; /** Shows the label as a title with a close button. */ head?: boolean; role?: "alertdialog"; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), { close } = TEXT[usePlace().locale];
  useEffect(() => { const d = ref.current!; if (open && !d.open) { d.showModal(); d.querySelector<HTMLElement>("[data-first]")?.focus(); } else if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} role={role} className={`dialog ${className}`} aria-label={label} onClose={onClose} onClick={e => { if (e.target === ref.current) onClose(); }}>{open && <>{head && <header className="dialog-head"><h2>{label}</h2><IconButton icon="close" label={close} onClick={onClose} /></header>}{children}</>}</dialog>;
}
/** Asks before something is lost. The question names what is lost, the button names the act, and focus starts on the safe answer. */
export function ConfirmDialog({ open, title, children, action, cancel, onConfirm, onClose }: { open: boolean; title: string; children?: ReactNode; action: string; cancel?: string; onConfirm: () => void; onClose: () => void }) {
  const text = TEXT[usePlace().locale];
  return <Dialog open={open} onClose={onClose} label={title} role="alertdialog" className="confirm"><ConfirmBody title={title} action={action} cancel={cancel ?? text.cancel} onConfirm={() => { onConfirm(); onClose(); }} onClose={onClose}>{children}</ConfirmBody></Dialog>;
}
export const ConfirmBody = ({ title, children, action, cancel, onConfirm, onClose }: { title: string; children?: ReactNode; action: string; cancel: string; onConfirm: () => void; onClose: () => void }) => <><h2>{title}</h2>{children && <div className="confirm-text">{children}</div>}<div className="confirm-actions"><Button onClick={onConfirm}>{action}</Button><Button look="plain" data-first="" onClick={onClose}>{cancel}</Button></div></>;

type Message = { id: number; text: string; undo?: () => void; undoLabel?: string; kind?: "success" | "error" };
let shown: Message | null = null, count = 0; const watchers = new Set<() => void>();
const show = (t: Message | null) => { shown = t; for (const f of watchers) f(); };
/** Says what has just happened, one message at a time. With `undo` it stays until it is used, closed, replaced or the page changes; without, it leaves after 6 seconds. */
export const toast = (text: string, more: Omit<Message, "id" | "text"> = {}) => show({ id: ++count, text, ...more });
export const dismissToast = () => show(null);
/** Mounted once, in the shell. The status region is always there; only its content changes. */
export function Toasts() {
  const now = useSyncExternalStore(f => { watchers.add(f); return () => watchers.delete(f); }, () => shown), { locale, path } = usePlace(), at = useRef(path);
  useEffect(() => { if (!now || now.undo) return; const t = setTimeout(dismissToast, 6000); return () => clearTimeout(t); }, [now]);
  useEffect(() => { if (at.current !== path) { at.current = path; if (shown?.undo) dismissToast(); } }, [path]);
  return <div className="toasts" role="status">{now && <Toast key={now.id} t={now} l={locale} />}</div>;
}
export const Toast = ({ t, l }: { t: Message; l: Locale }) => <div className="toast"><Icon name={t.kind === "error" ? "warning" : "check"} /><span>{t.text}</span>{t.undo && <button type="button" className="toast-undo" onClick={() => { t.undo?.(); dismissToast(); }}>{t.undoLabel ?? TEXT[l].undo}</button>}<IconButton icon="close" label={TEXT[l].close} onClick={dismissToast} /></div>;

const LANG: Record<string, string> = { js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", json: "JSON", python: "Python", bash: "Bash", sh: "Shell", sql: "SQL", csv: "CSV", yaml: "YAML", html: "HTML", css: "CSS", md: "Markdown", markdown: "Markdown", http: "HTTP", ini: "INI", dockerfile: "Dockerfile", promql: "PromQL", diff: "Diff" };
/** Code or a prompt, with one button that copies it. Code keeps its lines and scrolls inside; a prompt wraps, because it is read. */
export function Code({ l, value, lang, title, prompt }: { l: Locale; value: string; lang?: string; title?: string; prompt?: boolean }) {
  const text = workspaceTexts[l], [said, setSaid] = useState<"" | "copied" | "copyFailed">(""), pre = useRef<HTMLPreElement>(null), [scrolls, setScrolls] = useState(false), name = title ?? (!lang || lang === "text" ? TEXT[l].plain : LANG[lang] ?? lang);
  // Only what scrolls gets a stop for the keyboard. The late font widens the text without a change of the box, so measure again then.
  useEffect(() => { const el = pre.current!, measure = () => setScrolls(el.scrollWidth > el.clientWidth + 1), o = new ResizeObserver(measure); o.observe(el); void document.fonts.ready.then(measure); return () => o.disconnect(); }, []);
  useEffect(() => { if (said !== "copied") return; const t = setTimeout(() => setSaid(""), 4000); return () => clearTimeout(t); }, [said]);
  const copy = async () => { try { await navigator.clipboard.writeText(value); setSaid("copied"); } catch { setSaid("copyFailed"); getSelection()?.selectAllChildren(pre.current!); } };
  return <figure className="code" data-kind={prompt ? "prompt" : undefined}><figcaption><span>{name}</span><Button look="text" icon={said === "copied" ? "check" : "copy"} onClick={copy} aria-label={`${text.copy}: ${name}`}>{said === "copied" ? text.copied : text.copy}</Button></figcaption>
    <output className={said === "copyFailed" ? "code-said" : "said"}>{said && text[said]}</output>
    <pre ref={pre} {...(scrolls ? { tabIndex: 0, role: "group", "aria-label": name } : {})}><code>{value}</code></pre></figure>;
}
type CalloutKind = "Tip" | "Warning" | "ExpectedOutput" | "PromptBlock";
/** Tip: beside the work. Warning: read before acting. ExpectedOutput: what the reader compares with. */
export const Callout = ({ kind, title, children }: { kind: CalloutKind; title: string; children: ReactNode }) => <div className="callout" role="note" data-kind={kind}><p className="callout-title">{(kind === "Tip" || kind === "Warning") && <Icon name={kind === "Tip" ? "tip" : "warning"} />}{title}</p><div>{children}</div></div>;
function block(l: Locale, b: Block, i: number, level: number): ReactNode {
  const inside = () => b.children?.map((c, k) => block(l, c, k, level)), H = `h${level + ((b.depth ?? 2) <= 2 ? 0 : 1)}` as "h3";
  switch (b.type) {
    case "text": return b.value; case "heading": return <H key={i}>{inside()}</H>; case "paragraph": return <p key={i}>{inside()}</p>;
    case "strong": return <strong key={i}>{inside()}</strong>; case "emphasis": return <em key={i}>{inside()}</em>; case "inlineCode": return <code key={i}>{b.value}</code>;
    case "code": return <Code key={i} l={l} value={b.value ?? ""} lang={b.lang} />; case "list": return b.ordered ? <ol key={i}>{inside()}</ol> : <ul key={i}>{inside()}</ul>; case "listItem": return <li key={i}>{inside()}</li>;
    case "break": return <br key={i} />; case "thematicBreak": return <hr key={i} />; case "link": return <a key={i} href={b.url}>{inside()}</a>;
    case "component": {
      const names = workspaceTexts[l].blocks, name = b.name && Object.hasOwn(names, b.name) ? b.title || names[b.name] : undefined, [first, second] = b.children ?? []; if (!name) return null;
      return b.name === "PromptBlock" && first?.type === "code" && !second ? <Code key={i} l={l} value={first.value ?? ""} title={name} prompt /> : <Callout key={i} kind={b.name as CalloutKind} title={name}>{inside()}</Callout>;
    }
    default: return null;
  }
}
/** Content blocks of a step in the reading face. `level`: rank of the first heading inside; 3 under a step title that is an h2. `lang` when the text is not in the language of the page. */
export const Prose = ({ l, blocks, level = 3, lang }: { l: Locale; blocks: Block[]; level?: 2 | 3 | 4; lang?: Locale }) => <div className="prose" lang={lang}>{blocks.map((b, i) => block(l, b, i, level))}</div>;

export const Bookmark = ({ l, item, named }: { l: Locale; item: { id: string; title: string }; named?: boolean }) => { useStore(); const on = (bookmarks(l).ids as string[]).includes(item.id), word = l === "vi" ? (on ? "Đã lưu" : "Lưu") : on ? "Saved" : "Save";
  return named ? <Button look="text" icon={on ? "saved" : "save"} aria-pressed={on} onClick={() => bookmark(item.id, !on, l)}>{word} workflow</Button> : <IconButton icon={on ? "saved" : "save"} label={`${word}: ${item.title}`} aria-pressed={on} onClick={() => bookmark(item.id, !on, l)} />; };

export const steps = (l: Locale, id: string) => { const [a, b] = stepRange(definition(l, id)!); const n = a === b ? `${a}` : `${a}–${b}`; return l === "vi" ? `${n} bước` : n === "1" ? "1 step" : `${n} steps`; };
/** Only what helps to choose: length, time, level. The field is told by its sign, or by the section the item stands in. */
export const Facts = ({ l, item, field }: { l: Locale; item: Item; field?: boolean }) => <span className="facts">{field && <span><Sign field={item.domain} />{label(l, "domains", item.domain)}</span>}<span>{steps(l, item.id)}</span><span>{formatMinutes(l, item.estimatedMinutes)}</span><span>{label(l, "difficulties", item.difficulty)}</span></span>;
/** The list item used everywhere: title, optional summary, figure and facts. No box. */
export const Entry = ({ l, item, summary, field, save, lead, level: H = "h3" }: { l: Locale; item: Item; summary?: boolean; field?: boolean; save?: boolean; /** The one that is named first: larger title and figure. */ lead?: boolean; level?: "h2" | "h3" | "h4" }) => <article className="entry" data-field={item.domain} data-lead={lead || undefined}>
  <H lang={item.lang}><a href={to(l, `workflows/${item.id}`)}>{item.title}</a></H>{summary && <p lang={item.lang}>{item.summary}</p>}
  <div className="entry-foot"><Figure w={definition(l, item.id)!} step={lead ? 20 : undefined} /><Facts l={l} item={item} field={field} />{save && <Bookmark l={l} item={item} />}</div></article>;
