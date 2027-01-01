import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, type Page, test } from "@playwright/test";
import { chooseTheme, inDomain, library, titleOf } from "./library";

// Header, menu, search panel and footer of the frame (layouts/Page.astro).
const VI = "/";
const EN = "/en/";
const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

const ready = async (page: Page) => {
  // Astro takes the mark away when the part answers.
  await expect(page.locator("astro-island[component-url*='/Header.']:not([ssr])")).toBeAttached();
};
const open = async (page: Page, path = VI) => {
  await page.goto(path);
  await ready(page);
};
const header = (page: Page) => page.getByRole("banner");
const panel = (page: Page) => page.getByRole("dialog", { name: "Tìm kiếm thư viện" });
const words = (page: Page) => panel(page).getByRole("combobox");
const searchButton = (page: Page) => header(page).getByRole("button", { name: "Tìm kiếm", exact: true });
/** Opens the panel and waits for it: the first opening loads its script. */
const openPanel = async (page: Page) => {
  await searchButton(page).click();
  await expect(words(page)).toBeFocused();
};
/** A press that opens the panel writes its place in the history at once; the panel itself may follow a moment later. */
const staysShut = async (page: Page) => {
  expect(await page.evaluate(() => (history.state as { search?: string } | null)?.search)).toBeUndefined();
  await expect(panel(page)).toBeHidden();
};
/** Keeps every request for these files back until `release` is called. */
const hold = async (page: Page, files: string) => {
  let release = () => {};
  const held = new Promise<void>(done => { release = done; });
  await page.route(files, async route => { await held; await route.continue(); });
  return () => release();
};
const phone = { width: 390, height: 844 };

test("the header leads to every part of the library and says where the reader is", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const links = header(page).getByRole("link");
  await expect(links).toHaveText(["watlas", "Khám phá", "Bộ sưu tập", "Hướng dẫn", "Giới thiệu", "Workflow của tôi", "English"]);
  await expect(header(page).getByRole("link", { name: "Watlas – Trang chủ" })).toHaveAttribute("aria-current", "page");
  for (const href of await page.locator("header a, footer a").evaluateAll(all => all.map(link => link.getAttribute("href") ?? ""))) {
    if (href.startsWith("/")) expect((await request.get(href)).status(), href).toBe(200);
  }
  // The order of the eye is the order of the keyboard.
  const places = await header(page).locator("a:visible, button:visible").evaluateAll(all => all.map(element => element.getBoundingClientRect().left));
  expect(places).toEqual([...places].sort((a, b) => a - b));
});

test("every control of the header has room for a mouse", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  // The design system: 37.5 px on a large screen that is used with a mouse, 44 px everywhere else.
  const heights = await page.locator("header a:visible, header button:visible, footer nav a, footer .brand").evaluateAll(all => all.map(element => element.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(12);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(37.5);
});

test("the skip link passes the header", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Đến nội dung chính" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("the footer repeats the ways on, the language, the place of the progress and the terms", async ({ page }) => {
  await open(page);
  const footer = page.getByRole("contentinfo");
  for (const name of ["Watlas – Trang chủ", "Khám phá", "Bộ sưu tập", "Hướng dẫn", "Giới thiệu", "English", "Mã nguồn trên GitHub"]) {
    await expect(footer.getByRole("link", { name, exact: true })).toBeVisible();
  }
  await expect(footer).toContainText("Dữ liệu được lưu trên trình duyệt này");
  await expect(footer.getByRole("link", { name: "Điều kiện sử dụng" })).toHaveAttribute("href", "/vi/about/#giay-phep");
});

