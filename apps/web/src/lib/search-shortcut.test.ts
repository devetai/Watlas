import { describe, expect, it } from "vitest";
import { isApple, isSearchKey } from "./search-shortcut";

const press = (more: Partial<Parameters<typeof isSearchKey>[0]>) => ({ key: "k", code: "KeyK", ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, isComposing: false, repeat: false, ...more });

describe("key of the search", () => {
  it("is Control+K, and Command+K on Apple devices", () => {
    expect(isSearchKey(press({ ctrlKey: true }), false)).toBe(true);
    expect(isSearchKey(press({ ctrlKey: true, key: "K" }), false)).toBe(true);
    expect(isSearchKey(press({ metaKey: true }), true)).toBe(true);
    expect(isSearchKey(press({ metaKey: true }), false)).toBe(false);
    expect(isSearchKey(press({ ctrlKey: true }), true)).toBe(false);
  });
  it("goes by the letter, and by the place where a layout has no Latin letters", () => {
    // Cyrillic el and em, Greek kappa.
    expect(isSearchKey(press({ ctrlKey: true, key: "\u043b" }), false)).toBe(true);
    expect(isSearchKey(press({ metaKey: true, key: "\u03ba" }), true)).toBe(true);
    // Dvorak: K is where others have V, and T where others have K.
    expect(isSearchKey(press({ ctrlKey: true, code: "KeyV" }), false)).toBe(true);
    expect(isSearchKey(press({ ctrlKey: true, key: "t" }), false)).toBe(false);
    expect(isSearchKey(press({ ctrlKey: true, key: "\u043c", code: "KeyV" }), false)).toBe(false);
  });
  it("is nothing else", () => {
    for (const other of [{}, { ctrlKey: true, key: "/", code: "Slash" }, { ctrlKey: true, shiftKey: true }, { ctrlKey: true, altKey: true }, { ctrlKey: true, metaKey: true }, { ctrlKey: true, isComposing: true }, { ctrlKey: true, repeat: true }, { ctrlKey: true, key: "j" }]) {
      expect(isSearchKey(press(other), false), JSON.stringify(other)).toBe(false);
    }
  });
  it("knows Apple devices", () => {
    expect(["MacIntel", "iPhone", "iPad"].every(isApple)).toBe(true);
    expect(["Win32", "Linux x86_64", "Linux armv8l", ""].some(isApple)).toBe(false);
  });
});
