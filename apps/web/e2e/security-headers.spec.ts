import { expect, test } from "@playwright/test";

test("trusted static CSP preserves hydration without allowing arbitrary scripts", async ({ page }) => {
  const violations: string[] = [];
  await page.exposeFunction("recordPolicyViolation", (directive: string) => violations.push(directive));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      // Record in the test runner, outside the document.
      (window as unknown as { recordPolicyViolation: (value: string) => void }).recordPolicyViolation(event.effectiveDirective);
    });
  });
  const response = await page.goto("/vi/workflows/rag-design/");
  expect(response?.ok()).toBe(true);
  const headers = response?.headers() ?? {};
  expect(headers["content-security-policy"]).toContain("script-src 'self' 'sha256-");
  expect(headers["content-security-policy"]).toContain("script-src-attr 'none'");
  expect(headers["content-security-policy"]).not.toContain("unsafe-");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  await expect(page.getByRole("button", { name: "Bắt đầu workflow", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Bắt đầu workflow", exact: true }).click();
  await expect(page.locator(".wm [data-id]").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Hoàn thành bước này", exact: true })).toBeVisible();
  // The map zooms with styles set through the DOM.
  await page.getByRole("button", { name: "Phóng to" }).click();
  await expect(page.locator(".wm")).toHaveAttribute("style", /\d/);
  await page.goto("/vi/my-workflows/");
  await expect(page.getByRole("region", { name: /Đang thực hiện/ })).toBeVisible();
  await page.goto("/vi/guides/");
  await page.goto("/");
  await page.getByRole("searchbox").or(page.locator("#global-query")).first().fill("kiểm thử");
  await expect(page.locator("#global-query")).toHaveValue("kiểm thử");
  expect(violations).toEqual([]);
  // Actual inline injection must be rejected; Playwright's own evaluate is exempt,
  // but a script element created by it is not.
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.watlasUnsafeScriptExecuted = true";
    document.head.append(script);
  });
  await expect.poll(() => violations).toContain("script-src-elem");
  expect(await page.evaluate(() => (window as unknown as { watlasUnsafeScriptExecuted?: boolean }).watlasUnsafeScriptExecuted)).toBeUndefined();
  // The same holds for an event handler in markup and for an injected style.
  await page.evaluate(() => {
    const holder = document.createElement("div");
    holder.innerHTML = '<img src="data:," onerror="window.watlasUnsafeScriptExecuted = true">';
    document.body.append(holder);
  });
  await expect.poll(() => violations).toContain("script-src-attr");
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = "body { display: none }";
    document.head.append(style);
  });
  await expect.poll(() => violations).toContain("style-src-elem");
  await expect(page.locator("body")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { watlasUnsafeScriptExecuted?: boolean }).watlasUnsafeScriptExecuted)).toBeUndefined();
});

test("fonts come from the site and from nowhere else", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", request => { if (request.resourceType() === "font") fonts.push(request.url()); });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const { origin } = new URL(page.url());
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.filter(url => new URL(url).origin !== origin)).toEqual([]);
  // The faces that the headline and the text ask for are really there, with Vietnamese letters.
  expect(await page.evaluate(() => ["500 20px Newsreader", "400 16px 'Be Vietnam Pro'"].map(font => document.fonts.check(font, "Aắ")))).toEqual([true, true]);
  const outcome = await page.evaluate(() => {
    const refused = new Promise<string>(resolve => { document.addEventListener("securitypolicyviolation", event => resolve(event.effectiveDirective), { once: true }); });
    new FontFace("Elsewhere", "url(https://fonts.invalid/x.woff2)").load().catch(() => undefined);
    return refused;
  });
  expect(outcome).toBe("font-src");
});

test("the pointers are pictures of the site, and no other picture may load", async ({ page }) => {
  const refused: string[] = [];
  page.on("console", message => { if (/Content Security Policy/.test(message.text())) refused.push(message.text()); });
  await page.goto("/");
  const pointers = await page.evaluate(() => ["html", "main p", "main a"].map(part => getComputedStyle(document.querySelector(part) as Element).cursor));
  const names = pointers.map(pointer => pointer.match(/\/_astro\/(\w+)\.[\w-]+\.svg"\) \d+ \d+, (?:auto|text|pointer)$/)?.[1]);
  expect(names).toEqual(["needle", "line", "here"]);
  const load = (address: string) => page.evaluate(src => new Promise<boolean>(resolve => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = src;
  }), address);
  for (const pointer of pointers) expect(await load(pointer.match(/url\("([^"]+)"/)?.[1] ?? "")).toBe(true);
  expect(refused).toEqual([]);
  expect(await load("https://pictures.invalid/x.png")).toBe(false);
  expect(await load("data:image/gif;base64,R0lGODlhAQABAAAAACw=")).toBe(false);
  await expect.poll(() => refused.length).toBe(2);
});

test("static preview rejects unsafe methods and preserves error status", async ({ request }) => {
  const post = await request.post("/");
  expect(post.status()).toBe(405);
  expect(post.headers().allow).toBe("GET, HEAD");
  const head = await request.head("/");
  expect(head.status()).toBe(200);
  expect((await head.body()).length).toBe(0);
  const missing = await request.get("/vi/does-not-exist/");
  expect(missing.status()).toBe(404);
  expect(missing.headers()["x-content-type-options"]).toBe("nosniff");
});
