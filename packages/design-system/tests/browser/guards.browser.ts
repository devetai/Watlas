import { expect, type Locator, type Page, test } from "@playwright/test";
import { open } from "./showcase";

/** What a part must not do. Each test has failed once with the guard in the source taken away. */
const lab = async (page: Page, name: string) => {
  const url = new URL("../../showcase/dist/lab.html", import.meta.url);
  url.searchParams.set("case", name);
  await page.goto(url.href);
  await page.waitForSelector("[data-ready]");
};
const log = (page: Page) => page.evaluate(() => document.body.dataset.log ?? "");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("not on the screen");
  return box;
};
const drag = async (page: Page, from: [number, number], to: [number, number]) => {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 4 });
  await page.mouse.up();
};

test.describe("Dialog and the pointer", () => {
  test("a press on the padding keeps it", async ({ page }) => {
    await lab(page, "dialogs");
    await page.getByRole("button", { name: "Open question" }).click();
    const dialog = page.getByRole("alertdialog");
    const box = await boxOf(dialog);
    const [x, y] = [box.x + box.width / 2, box.y + box.height - 3];
    // The padding belongs to the dialog element itself, as the backdrop does.
    expect(await page.evaluate(at => document.elementFromPoint(at.x, at.y)?.tagName, { x, y })).toBe("DIALOG");
    await page.mouse.click(x, y);
    await expect(dialog).toBeVisible();
    expect(await log(page)).toBe("");
  });

  test("a selection that ends outside keeps it", async ({ page }) => {
    await lab(page, "dialogs");
    await page.getByRole("button", { name: "Open text" }).click();
    const words = await boxOf(page.getByText("Some words"));
    await drag(page, [words.x + 40, words.y + words.height / 2], [5, 5]);
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await page.evaluate(() => getSelection()?.toString())).not.toBe("");
    expect(await log(page)).toBe("");
  });

  test("a drag from the search field to outside keeps it", async ({ page }) => {
    await lab(page, "search");
    await page.getByRole("button", { name: "Open search" }).click();
    await page.getByRole("combobox").fill("some words");
    const field = await boxOf(page.getByRole("combobox"));
    await drag(page, [field.x + 60, field.y + field.height / 2], [5, field.y + field.height / 2]);
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await log(page)).toBe("");
  });

  test("a drag that begins outside and ends on it keeps it", async ({ page }) => {
    await lab(page, "dialogs");
    await page.getByRole("button", { name: "Open question" }).click();
    const dialog = page.getByRole("alertdialog");
    const box = await boxOf(dialog);
    await drag(page, [5, 5], [box.x + box.width / 2, box.y + box.height - 3]);
    await expect(dialog).toBeVisible();
    expect(await log(page)).toBe("");
  });

  test("a press on the backdrop closes it once", async ({ page }) => {
    await lab(page, "dialogs");
    for (const [name, role] of [["Open text", "dialog"], ["Open question", "alertdialog"]] as const) {
      await page.getByRole("button", { name }).click();
      await page.mouse.click(5, 5);
      await expect(page.getByRole(role)).toBeHidden();
    }
    expect(await log(page)).toBe("closed, closed");
  });
});

test("Dialog stays while the caller keeps it open, and closes when the caller agrees", async ({ page }) => {
  await lab(page, "dialogs");
  await page.getByRole("button", { name: "Open kept" }).click();
  const dialog = page.getByRole("dialog");
  // Chrome closes at a second Escape in a row, whatever the page says.
  for (let i = 1; i <= 3; i++) {
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(element => element.matches(":modal"))).toBe(true);
    expect(await log(page)).toBe(Array(i).fill("asked").join(", "));
  }
  await dialog.getByRole("button", { name: "Allow" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Open kept" })).toBeFocused();
});

test("a locked or busy button sends no form, and a busy one does nothing", async ({ page }) => {
  await lab(page, "form");
  const press = async (name: string) => {
    // Playwright waits for a button that is not aria-disabled; a reader does not.
    await page.getByRole("button", { name }).click({ force: true });
    await page.getByRole("button", { name }).press("Enter");
  };
  await press("Locked");
  expect(await log(page)).toBe("asked, asked");
  await press("Busy");
  expect(await log(page)).toBe("asked, asked");
  // Enter in a field presses the first submit button of the form, here the locked one.
  await page.getByRole("textbox").press("Enter");
  expect(await log(page)).toBe("asked, asked, asked");
  await page.getByRole("button", { name: "Free" }).click();
  expect(await log(page)).toBe("asked, asked, asked, sent");
});

test("BookmarkButton changes nothing while it is locked or busy", async ({ page }) => {
  await lab(page, "form");
  for (const name of ["Save: Debug", "Save: Test", "Save: Read"]) {
    const button = page.getByRole("button", { name, exact: true });
    await button.press("Enter");
    await expect(button).toBeFocused();
  }
  await expect(page.getByRole("button", { name: "Save: Test" })).toHaveAccessibleDescription("One is missing.");
  await expect(page.getByRole("button", { name: "Save: Debug" })).toHaveAccessibleDescription("One is missing.");
  expect(await log(page)).toBe("");
});

test("SearchDialog leaves Enter to the input method while Vietnamese is composed", async ({ page }) => {
  await lab(page, "search");
  await page.getByRole("button", { name: "Open search" }).click();
  const field = page.getByRole("combobox");
  const press = (key: string, more: { isComposing?: boolean; keyCode?: number }) => field.evaluate((element, init) => element.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init })), { key, ...more });
  // Safari reports the Enter that ends a composition with isComposing false and the code 229.
  for (const more of [{ isComposing: true }, { keyCode: 229 }]) {
    expect(await press("Enter", more)).toBe(true);
    expect(await press("ArrowDown", more)).toBe(true);
  }
  expect(await log(page)).toBe("");
  await field.press("Enter");
  expect(await log(page)).toBe("follow #one");
});