test.describe("menu of a phone", () => {
  test.use({ viewport: phone });

  test("opens, closes with Escape and gives the focus back", async ({ page }) => {
    await open(page);
    const button = header(page).getByRole("button", { name: "Menu" });
    const link = header(page).getByRole("link", { name: "Bộ sưu tập" });
    await expect(link).toBeHidden();
    await button.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(link).toBeVisible();
    // The focus may still be on the button or already in the menu.
    await page.keyboard.press("Escape");
    await expect(link).toBeHidden();
    await expect(button).toBeFocused();
    await button.press("Enter");
    await page.keyboard.press("Tab");
    await expect(header(page).getByRole("link", { name: "Khám phá" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("moves the page down instead of covering it, so the page still scrolls", async ({ page }) => {
    await open(page);
    const main = page.getByRole("main");
    const before = (await main.boundingBox())?.y ?? 0;
    await header(page).getByRole("button", { name: "Menu" }).click();
    expect((await main.boundingBox())?.y).toBeGreaterThan(before + 200);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  });

  test("offers the fields, the theme and the workflow of the last visit", async ({ page }) => {
    await page.goto("/vi/workflows/debug-reproduction/");
    await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).first().click();
    await open(page);
    await header(page).getByRole("button", { name: "Menu" }).click();
    await expect(header(page).getByRole("link", { name: `Tiếp tục: ${titleOf("debug-reproduction")}` })).toHaveAttribute("href", "/vi/workflows/debug-reproduction/#workflow-workspace");
    await expect(header(page).getByRole("link", { name: "Development" })).toHaveAttribute("href", "/vi/explore/development/");
    await header(page).getByRole("group", { name: "Giao diện" }).getByRole("button", { name: "Tối" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  for (const width of [320, 390, 768]) {
    test(`fits ${width} px, closed and open, in both languages`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const path of [VI, EN]) {
        await open(page, path);
        const over = () => page.evaluate(() => [...document.querySelectorAll("header *, footer *")]
          .filter(element => !element.closest(".tooltip, .skip, .said, svg") && element.getBoundingClientRect().right > innerWidth + 0.5).map(element => element.outerHTML.slice(0, 80)));
        expect(await over(), path).toEqual([]);
        await header(page).getByRole("button", { name: "Menu" }).click();
        expect(await over(), path).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
        await searchButton(page).or(header(page).getByRole("button", { name: "Search", exact: true })).click();
        const field = page.getByRole("dialog").getByRole("combobox");
        // The example in the field is not cut.
        expect(await field.evaluate(element => {
          const [input, pen] = [element as HTMLInputElement, document.createElement("canvas").getContext("2d")];
          if (pen) pen.font = getComputedStyle(input).font;
          return (pen?.measureText(input.placeholder).width ?? Number.POSITIVE_INFINITY) - input.clientWidth;
        }), path).toBeLessThanOrEqual(0);
        await page.keyboard.press("Escape");
        await expect(field).toHaveCount(0);
        const small = await page.locator("header a:visible, header button:visible").evaluateAll(all => all.filter(element => element.getBoundingClientRect().height < 39.5).map(element => element.outerHTML.slice(0, 80)));
        expect(small, path).toEqual([]);
      }
    });
  }
});

test.describe("theme", () => {
  test("is chosen from a list, kept, and given back to the system", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await open(page);
    const theme = header(page).getByRole("button", { name: /^Giao diện: / });
    await theme.click();
    const list = header(page).getByRole("group", { name: "Giao diện" });
    await list.getByRole("button", { name: "Tối" }).click();
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
    await page.keyboard.press("Escape");
    await expect(list).toHaveCount(0);
    await expect(theme).toBeFocused();
    expect(await page.evaluate(() => localStorage.getItem("watlas:theme"))).toBe("dark");
    await page.reload();
    await expect(theme).toHaveAccessibleName("Giao diện: Tối");
    await theme.click();
    await list.getByRole("button", { name: "Hệ thống" }).click();
    const light = await page.locator("body").evaluate(body => getComputedStyle(body).backgroundColor);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("body")).not.toHaveCSS("background-color", light);
  });

  test("follows another tab", async ({ context }) => {
    const [first, second] = [await context.newPage(), await context.newPage()];
    await first.goto("/vi/about/");
    await open(second);
    await chooseTheme(first, "dark");
    await expect(second.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(header(second).getByRole("button", { name: "Giao diện: Tối" })).toBeAttached();
  });

  test("still changes the page when nothing can be stored", async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); };
    });
    await open(page);
    await header(page).getByRole("button", { name: /^Giao diện: / }).click();
    await header(page).getByRole("button", { name: "Tối" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test("the language link leads to the same page and keeps filters, not the keyword", async ({ page }) => {
  await open(page, `${VI}?q=api&difficulty=intermediate&page=2`);
  const link = header(page).getByRole("link", { name: "English" });
  await expect(link).toHaveAttribute("hreflang", "en");
  await expect(link).toHaveAttribute("lang", "en");
  await link.press("Enter");
  await expect(page).toHaveURL(/\/en\/\?difficulty=intermediate$/);
  await ready(page);
  await header(page).getByRole("link", { name: "Tiếng Việt" }).click();
  await expect(page).toHaveURL(/\/\?difficulty=intermediate$/);
});

test.describe("search panel", () => {
  test("opens from the header, finds, opens a result, and Back brings the same list again", async ({ page }) => {
    const address = "/?difficulty=intermediate";
    await open(page, address);
    await searchButton(page).click();
    await expect(words(page)).toBeFocused();
    // Before any word: the fields with their size.
    await expect(panel(page).getByRole("option", { name: /Development/ })).toContainText(`${inDomain("development").length} workflow`);
    await page.keyboard.type("tai hien");
    const first = panel(page).getByRole("option").first();
    await expect(first).toContainText(titleOf("debug-reproduction"));
    await expect(first).toContainText("Development");
    await expect(panel(page).getByRole("status")).toHaveText(/kết quả cho “tai hien”/);
    await expect(page).toHaveURL(address);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/vi\/workflows\/debug-reproduction\/$/);
    await page.goBack();
    await expect(words(page)).toHaveValue("tai hien");
    await expect(first).toContainText(titleOf("debug-reproduction"));
    await page.goBack();
    await expect(panel(page)).toBeHidden();
    await expect(page).toHaveURL(address);
  });

  test("Enter waits for the results of the last word", async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>(done => { release = done; });
    await page.route("**/data/search/*.json", async route => { await held; await route.continue(); });
    await open(page);
    await openPanel(page);
    await page.keyboard.type("tai hien");
    await page.keyboard.press("Enter");
    await expect(panel(page)).toContainText("Đang tải chỉ mục tìm kiếm…");
    await expect(page).toHaveURL(VI);
    release();
    await expect(page).toHaveURL(/\/vi\/workflows\/debug-reproduction\/$/);
  });

  test("Enter during the search opens nothing when nothing is found", async ({ page }) => {
    const release = await hold(page, "**/data/search/*.json");
    await open(page);
    await openPanel(page);
    await page.keyboard.type("zzqqxx");
    await page.keyboard.press("Enter");
    release();
    await expect(panel(page)).toContainText("Không có kết quả cho “zzqqxx”");
    await expect(panel(page).getByRole("option")).toHaveCount(3);
    await page.waitForTimeout(200);
    await expect(page).toHaveURL(VI);
    await expect(words(page)).toBeFocused();
  });

  test("Enter during the search opens nothing when the index fails", async ({ page }) => {
    let fail = () => {};
    const held = new Promise<void>(done => { fail = done; });
    await page.route("**/data/catalog.json", async route => { await held; await route.fulfill({ status: 503 }); });
    await open(page);
    await openPanel(page);
    await page.keyboard.type("tai hien");
    await page.keyboard.press("Enter");
    fail();
    await expect(panel(page).getByRole("alert")).toContainText("Không tải được bộ tìm kiếm");
    await expect(panel(page).getByRole("option")).toHaveCount(3);
    await page.waitForTimeout(200);
    await expect(page).toHaveURL(VI);
  });

  test("results of other words never stand under new ones", async ({ page }) => {
    await open(page);
    await openPanel(page);
    await page.keyboard.type("api");
    const rows = panel(page).getByRole("option");
    await expect(panel(page).getByRole("status")).toHaveText(/kết quả cho “api”/);
    await expect(rows).toHaveCount(10);
    const release = await hold(page, "**/data/search/terms-*.json");
    await page.keyboard.type(" tai hien");
    await expect(panel(page).getByRole("status")).toHaveText("Đang tìm kiếm");
    await expect(rows).toHaveCount(0);
    await expect(panel(page).getByRole("button", { name: /^Xem cả/ })).toHaveCount(0);
    await expect(panel(page).getByRole("link", { name: "Lọc workflow theo từ khóa này" })).toHaveCount(0);
    release();
    await expect(panel(page).getByRole("status")).toHaveText(/“api tai hien”/);
  });

  test("answers at once while its own part is still on the way", async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>(done => { release = done; });
    await page.route("**/_astro/SearchPanel.*.js", async route => { await held; await route.continue(); });
    await open(page);
    await searchButton(page).click();
    await expect(searchButton(page)).toHaveAttribute("aria-busy", "true");
    release();
    await expect(words(page)).toBeFocused();
    await expect(searchButton(page)).not.toHaveAttribute("aria-busy");
  });

  test("keeps what is typed while its own part is still on the way", async ({ page }) => {
    const release = await hold(page, "**/_astro/SearchPanel.*.js");
    await open(page);
    await searchButton(page).click();
    await page.keyboard.type("tai hiem");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("n");
    // A second press on the button takes nothing away, and Enter does not press it.
    await page.keyboard.press("Enter");
    await searchButton(page).click();
    release();
    await expect(words(page)).toHaveValue("tai hien");
    await expect(words(page)).toBeFocused();
    await expect(panel(page).getByRole("option").first()).toContainText(titleOf("debug-reproduction"));
    // The reader goes on at the end.
    await page.keyboard.type("x");
    await expect(words(page)).toHaveValue("tai hienx");
  });

  test("Escape gives up an opening that takes too long", async ({ page }) => {
    const release = await hold(page, "**/_astro/SearchPanel.*.js");
    await open(page);
    await searchButton(page).click();
    await page.keyboard.type("tai");
    await page.keyboard.press("Escape");
    await expect(searchButton(page)).not.toHaveAttribute("aria-busy");
    const arrived = page.waitForResponse("**/_astro/SearchPanel.*.js");
    release();
    await arrived;
    await page.waitForTimeout(200);
    await staysShut(page);
    await page.keyboard.type("abc");
    await openPanel(page);
    await expect(words(page)).toHaveValue("");
  });

  test("its script comes before the first press, but not for a reader who saves data", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", request => /\/SearchPanel\..*\.js$/.test(request.url()) && asked.push(request.url()));
    await open(page);
    await expect.poll(() => asked.length).toBeGreaterThan(0);
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { get: () => ({ saveData: true }) }));
    asked.length = 0;
    await open(page);
    await page.waitForTimeout(1500);
    expect(asked).toEqual([]);
    await openPanel(page);
  });

  test("keeps what is typed while the index is still on the way", async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>(done => { release = done; });
    await page.route("**/data/search/core.json", async route => { await held; await route.continue(); });
    await open(page);
    await searchButton(page).click();
    await expect(panel(page).getByRole("option")).toHaveCount(3);
    await page.keyboard.type("tai hi");
    await expect(panel(page)).toContainText("Đang tải chỉ mục tìm kiếm…");
    release();
    await page.keyboard.type("en");
    await expect(panel(page).getByRole("option").first()).toContainText(titleOf("debug-reproduction"));
    await expect(words(page)).toHaveValue("tai hien");
    await expect(words(page)).toBeFocused();
  });

  test("says that nothing was found and shows the fields", async ({ page }) => {
    await open(page);
    await openPanel(page);
    await page.keyboard.type("zzqqxx");
    await expect(panel(page)).toContainText("Không có kết quả cho “zzqqxx”");
    await expect(panel(page).getByRole("option")).toHaveCount(3);
    await panel(page).getByRole("button", { name: "Xóa" }).click();
    await expect(words(page)).toBeFocused();
    await expect(words(page)).toHaveValue("");
  });

  test("shows all results on demand and leads to the filters with the word", async ({ page }) => {
    await open(page);
    await openPanel(page);
    await page.keyboard.type("ai");
    const rows = panel(page).getByRole("option");
    await expect(rows).toHaveCount(10);
    const all = panel(page).getByRole("button", { name: /^Xem cả \d+ kết quả$/ });
    const total = Number(/\d+/.exec(await all.textContent() ?? "")?.[0]);
    expect(total).toBeGreaterThan(10);
    await all.click();
    await expect(rows).toHaveCount(total);
    await expect(words(page)).toBeFocused();
    await expect(all).toHaveCount(0);
    await expect(panel(page).getByRole("link", { name: "Lọc workflow theo từ khóa này" })).toHaveAttribute("href", "/vi/explore/?q=ai");
  });

  test("a failed index can be asked for again, and the page can be loaded again", async ({ page }) => {
    let broken = true;
    await page.route("**/data/catalog.json", route => broken ? route.fulfill({ status: 503 }) : route.continue());
    await open(page);
    await openPanel(page);
    await page.keyboard.type("tai hien");
    await expect(panel(page).getByRole("alert")).toContainText("Không tải được bộ tìm kiếm");
    await expect(panel(page).getByRole("button", { name: "Tải lại trang" })).toBeVisible();
    await expect(panel(page).getByRole("option")).toHaveCount(3);
    broken = false;
    await panel(page).getByRole("button", { name: "Thử lại" }).click();
    await expect(words(page)).toBeFocused();
    await expect(panel(page).getByRole("option").first()).toContainText(titleOf("debug-reproduction"));
  });

  test("a script that is gone after a new release is told, with a way out", async ({ page }) => {
    await page.route("**/_astro/SearchPanel.*.js", route => route.fulfill({ status: 404 }));
    await open(page);
    await searchButton(page).click();
    await expect(page.locator("#load-error")).toContainText("Một phần trang chưa tải được.");
    await expect(page.locator("#load-error").getByRole("link", { name: "Tải lại trang" })).toBeVisible();
    await expect(searchButton(page)).not.toHaveAttribute("aria-busy");
  });

  test("the notice about a missing script comes to a reader far down the page", async ({ page }) => {
    await page.route("**/_astro/SearchPanel.*.js", route => route.fulfill({ status: 404 }));
    for (const size of [phone, { width: 1440, height: 900 }]) {
      await page.setViewportSize(size);
      await open(page);
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(size.height);
      await page.keyboard.press("ControlOrMeta+k");
      const link = page.locator("#load-error").getByRole("link", { name: "Tải lại trang" });
      await expect(link).toBeFocused();
      await page.waitForTimeout(300);
      await expect(link).toBeInViewport();
      await staysShut(page);
    }
  });

  test("offers unfinished workflows first", async ({ page }) => {
    await page.goto("/vi/workflows/debug-reproduction/");
    await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).first().click();
    await open(page);
    await searchButton(page).click();
    await expect(panel(page).getByRole("group", { name: "Đang làm dở" }).getByRole("option")).toHaveText(titleOf("debug-reproduction"));
  });

  test("covers a phone, and the page behind stays where it is", async ({ page }) => {
    await page.setViewportSize(phone);
    await open(page);
    await searchButton(page).click();
    expect(await panel(page).boundingBox()).toEqual({ x: 0, y: 0, ...phone });
    await page.mouse.move(200, 700);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await panel(page).getByRole("button", { name: "Đóng" }).click();
    await expect(panel(page)).toBeHidden();
    await expect(searchButton(page)).toBeFocused();
  });

  test("speaks English on an English page and searches only there", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", request => requests.push(new URL(request.url()).pathname));
    await open(page, EN);
    await header(page).getByRole("button", { name: "Search", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Search the library" });
    await expect(dialog.getByRole("combobox")).toBeFocused();
    await page.keyboard.type("prompt");
    await expect(dialog.getByRole("option").first()).toHaveAttribute("href", /^\/en\//);
    expect(requests.filter(path => path.startsWith("/vi/"))).toEqual([]);
  });
});

