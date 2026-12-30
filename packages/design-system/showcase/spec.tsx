import { type ReactNode, useEffect, useRef } from "react";
import { Code } from "../src/primitives/code";

export type Held = "hover" | "focus" | "active";
export type SpecProps = {
  /** Name of the state. */
  name: string;
  /** Holds a state on the control and on everything around it, as a real pointer does. */
  held?: Held;
  /** The element that is pointed at. */
  at?: string;
  wide?: boolean;
  children: ReactNode;
};

/** One part in one state. */
export function Spec({ name, held, at = "button, a, input, select", wide, children }: SpecProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = held && box.current?.querySelector(at);
    if (!target) return;
    for (let element: Element | null = target; element && element !== box.current; element = element.parentElement) {
      if (held === "hover" || element === target || element.matches(".search-box")) element.classList.add(`is-${held}`);
    }
  }, [held, at]);
  return (
    <div className="show-spec" data-wide={wide || undefined}>
      <div ref={box}>{children}</div>
      <p>{name}</p>
    </div>
  );
}

export const Row = ({ children }: { children: ReactNode }) => <div className="show-row">{children}</div>;
export const Two = ({ children }: { children: ReactNode }) => <div className="show-two">{children}</div>;

/** Something wider than a phone. The arrow keys move it. */
export const Scroll = ({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) => (
  // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls has to be reached with the keyboard
  <section className="show-scroll" data-wide={wide || undefined} aria-label={label} tabIndex={0}>{children}</section>
);

export type PartProps = {
  /** Name of the component. */
  name: string;
  /** Path after @watlas/design-system/. */
  path?: string;
  /** What it is for, and what it is not for. */
  note?: string;
  /** Example to copy. The import is added. */
  code?: string;
  children: ReactNode;
};

/** A part with its states and the code to use it. */
export function Part({ name, path, note, code, children }: PartProps) {
  return (
    <section className="show-part" aria-label={name}>
      <header>
        <h3>{name}</h3>
        {note && <p className="show-note muted">{note}</p>}
      </header>
      {children}
      {code && (
        <details>
          <summary>Mã của {name}</summary>
          <Code
            title="TSX"
            labels={{ copy: "Sao chép", copied: "Đã sao chép", failed: "Trình duyệt không cho sao chép. Đoạn mã đã được chọn: nhấn Ctrl+C." }}
            value={path ? `import { ${name.split(", ").join(", ")} } from "@watlas/design-system/${path}";\n\n${code}` : code}
          />
        </details>
      )}
    </section>
  );
}
