import { expect, type Page } from "@playwright/test";

/** Parts of My workflows, for every test that visits it. */
export const region = (page: Page, name: string | RegExp) => page.getByRole("region", { name });
/** The workflow of the last visit stands alone above the lists. */
export const lead = (page: Page) => region(page, /^(?:Làm tiếp|Go on): /);
/** All workflows under way: the one above the lists and the others. */
export const active = (page: Page) => page.locator(".desk-first h2, section[aria-labelledby=my-in-progress] h3");

/** Answers the question before something is lost and returns its text. The focus starts on the answer that keeps everything. */
export async function answer(page: Page, yes: boolean) {
  const question = page.getByRole("alertdialog");
  const keep = question.getByRole("button").last();
  await expect(keep).toBeFocused();
  const text = await question.innerText();
  await (yes ? question.getByRole("button").first() : keep).click();
  await expect(question).toHaveCount(0);
  return text;
}