test.describe("keys of the search", () => {
  const onMac = (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, "platform", { get: () => "MacIntel" }));
  const onWindows = (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, "platform", { get: () => "Win32" }));

  test("Control+K opens it outside a Mac, Command+K does not", async ({ page }) => {
    await onWindows(page);
    await open(page);
    await expect(searchButton(page)).toHaveAttribute("aria-keyshortcuts", "Control+K");
    await page.keyboard.press("Meta+k");
    await staysShut(page);
    await page.keyboard.press("Control+k");
    await expect(words(page)).toBeFocused();
  });

  test("Command+K opens it on a Mac, Control+K does not", async ({ page }) => {
    await onMac(page);
    await open(page);
    await expect(searchButton(page)).toHaveAttribute("aria-keyshortcuts", "Meta+K");
    await page.keyboard.press("Control+k");
    await staysShut(page);
    await page.keyboard.press("Meta+k");
    await expect(words(page)).toBeFocused();
  });

  for (const [name, platform, keys] of [["Control+K", onWindows, "Control+k"], ["Command+K", onMac, "Meta+k"]] as const) {
    test(`${name} belongs to the text while the reader writes`, async ({ page }) => {
      await platform(page);
      await open(page);
      await page.getByRole("main").evaluate(main => main.insertAdjacentHTML("beforeend", '<div id="writing"><input aria-label="Line"><textarea aria-label="Text"></textarea><div contenteditable="true" role="textbox" aria-label="Rich"><p>Words</p></div><select aria-label="List"><option>One</option></select><input type="checkbox" aria-label="Box"></div>'));
      const places = [page.getByLabel("Line"), page.getByLabel("Text"), page.getByLabel("Rich"), page.getByLabel("List")];
      const home = page.locator("#global-query");
      if (await home.count()) places.push(home);
      for (const place of places) {
        await place.focus();
        await page.keyboard.press(keys);
        await staysShut(page);
      }
      // Nothing is written into a box, so there the key works.
      await page.getByLabel("Box").focus();
      await page.keyboard.press(keys);
      await expect(panel(page)).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByLabel("Box")).toBeFocused();
    });
  }

  test("does not open it while letters are being composed", async ({ page }) => {
    await onWindows(page);
    await open(page);
    const press = (isComposing: boolean) => page.evaluate(composing => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, isComposing: composing, bubbles: true, cancelable: true }));
    }, isComposing);
    await press(true);
    await staysShut(page);
    await press(false);
    await expect(panel(page)).toBeVisible();
  });

  test("leaves the key to a part that took it, and to an open dialog", async ({ page }) => {
    await onWindows(page);
    await open(page);
    await page.evaluate(() => {
      const take = (event: Event) => event.preventDefault();
      document.body.addEventListener("keydown", take);
      Object.assign(window, { giveBack: () => document.body.removeEventListener("keydown", take) });
    });
    await page.keyboard.press("Control+k");
    await staysShut(page);
    await page.evaluate(() => {
      (window as unknown as { giveBack: () => void }).giveBack();
      document.body.insertAdjacentHTML("beforeend", '<dialog aria-label="Other"><button>Inside</button></dialog>');
      document.querySelector<HTMLDialogElement>("dialog[aria-label=Other]")?.showModal();
    });
    await page.keyboard.press("Control+k");
    await staysShut(page);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Control+k");
    await expect(words(page)).toBeFocused();
  });

  test("Escape closes it and the focus returns to where it was", async ({ page }) => {
    await onWindows(page);
    await open(page);
    await searchButton(page).press("Enter");
    await expect(words(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();
    await expect(searchButton(page)).toBeFocused();
    const link = header(page).getByRole("link", { name: "Hướng dẫn" });
    await link.focus();
    await page.keyboard.press("Control+k");
    await expect(words(page)).toBeFocused();
    await page.keyboard.type("api");
    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();
    await expect(link).toBeFocused();
    // It is empty again at the next opening.
    await page.keyboard.press("Control+k");
    await expect(words(page)).toHaveValue("");
  });

  test("a slash does nothing", async ({ page }) => {
    await open(page);
    await page.keyboard.press("/");
    await staysShut(page);
    await searchButton(page).focus();
    await page.keyboard.press("/");
    await staysShut(page);
  });
});