test("SearchDialog leaves presses for a new tab to the browser", async ({ page, context }) => {
  await lab(page, "search");
  await page.getByRole("button", { name: "Open search" }).click();
  const result = page.getByRole("option", { name: "Two" });
  for (const [how, options] of [["Control", { modifiers: ["Control"] }], ["middle", { button: "middle" }]] as const) {
    const opened = context.waitForEvent("page");
    await result.click({ ...options, modifiers: "modifiers" in options ? [...options.modifiers] : undefined });
    const tab = await opened;
    expect(tab.url(), how).toContain("#two");
    await tab.close();
  }
  // The Command key opens a tab only on a Mac, so here only the event is looked at.
  const free = await result.evaluate(element => {
    let prevented = true;
    addEventListener("click", event => { prevented = event.defaultPrevented; event.preventDefault(); }, { once: true });
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true }));
    return !prevented;
  });
  expect(free).toBe(true);
  expect(await log(page)).toBe("");
  await result.click();
  expect(await log(page)).toBe("follow #two");
});

test("tooltips stop listening when the last button is gone", async ({ page }) => {
  await lab(page, "tips");
  const tips = () => page.evaluate(() => document.documentElement.dataset.tips);
  const change = page.getByRole("button", { name: "Switch" });
  await change.press("Escape");
  expect(await tips()).toBe("off");
  await change.press("Enter");
  await expect(page.getByRole("button", { name: "Close" })).toHaveCount(0);
  await page.evaluate(() => { delete document.documentElement.dataset.tips; });
  await change.press("Escape");
  expect(await tips()).toBeUndefined();
  await change.press("Enter");
  await change.press("Escape");
  expect(await tips()).toBe("off");
});

test("Toast: the way back may show a message, and the focus has a place", async ({ page }) => {
  await lab(page, "messages");
  const region = page.getByRole("status");
  const remove = page.getByRole("button", { name: "Remove", exact: true });
  await remove.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(region.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(region).toContainText("Saved again");
  // The control before the message was "Remove row".
  const row = page.getByRole("button", { name: "Remove row" });
  await expect(row).toBeFocused();
  await region.getByRole("button", { name: "Close" }).click();
  await expect(region).toBeEmpty();
  await expect(row).toBeFocused();
  // The control has gone with its row: the page itself takes the focus.
  await remove.focus();
  await row.evaluate(element => (element as HTMLElement).click());
  await expect(region).toContainText("Gone");
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await region.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("main")).toBeFocused();
  expect(await log(page)).toBe("undone");
});

test("a group without a choice is held by the caller", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", message => message.type() === "error" && errors.push(message.text()));
  await lab(page, "choices");
  await expect(page.locator("input:checked")).toHaveCount(0);
  await page.getByRole("radio", { name: "B" }).check();
  await expect(page.getByRole("radio", { name: "B" })).toBeChecked();
  await page.getByRole("button", { name: "None" }).click();
  await expect(page.locator("input:checked")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a second copy is said again", async ({ page }) => {
  await open(page, { only: "reading" });
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.resolve() } }));
  const code = page.locator(".code").first();
  const said = code.locator("output");
  await code.getByRole("button").click();
  await expect(said).toHaveText("Đã sao chép");
  await said.evaluate(element => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    new MutationObserver(() => seen.push(element.textContent ?? "")).observe(element, { childList: true, characterData: true, subtree: true });
  });
  await code.getByRole("button").click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual(["", "Đã sao chép"]);
});

test("the title of a prompt keeps its distance on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, { only: "reading" });
  const gap = await page.locator('.code[data-kind="prompt"]').evaluate(element => {
    const words = document.createRange();
    words.selectNodeContents(element.querySelector("figcaption > span") as Element);
    return words.getBoundingClientRect().top - element.getBoundingClientRect().top;
  });
  expect(gap).toBeGreaterThanOrEqual(8);
});

test("words in a field with a button are not cut on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const lang of ["vi", "en"] as const) {
    await open(page, { only: "fields", lang });
    const cut = await page.locator(".search-box input").evaluateAll(all => all.map(element => {
      const input = element as HTMLInputElement;
      const pen = document.createElement("canvas").getContext("2d");
      if (!pen) throw new Error("no canvas");
      pen.font = getComputedStyle(input).font;
      const over = pen.measureText(input.value || input.placeholder).width - input.clientWidth;
      return { words: input.value || input.placeholder, over: Math.round(over) };
    }).filter(({ over }) => over > 0));
    expect(cut).toEqual([]);
  }
});
