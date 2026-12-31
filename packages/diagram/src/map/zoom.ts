/**
 * Zoom and pan. The canvas scrolls like any part of a page: finger, wheel, scroll bar and focus work without code, and at an end the
 * movement goes on to the page or the dialog. Own code changes only the scale, and moves the same scroll position with the mouse.
 * The scale is a transform, set through the DOM after hydration: static HTML has no style attribute.
 */
import { type RefObject, useEffect, useMemo, useRef } from "react";

/** Limits of today's map. */
const LEAST = 0.004;
const MOST = 2;
const MARGIN = 16;
/** Two presses count as one double press within this distance and time. */
const TAP = 24;
const TWICE = 350;
/** A press with a small tremble is still a press. */
const TREMBLE = 4;

type Canvas = RefObject<HTMLDivElement | null>;

/** Everything that needs no event. Exported for its tests. */
export function control(canvas: Canvas, now: RefObject<{ view: string | null; overview: boolean }>) {
  let scale = 1;
  let left = 0;
  let whole = false;

  const parts = () => {
    const box = canvas.current;
    const map = box?.firstElementChild as HTMLElement | null | undefined;
    return box?.clientWidth && map ? { box, map } : null;
  };
  /** The scale at which all of the map is visible, never above natural size. Measured without the margin that `set` gives. */
  const fitting = ({ box, map }: { box: HTMLElement; map: HTMLElement }) => {
    map.style.margin = "";
    return Math.min(1, box.clientWidth / map.offsetWidth, box.clientHeight / map.offsetHeight);
  };
  /** Sets the scale and keeps the point (x, y) of the canvas where it is. */
  function set(next: number, x?: number, y?: number) {
    const found = parts();
    if (!found) return;
    const { box, map } = found;
    const [px, py] = [x ?? box.clientWidth / 2, y ?? box.clientHeight / 2];
    const [mx, my] = [(box.scrollLeft + px - left) / scale, (box.scrollTop + py) / scale];
    scale = Math.min(MOST, Math.max(LEAST, next));
    left = Math.max(0, (box.clientWidth - map.offsetWidth * scale) / 2);
    map.style.transform = scale === 1 && !left ? "" : `translateX(${left}px) scale(${scale})`;
    // A transform leaves the room of the map as it was. A smaller map must not leave empty room to scroll into.
    map.style.margin = scale < 1 ? `0 ${(scale - 1) * map.offsetWidth}px ${(scale - 1) * map.offsetHeight}px 0` : "";
    box.scrollTo(mx * scale + left - px, my * scale - py);
  }
  function fit() {
    const found = parts();
    whole = true;
    if (found) set(fitting(found));
  }
  /** Brings a step to the middle if a part of it is outside. Only the canvas moves. */
  function reveal(id: string | null) {
    const box = canvas.current;
    const step = id && box?.querySelector(`[data-id="${id}"]`);
    if (!box || !step) return;
    const [a, b] = [step.getBoundingClientRect(), box.getBoundingClientRect()];
    if (a.top < b.top || a.bottom > b.top + box.clientHeight) box.scrollTop += (a.top + a.bottom - b.top * 2 - box.clientHeight) / 2;
    // The name begins beside its sign, at the left end of the row: show that part when a row is wider than the canvas.
    const right = b.left + box.clientWidth;
    const wide = a.width > box.clientWidth;
    if (a.left < b.left || (wide ? a.left > right - 48 : a.right > right + 1)) {
      box.scrollLeft += wide ? a.left - b.left - MARGIN * 6 : a.right - right + MARGIN;
    }
  }
  return {
    fit,
    reveal,
    /** First view: readable names and the step on screen. What does not fit is reached by scrolling. */
    start() {
      whole = false;
      // Never smaller: with the small root size of a computer the smallest words have 12.2 px here, and nothing is left to give away.
      set(1);
      reveal(now.current.view);
    },
    /** A row became taller or shorter, or the canvas narrower or wider. */
    settle() {
      if (whole) fit();
      else set(scale);
    },
    by(factor: number, x?: number, y?: number) {
      const found = parts();
      // On a phone, zooming out ends in the whole map.
      if (found && now.current.overview && factor < 1 && scale * factor <= fitting(found) * 1.02) {
        fit();
        return;
      }
      whole = false;
      set(scale * factor, x, y);
    },
  };
}

type Zoom = ReturnType<typeof control>;
type Point = { x: number; y: number };