test("without script every link works and no dead control is shown", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(VI);
    for (const name of ["Watlas – Trang chủ", "Khám phá", "Bộ sưu tập", "Hướng dẫn", "Giới thiệu", "Workflow của tôi", "English"]) {
      await expect(header(page).getByRole("link", { name, exact: true }), `${name} at ${width}`).toBeVisible();
    }
    await expect(header(page).getByRole("button"), String(width)).toHaveCount(0);
    await expect(page.locator("#load-error")).toBeHidden();
  }
  await header(page).getByRole("link", { name: "Bộ sưu tập" }).click();
  await expect(page).toHaveURL(/\/vi\/collections\/$/);
  await context.close();
});

// Each face costs 15 to 40 KB. None is preloaded: Chrome would show nothing until it is there.
test("each page asks for the faces it uses, and no other", async ({ page }) => {
  const faces = (italic: boolean, bold: boolean, vietnamese: boolean) => [
    ...["be-vietnam-pro-400", ...(bold ? ["be-vietnam-pro-600"] : []), "newsreader", ...(italic ? ["newsreader-italic"] : [])].flatMap(face => vietnamese ? [`${face}-latin`, `${face}-vietnamese`] : [`${face}-latin`]),
    // The link to the Vietnamese page.
    ...(vietnamese ? [] : ["be-vietnam-pro-400-vietnamese"]),
  ].sort();
  for (const [path, italic, bold] of [[VI, true, true], [EN, true, true], ["/vi/explore/", false, true], ["/en/explore/", false, true], ["/vi/explore/ai/", false, true], ["/vi/collections/", false, false],
    ["/en/collections/", false, false], ["/vi/collections/agent-building/", false, false], ["/vi/guides/", false, true], ["/en/guides/", false, true], ["/vi/guides/choose-learning-path/", false, true]] as const) {
    await page.goto(path, { waitUntil: "networkidle" });
    const asked = await page.evaluate(() => performance.getEntriesByType("resource").map(({ name }) => /([a-z0-9-]+)\.[^/]*\.woff2$/.exec(name)?.[1]).filter(name => name !== undefined).sort());
    expect(asked, path).toEqual(faces(italic, bold, !path.startsWith("/en/")));
    await expect(page.locator("link[rel=preload][as=font]"), path).toHaveCount(0);
  }
});

