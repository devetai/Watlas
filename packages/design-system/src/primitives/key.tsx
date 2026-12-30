import "./key.css";

export type KeyProps = { children: string };

/** A key of the keyboard. */
export function Key({ children }: KeyProps) {
  return <kbd>{children}</kbd>;
}
