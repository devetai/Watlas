import { type CDPSession, expect, type Page, test } from "@playwright/test";
import type { SearchDocumentResult } from "@watlas/search";
import { createDataClient } from "../src/lib/data-client";
import { titleOf } from "./library";

// What the search panel of the header finds, and what it shows meanwhile. Opening, keys and focus: navigation.spec.ts.
type Locale = "vi" | "en";
const words = (page: Page) => page.getByRole("dialog").getByRole("combobox");
const rows = (page: Page) => page.getByRole("dialog").getByRole("option");
const status = (page: Page) => page.getByRole("dialog").getByRole("status");
async function openPanel(page: Page, locale: Locale = "vi") {
  await page.goto(locale === "vi" ? "/" : "/en/");
  await expect(page.locator("astro-island[component-url*='/Header.']:not([ssr])")).toBeAttached();
  await page.getByRole("banner").getByRole("button", { name: locale === "vi" ? "Tìm kiếm" : "Search", exact: true }).click();
  await expect(words(page)).toBeFocused();
}
const hrefs = (page: Page) => rows(page).evaluateAll(all => all.map(row => row.getAttribute("href")));
/** The groups of the panel, in the order of their best result; inside a group the order of the search. */
const grouped = (found: readonly SearchDocumentResult[]) =>
  [...new Set(found.map(({ kind }) => kind))].flatMap(kind => found.filter(result => result.kind === kind).map(({ href }) => href));

const QUERIES: Record<Locale, readonly string[]> = {
  vi: ["kiem thu", "Kiểm thử", "lỗi", "loi", "prompt", "promt", "api", "code review", "viết bài", "cơ sở dữ liệu", "lộ trình", "bắt đầu", "a", "đ", "ai, ai!", "x".repeat(200)],
  en: ["prompt", "promt", "code reviews", "writing", "bugs", "how do I test an API?", "agents", "content", "how to", "a", "zzqqxx"],
};
for (const locale of ["vi", "en"] as const) {
  // The search itself is compared with the complete index in packages/search/tests/scale.test.ts.
  test(`the panel shows every result of the search in its order, ${locale}`, async ({ page, request }) => {
    const client = createDataClient((async (url: string) => {
      const answer = await request.get(url);
      return new Response(await answer.text(), { status: answer.status() });
    }) as unknown as typeof fetch, locale);
    await openPanel(page, locale);
    let found = 0;
    for (const query of QUERIES[locale]) {
      const expected = await client.search(query);
      await words(page).fill(query);
      await expect(status(page), query).toContainText(`“${query}”`);
      if (!expected.length) {
        // The fields stand there, not results.
        await expect(rows(page).first(), query).toHaveAttribute("href", /\/explore\/[a-z-]+\/$/);
        continue;
      }
      found++;
      const first = await hrefs(page);
      const all = page.getByRole("dialog").getByRole("button", { name: /^(?:Xem cả|Show all)/ });
      if (await all.count()) {
        // Shortened: never more than ten, and the best one of all stands first.
        expect(first.length, query).toBeLessThanOrEqual(10);
        expect(first[0], query).toBe(expected[0]?.href);
        await all.click();
      }
      await expect(rows(page), query).toHaveCount(expected.length);
      expect(await hrefs(page), query).toEqual(grouped(expected));
    }
    expect(found).toBeGreaterThan(6);
  });
}

test("only kinds with results have a group", async ({ page }) => {
  await openPanel(page);
  const groups = page.getByRole("dialog").getByRole("group");
  await words(page).fill("tai hien loi");
  await expect(status(page)).toHaveText(/“tai hien loi”/);
  for (const group of await groups.all()) expect(await group.getByRole("option").count()).toBeGreaterThan(0);
  const names = await groups.evaluateAll(all => all.map(group => group.getAttribute("aria-label")));
  expect(names).toContain("Workflow");
  expect(["Workflow", "Bộ sưu tập", "Hướng dẫn"]).toEqual(expect.arrayContaining(names));
});

test("an answer that comes late never stands under other words", async ({ page }) => {
  // Each part of the index comes at its own pace, so the answers of earlier words can come after those of later ones.
  let turn = 0;
  await page.route("**/data/search/terms-*.json", async route => {
    const wait = [500, 50, 300, 10, 200, 100][turn++ % 6];
    await new Promise(done => setTimeout(done, wait));
    await route.continue();
  });
  await openPanel(page);
  // Whatever the panel says it has found must belong to the words in the field, in every frame.
  await page.evaluate(() => {
    const wrong: string[] = [];
    Object.assign(window, { wrong });
    const look = () => {
      const dialog = document.querySelector("dialog.search");
      const field = dialog?.querySelector("input")?.value.trim();
      const said = dialog?.querySelector("output")?.textContent ?? "";
      const results = dialog?.querySelectorAll("[role=option]:not([data-field])").length ?? 0;
      if (field && results && !said.endsWith(`“${field}”`)) wrong.push(`${field}: ${results} results, "${said}"`);
      requestAnimationFrame(look);
    };
    look();
  });
  for (const query of ["viet bai", "api", "kiem thu", "tai hien"]) {
    await words(page).fill(query);
    await page.waitForTimeout(80);
  }
  await expect(rows(page).first()).toContainText(titleOf("debug-reproduction"));
  await page.waitForTimeout(700);
  await expect(rows(page).first()).toContainText(titleOf("debug-reproduction"));
  await expect(status(page)).toHaveText(/“tai hien”$/);
  expect(await page.evaluate(() => (window as unknown as { wrong: string[] }).wrong)).toEqual([]);
});