test("the text is there before the fonts are", async ({ page }) => {
  let arrive = () => {};
  const fonts = new Promise<void>(done => { arrive = done; });
  await page.route("**/*.woff2", async route => { await fonts; await route.continue(); });
  await page.goto(VI, { waitUntil: "domcontentloaded" });
  await expect.poll(() => page.evaluate(() => performance.getEntriesByName("first-contentful-paint").length)).toBe(1);
  expect(await page.evaluate(() => [...document.fonts].some(({ family, status }) => family === "Newsreader" && status === "loaded"))).toBe(false);
  arrive();
});

test("nothing moves when the header begins to answer", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("watlas:theme", "dark");
    const moved: string[] = [];
    Object.assign(window, { moved });
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        const { value, sources } = entry as PerformanceEntry & { value: number; sources: { node?: Node }[] };
        moved.push(`${value.toFixed(4)} ${sources.map(({ node }) => (node as Element | undefined)?.outerHTML?.slice(0, 80)).join(" | ")}`);
      }
    }).observe({ type: "layout-shift" });
  });
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [VI, EN]) {
      const name = `${path} ${width}`;
      // The scripts wait until the page stands with its letters: what moves afterwards is the work of the scripts.
      let release = () => {};
      const held = new Promise<void>(done => { release = done; });
      await page.route("**/_astro/*.js", async route => { await held; await route.continue(); });
      await page.goto(path, { waitUntil: "commit" });
      await page.locator("footer").waitFor();
      // A face is asked for only when its letters are laid out, so "ready" can come too early: nothing may have moved for a while either.
      await expect.poll(() => page.evaluate(async () => {
        const { moved } = window as unknown as { moved: string[] };
        const before = moved.length;
        await new Promise(done => setTimeout(done, 300));
        return document.fonts.status === "loaded" && moved.length === before;
      }), { message: name }).toBe(true);
      const height = () => header(page).evaluate(element => element.getBoundingClientRect().height);
      const before = await height();
      await page.evaluate(() => { (window as unknown as { moved: string[] }).moved.length = 0; });
      release();
      await ready(page);
      await page.waitForTimeout(150);
      expect(await height(), name).toBe(before);
      expect(await page.evaluate(() => (window as unknown as { moved: string[] }).moved), name).toEqual([]);
      await page.unrouteAll({ behavior: "wait" });
    }
  }
});

