/**
 * Zoom and pan. The canvas scrolls like any part of a page: finger, wheel, scroll bar and focus work without code, and at an end the
 * movement goes on to the page or the dialog. Own code changes only the scale, and moves the same scroll position with the mouse.
 * The scale is a transform, set through the DOM after hydration: static HTML has no style attribute.
 */
import { type RefObject, useEffect, useMemo, useRef } from "react";

/** Limits of today. */
const LEAST = 0.004, MOST = 2;
/** Below this the smallest words of the map (15 px) drop under 12 px. */
const READABLE = 0.8;
const MARGIN = 16, TAP = 24;

export function useZoom(canvas: RefObject<HTMLDivElement | null>, view: string | null, overview: boolean) {
  const now = useRef({ view, overview });
  now.current = { view, overview };
  const zoom = useMemo(() => {
    let scale = 1, left = 0, whole = false;
    const parts = () => { const box = canvas.current, map = box?.firstElementChild; return box?.clientWidth && map instanceof HTMLElement ? { box, map } : null; };
    /** The scale at which all of the map is visible. Never above natural size. Measured without the margin that set() gives. */
    const fitting = ({ box, map }: { box: HTMLElement; map: HTMLElement }) => { map.style.margin = ""; return Math.min(1, box.clientWidth / map.offsetWidth, box.clientHeight / map.offsetHeight); };
    /** Sets the scale and keeps the point (x, y) of the canvas where it is. */
    function set(next: number, x?: number, y?: number) {
      const found = parts();
      if (!found) return;
      const { box, map } = found, px = x ?? box.clientWidth / 2, py = y ?? box.clientHeight / 2;
      const [mx, my] = [(box.scrollLeft + px - left) / scale, (box.scrollTop + py) / scale];
      scale = Math.min(MOST, Math.max(LEAST, next));
      left = Math.max(0, (box.clientWidth - map.offsetWidth * scale) / 2);
      map.style.transform = scale === 1 && !left ? "" : `translateX(${left}px) scale(${scale})`;
      // A transform leaves the room of the map as it was. A smaller map must not leave empty room to scroll into.
      map.style.margin = scale < 1 ? `0 ${(scale - 1) * map.offsetWidth}px ${(scale - 1) * map.offsetHeight}px 0` : "";
      box.scrollTo(mx * scale + left - px, my * scale - py);
    }
    const fit = () => { const found = parts(); whole = true; if (found) set(fitting(found)); };
    /** Brings a step to the middle if a part of it is outside. Only the canvas moves. */
    function reveal(id: string | null) {
      const box = canvas.current, step = id && box?.querySelector(`[data-id="${id}"]`);
      if (!box || !step) return;
      const a = step.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (a.top < b.top || a.bottom > b.top + box.clientHeight) box.scrollTop += (a.top + a.bottom - b.top * 2 - box.clientHeight) / 2;
      // The name begins beside its sign, at the left end of the row: show that part when a row is wider than the canvas.
      const right = b.left + box.clientWidth, wide = a.width > box.clientWidth;
      if (a.left < b.left || (wide ? a.left > right - 48 : a.right > right + 1)) box.scrollLeft += wide ? a.left - b.left - MARGIN * 6 : a.right - right + MARGIN;
    }
    return {
      fit, reveal,
      /** First view, and again when the width changes: readable names and the step on screen. What does not fit is reached by scrolling. */
      start() { const found = parts(); whole = false; if (found) set(Math.min(1, Math.max(READABLE, found.box.clientWidth / found.map.offsetWidth))); reveal(now.current.view); },
      /** A row became taller or shorter. */
      settle() { if (whole) fit(); else set(scale); },
      by(factor: number, x?: number, y?: number) {
        const found = parts();
        // On a phone, zooming out ends in the whole map.
        if (found && now.current.overview && scale * factor <= fitting(found) * 1.02) fit(); else { whole = false; set(scale * factor, x, y); }
      },
    };
  }, [canvas]);

  useEffect(() => {
    const box = canvas.current;
    if (!box) return;
    let width = 0;
    // With its border: a scroll bar that appears is no change of the width.
    const observer = new ResizeObserver(() => { const again = width !== box.offsetWidth; width = box.offsetWidth; if (again) zoom.start(); else zoom.settle(); });
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);

    const inside = (x: number, y: number): [number, number] => { const r = box.getBoundingClientRect(); return [x - r.left, y - r.top]; };
    let mouse: { x: number; y: number; left: number; top: number } | null = null, moved = false, tap = { time: 0, x: 0, y: 0 };
    const down = (e: PointerEvent) => {
      moved = false;
      const [x, y] = inside(e.clientX, e.clientY);
      // Not on the scroll bars.
      if (e.pointerType === "mouse" && e.button < 2 && x < box.clientWidth && y < box.clientHeight) mouse = { x: e.clientX, y: e.clientY, left: box.scrollLeft, top: box.scrollTop };
    };
    const move = (e: PointerEvent) => {
      // A press with a small tremble is still a press.
      if (!mouse || !e.buttons || (!moved && Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) < 4)) return;
      if (!moved) { moved = true; box.setPointerCapture(e.pointerId); }
      box.scrollTo(mouse.left + mouse.x - e.clientX, mouse.top + mouse.y - e.clientY);
    };
    const up = () => { mouse = null; };
    const click = (e: MouseEvent) => {
      if (moved && e.detail) { e.stopPropagation(); e.preventDefault(); moved = false; return; }
      if ((e.target as Element).closest("button")) return;
      // Two presses beside the names: enlarge there.
      const twice = e.timeStamp - tap.time < 350 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < TAP;
      tap = { time: twice ? 0 : e.timeStamp, x: e.clientX, y: e.clientY };
      if (twice) zoom.by(2, ...inside(e.clientX, e.clientY));
    };
    // Two fingers: the only movement that the browser does not do here.
    let pinch: { size: number; x: number; y: number } | null = null;
    const fingers = ({ touches: [a, b] }: TouchEvent) => a && b ? { size: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 } : null;
    const touch = (e: TouchEvent) => {
      const next = fingers(e);
      if (next && e.cancelable) e.preventDefault();
      if (next && pinch && e.type === "touchmove") { box.scrollBy(pinch.x - next.x, pinch.y - next.y); zoom.by(next.size / pinch.size, ...inside(next.x, next.y)); }
      pinch = next;
    };
    // On a touch pad two fingers arrive as a wheel with Ctrl.
    const wheel = (e: WheelEvent) => { if (e.ctrlKey) { e.preventDefault(); zoom.by(2 ** (-e.deltaY * (e.deltaMode ? 0.05 : 0.002)), ...inside(e.clientX, e.clientY)); } };
    // The browser scrolls to a focused step, but to the middle of a row that is wider than the canvas.
    const focus = (e: FocusEvent) => { const step = e.target as HTMLElement; if (step.dataset.id && step.matches(":focus-visible")) zoom.reveal(step.dataset.id); };
    const stop = new AbortController(), quiet = { signal: stop.signal }, active = { signal: stop.signal, passive: false };
    box.addEventListener("pointerdown", down, quiet);
    box.addEventListener("pointermove", move, quiet);
    box.addEventListener("pointerup", up, quiet);
    box.addEventListener("pointercancel", up, quiet);
    box.addEventListener("click", click, { signal: stop.signal, capture: true });
    box.addEventListener("focusin", focus, quiet);
    for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"] as const) box.addEventListener(type, touch, active);
    box.addEventListener("wheel", wheel, active);
    return () => { stop.abort(); observer.disconnect(); };
  }, [canvas, zoom]);
  return zoom;
}