/** Drag with the mouse, double press, two fingers, and the wheel with Ctrl. Returns a function that ends all of it. */
function listen(box: HTMLDivElement, zoom: Zoom) {
  const inside = (x: number, y: number): [number, number] => {
    const rect = box.getBoundingClientRect();
    return [x - rect.left, y - rect.top];
  };
  let mouse: (Point & { left: number; top: number }) | null = null;
  let moved = false;
  let tap = { time: 0, x: 0, y: 0 };
  const down = (e: PointerEvent) => {
    moved = false;
    const [x, y] = inside(e.clientX, e.clientY);
    // Not on the scroll bars.
    if (e.pointerType === "mouse" && e.button < 2 && x < box.clientWidth && y < box.clientHeight) {
      mouse = { x: e.clientX, y: e.clientY, left: box.scrollLeft, top: box.scrollTop };
    }
  };
  const move = (e: PointerEvent) => {
    if (!mouse || !e.buttons || (!moved && Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) < TREMBLE)) return;
    if (!moved) {
      moved = true;
      box.setPointerCapture(e.pointerId);
    }
    box.scrollTo(mouse.left + mouse.x - e.clientX, mouse.top + mouse.y - e.clientY);
  };
  const up = () => {
    mouse = null;
  };
  const click = (e: MouseEvent) => {
    if (moved && e.detail) {
      e.stopPropagation();
      e.preventDefault();
      moved = false;
      return;
    }
    if ((e.target as Element).closest("button")) return;
    // Two presses beside the names: enlarge there.
    const twice = e.timeStamp - tap.time < TWICE && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < TAP;
    tap = { time: twice ? 0 : e.timeStamp, x: e.clientX, y: e.clientY };
    if (twice) zoom.by(2, ...inside(e.clientX, e.clientY));
  };
  // Two fingers: the only movement that the browser does not do here.
  let pinch: (Point & { size: number }) | null = null;
  const fingers = ({ touches: [a, b] }: TouchEvent) =>
    a && b ? { size: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 } : null;
  const touch = (e: TouchEvent) => {
    const next = fingers(e);
    if (next && e.cancelable) e.preventDefault();
    if (next && pinch && e.type === "touchmove") {
      box.scrollBy(pinch.x - next.x, pinch.y - next.y);
      zoom.by(next.size / pinch.size, ...inside(next.x, next.y));
    }
    pinch = next;
  };
  // On a touch pad two fingers arrive as a wheel with Ctrl.
  const wheel = (e: WheelEvent) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    zoom.by(2 ** (-e.deltaY * (e.deltaMode ? 0.05 : 0.002)), ...inside(e.clientX, e.clientY));
  };
  // The browser scrolls to a focused step, but to the middle of a row that is wider than the canvas.
  const focus = (e: FocusEvent) => {
    const step = e.target as HTMLElement;
    if (step.dataset.id && step.matches(":focus-visible")) zoom.reveal(step.dataset.id);
  };
  const stop = new AbortController();
  const quiet = { signal: stop.signal };
  const active = { signal: stop.signal, passive: false };
  box.addEventListener("pointerdown", down, quiet);
  box.addEventListener("pointermove", move, quiet);
  box.addEventListener("pointerup", up, quiet);
  box.addEventListener("pointercancel", up, quiet);
  box.addEventListener("click", click, { signal: stop.signal, capture: true });
  box.addEventListener("focusin", focus, quiet);
  for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"] as const) box.addEventListener(type, touch, active);
  box.addEventListener("wheel", wheel, active);
  return () => stop.abort();
}

export function useZoom(canvas: Canvas, view: string | null, overview: boolean): Zoom {
  const now = useRef({ view, overview });
  now.current = { view, overview };
  const zoom = useMemo(() => control(canvas, now), [canvas]);
  useEffect(() => {
    const box = canvas.current;
    if (!box) return;
    let width = 0;
    // The first view comes when the map appears, also after it was hidden. Later the scale belongs to the reader: a scroll bar of the page
    // or a turned phone changes the width, and only the step on screen is brought back.
    const observer = new ResizeObserver(() => {
      const before = width;
      width = box.offsetWidth;
      if (!before) zoom.start();
      else zoom.settle();
      if (width !== before) zoom.reveal(now.current.view);
    });
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    const quit = listen(box, zoom);
    return () => {
      quit();
      observer.disconnect();
    };
  }, [canvas, zoom]);
  return zoom;
}