test("header, menu, panel and footer have no fault that axe can see", async ({ page }) => {
  test.setTimeout(90_000);
  const look = async (name: string, at: string) => {
    const found = await page.evaluate(async context => {
      const { axe: run } = window as unknown as { axe: { run: (context: string) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[]; passes: unknown[] }> } };
      const { violations, passes } = await run.run(context);
      return { faults: violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target.join(" ")).join(", ")}`), passes: passes.length };
    }, at);
    expect(found.faults, name).toEqual([]);
    expect(found.passes, name).toBeGreaterThan(2);
  };
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await page.evaluate(axe);
      const name = `${colorScheme} ${width}`;
      await look(`${name} header`, "header");
      await look(`${name} footer`, "footer");
      if (width === 390) await header(page).getByRole("button", { name: "Menu" }).click();
      else await header(page).getByRole("button", { name: /^Giao diện: / }).click();
      await look(`${name} opened`, "header");
      await openPanel(page);
      await look(`${name} panel`, "dialog[open]");
      await page.keyboard.type("ai");
      await expect(panel(page).getByRole("option")).toHaveCount(10);
      await look(`${name} results`, "dialog[open]");
      // Loading the same address again would bring the panel back with its words.
      await page.keyboard.press("Escape");
      await expect(panel(page)).toBeHidden();
    }
  }
});

test("the library in the panel is the whole library", async ({ page }) => {
  await open(page);
  await openPanel(page);
  const sizes = await panel(page).getByRole("option").evaluateAll(all => all.map(option => Number(/(\d+) workflow/.exec(option.textContent ?? "")?.[1])));
  expect(sizes.reduce((sum, size) => sum + size, 0)).toBe(library.length);
});

test.describe("the shared script that starts all interactive parts", () => {
  // A new page, a page of the old look, and an address whose unfiltered list would read like the answer.
  for (const route of ["/vi/explore/?q=api", "/", "/en/guides/", "/vi/about/"]) for (const way of ["is gone", "does not arrive"]) {
    test(`${way}: ${route} says so at the top`, async ({ page }) => {
      await page.route("**/_astro/island.*.js", asked => way === "is gone" ? asked.fulfill({ status: 404 }) : asked.abort());
      await page.goto(route);
      const notice = page.locator("#load-error");
      await expect(notice).toBeInViewport();
      await expect(notice.getByRole("link", { name: route.startsWith("/en/") ? "Reload the page" : "Tải lại trang" })).toBeVisible();
    });
  }
  test("no notice when it arrives, nor for an error of another kind", async ({ page }) => {
    await page.goto("/vi/explore/?q=api");
    await expect(page.getByRole("searchbox", { name: "Từ khóa" })).toBeEnabled();
    await page.evaluate(async () => {
      const image = document.body.appendChild(new Image());
      await new Promise(done => { image.onerror = done; image.src = "/missing.png"; });
      setTimeout(() => { throw new Error("a fault of a script that did arrive"); });
      await new Promise(done => setTimeout(done, 50));
    });
    await expect(page.locator("#load-error")).toBeHidden();
  });
});
