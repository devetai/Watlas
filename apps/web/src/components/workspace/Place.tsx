import { type ReactNode, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Draws into a place that the static page holds. What stood there without a script is removed first, before the next frame. */
export function Place({ id, children }: { id: string; children: ReactNode }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const place = document.getElementById(id);
    place?.replaceChildren();
    setElement(place);
  }, [id]);
  return element && createPortal(children, element);
}
