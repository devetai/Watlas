/** Scale and place of the map without a browser. What needs real events is in tests/browser. */
import { expect, it } from "vitest";
import { control } from "../src/map/zoom";

const BOX = { clientWidth: 360, clientHeight: 500 };

function made(overview: boolean, map = { offsetWidth: 360, offsetHeight: 900 }) {
  const style = { margin: "", transform: "" };
  const box = {
    ...BOX,
    scrollLeft: 0,
    scrollTop: 0,
    firstElementChild: { ...map, style },
    querySelector: () => null,
    scrollTo(left: number, top: number) {
      [box.scrollLeft, box.scrollTop] = [Math.max(0, left), Math.max(0, top)];
    },
  };
  const zoom = control({ current: box as unknown as HTMLDivElement }, { current: { view: null, overview } });
  const scale = () => Number(/scale\((.+)\)/.exec(style.transform)?.[1] ?? 1);
  return { zoom, scale, box };
}

it("opens at a readable size", () => {
  const { zoom, scale } = made(true);
  zoom.start();
  expect(scale()).toBe(1);
});

it("fits the whole map into the canvas", () => {
  const { zoom, scale } = made(false);
  zoom.fit();
  expect(scale()).toBeCloseTo(500 / 900);
});

it("ends in the whole map when a phone zooms out, and can enlarge again", () => {
  const { zoom, scale } = made(true);
  zoom.start();
  for (let i = 0; i < 12; i++) zoom.by(1 / 1.2);
  expect(scale()).toBeCloseTo(500 / 900);
  zoom.by(1.2);
  expect(scale()).toBeCloseTo((500 / 900) * 1.2);
});

it("keeps the limits of the scale on a wide screen", () => {
  const { zoom, scale } = made(false);
  zoom.start();
  for (let i = 0; i < 60; i++) zoom.by(1 / 1.2);
  expect(scale()).toBe(0.004);
  for (let i = 0; i < 60; i++) zoom.by(1.2);
  expect(scale()).toBe(2);
});

it("keeps the point under the finger in its place", () => {
  const { zoom, box } = made(false);
  zoom.start();
  box.scrollTop = 100;
  zoom.by(2, 50, 80);
  expect([box.scrollLeft, box.scrollTop]).toEqual([50, 280]);
});
