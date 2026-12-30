import type { ReactNode } from "react";
import "./icon.css";

const SHAPES = {
  search: <><circle cx="8.5" cy="8.5" r="5.5" /><path d="m12.5 12.5 5 5" /></>,
  save: <path d="M5 2.5h10v15l-5-4-5 4z" />,
  saved: <path className="solid" d="M5 2.5h10v15l-5-4-5 4z" />,
  link: <path d="M8 12.5 12.5 8M9 6l2.5-2.5a3.5 3.5 0 0 1 5 5L14 11M11 14l-2.5 2.5a3.5 3.5 0 0 1-5-5L6 9" />,
  reset: <path d="M4 10a6 6 0 1 0 2-4.5L3.5 8M3.5 3.5V8H8" />,
  next: <path d="M2.5 10h14M12 5l5 5-5 5" />,
  back: <path d="M17.5 10h-14M8 5l-5 5 5 5" />,
  down: <path d="m4.5 7.5 5.5 5.5 5.5-5.5" />,
  check: <path d="m3.5 10.5 4 4 9-10" />,
  close: <path d="m4 4 12 12M16 4 4 16" />,
  map: <path d="M10 1.5V6M10 6C3.5 7.5 3.5 12.5 10 14M10 6c6.5 1.5 6.5 6.5 0 8M10 14v4.5" />,
  menu: <path d="M2.5 6h15M2.5 14h15" />,
  filter: <path d="M2.5 5.5h15M5.5 10h9M8.5 14.5h3" />,
  warning: <><path d="M10 3 18 16.5H2z" /><path d="M10 8v4M10 14v.6" /></>,
  copy: (
    <>
      <rect x="6.5" y="6.5" width="10.5" height="10.5" rx="2.5" />
      <path d="M13.5 6.5v-1A2.5 2.5 0 0 0 11 3H5.5A2.5 2.5 0 0 0 3 5.5V11a2.5 2.5 0 0 0 2.5 2.5h1" />
    </>
  ),
  tip: <path d="M10 2.5a5.5 5.5 0 0 0-3 10.1V15h6v-2.4a5.5 5.5 0 0 0-3-10.1zM8 17.5h4" />,
  system: <><rect x="2.5" y="3.5" width="15" height="10" rx="2.5" /><path d="M7 17h6" /></>,
  light: (
    <>
      <circle cx="10" cy="10" r="3.75" />
      <path d="M10 1.75v1.5M10 16.75v1.5M1.75 10h1.5M16.75 10h1.5M4.2 4.2l1 1M14.8 14.8l1 1M4.2 15.8l1-1M14.8 5.2l1-1" />
    </>
  ),
  dark: <path d="M16.5 12A7 7 0 0 1 8 3.5 7 7 0 1 0 16.5 12z" />,
  enter: <path d="M16.5 4v5a3 3 0 0 1-3 3H4M7.5 8.5 4 12l3.5 3.5" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof SHAPES;
export const iconNames = Object.keys(SHAPES) as IconName[];

export type IconProps = { name: IconName };

/** Decoration only: the words beside it, or the name of the control, say what it means. */
export function Icon({ name }: IconProps) {
  return <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">{SHAPES[name]}</svg>;
}