test("a part of the index that is missing gives no part of the results", async ({ page }) => {
  let broken = true;
  const asked = new Set<string>();
  await page.route("**/data/search/terms-*.json", async route => {
    asked.add(route.request().url());
    // The first part comes, the others do not.
    return broken && asked.size > 1 ? route.fulfill({ status: 503 }) : route.continue();
  });
  await openPanel(page);
  await words(page).fill("kiem thu api");
  const alert = page.getByRole("dialog").getByRole("alert");
  await expect(alert).toContainText("Không tải được bộ tìm kiếm");
  expect(asked.size).toBeGreaterThan(1);
  await expect(page.locator("dialog [role=option]:not([data-field])")).toHaveCount(0);
  await expect(status(page)).toHaveText("");
  await expect(page.getByRole("dialog").getByText(/kết quả cho/)).toHaveCount(0);
  // Other words ask again, without the button.
  broken = false;
  await words(page).fill("tai hien");
  await expect(alert).toHaveCount(0);
  await expect(rows(page).first()).toContainText(titleOf("debug-reproduction"));
});

test("a retry that fails says so again, and one that works shows the results", async ({ page }) => {
  let broken = true;
  let asked = 0;
  await page.route("**/data/search/core.json", route => {
    asked++;
    return broken ? route.fulfill({ status: 503 }) : route.continue();
  });
  await openPanel(page);
  await words(page).fill("tai hien");
  const retry = page.getByRole("dialog").getByRole("button", { name: "Thử lại" });
  await expect(retry).toBeVisible();
  const before = asked;
  await retry.click();
  await expect.poll(() => asked).toBe(before + 1);
  await expect(retry).toBeVisible();
  await expect(words(page)).toHaveValue("tai hien");
  broken = false;
  await retry.click();
  await expect(rows(page).first()).toContainText(titleOf("debug-reproduction"));
});

test.describe("Vietnamese input methods", () => {
  const compose = (session: CDPSession, text: string) => session.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
  /** A key that the input method keeps. It has the code 229, and on a Mac its own name: only the code says that it is not for the page. */
  const kept = (session: CDPSession, key: string) => session.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code: key, windowsVirtualKeyCode: 229 });

  // What macOS, Windows and Android send: the letters stand underlined in the field until the word is done.
  for (const [name, steps] of [["Telex", ["l", "lo", "lô", "lỗ", "lỗi"]], ["VNI", ["l", "lo", "loi", "lôi", "lỗi"]]] as const) {
    test(`${name} as a composition finds while writing, and its Enter opens nothing`, async ({ page }) => {
      await openPanel(page);
      const session = await page.context().newCDPSession(page);
      for (const step of steps) {
        await kept(session, "Process");
        await compose(session, step);
      }
      await expect(words(page)).toHaveValue("lỗi");
      await expect(status(page)).toHaveText(/kết quả cho “lỗi”/);
      const found = await hrefs(page);
      // Enter and the arrows belong to the input method.
      await kept(session, "ArrowDown");
      await kept(session, "Enter");
      await page.waitForTimeout(150);
      await expect(page).toHaveURL("/");
      await expect(rows(page).first()).toHaveAttribute("aria-selected", "true");
      await session.send("Input.insertText", { text: "lỗi" });
      await expect(words(page)).toHaveValue("lỗi");
      expect(await hrefs(page)).toEqual(found);
      await page.keyboard.press("ArrowDown");
      await expect(rows(page).nth(1)).toHaveAttribute("aria-selected", "true");
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(new RegExp(`${found[1]}$`));
    });
  }

  // What UniKey and similar programs send: no composition, but Backspace and the letter with its mark.
  for (const [name, keys] of [["Telex", ["l", "o", "<", "ô", "<", "ỗ", "i"]], ["VNI", ["l", "o", "i", "<", "<", "ôi", "<", "<", "ỗi"]]] as const) {
    test(`${name} as Backspace and new letters ends with the results of the finished word`, async ({ page }) => {
      await openPanel(page);
      for (const key of keys) {
        if (key === "<") await page.keyboard.press("Backspace");
        else await page.keyboard.insertText(key);
      }
      await expect(words(page)).toHaveValue("lỗi");
      await expect(status(page)).toHaveText(/kết quả cho “lỗi”/);
      const found = await hrefs(page);
      // Without marks, with marks in one sign or in two: the same words.
      for (const same of ["loi", "lỗi".normalize("NFD"), "LỖI"]) {
        await words(page).fill(same);
        await expect(status(page)).toContainText(`“${same}”`);
        expect(await hrefs(page), same).toEqual(found);
      }
    });
  }

  test("the end of a composition leaves the caret in its place", async ({ page }) => {
    await openPanel(page);
    await words(page).fill("sua  phan mem");
    await words(page).evaluate((field: HTMLInputElement) => field.setSelectionRange(4, 4));
    const session = await page.context().newCDPSession(page);
    for (const step of ["l", "lỗ", "lỗi"]) await compose(session, step);
    await session.send("Input.insertText", { text: "lỗi" });
    await expect(words(page)).toHaveValue("sua lỗi phan mem");
    expect(await words(page).evaluate((field: HTMLInputElement) => field.selectionStart)).toBe(7);
  });
});
