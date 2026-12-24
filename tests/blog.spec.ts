import { expect, test } from "@playwright/test";

const article = "/blog/the-2026-focus-for-developers-crafting-skills";
const site = "https://chainyo.dev";

for (const width of [1440, 390]) {
  test(`read the original article at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto("/blog");
    await expect(page.getByRole("link", { name: /Home/ })).toHaveAttribute("href", "/");
    await expect(page.getByRole("link", { name: /PicAIsso/ })).toHaveAttribute("target", "_blank");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", site + "/blog");
    await page.getByRole("link", { name: /Crafting Skills/ }).click();
    await expect(page).toHaveURL(article);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Crafting Skills/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", site + article);
    const contents = page.getByRole("navigation", { name: "On this page" });
    const chapter = contents.getByRole("link", { name: "Case Study Timeline" });
    if (!await chapter.isVisible()) await contents.getByText("Contents").click();
    await chapter.click();
    await expect(page).toHaveURL(article + "#case-study-timeline");
    await expect(page.getByRole("heading", { name: "Case Study Timeline" })).toBeInViewport();
    await page.locator("summary", { hasText: "Openspec Task Final Analyzer" }).click();
    await expect(page.getByRole("button", { name: "Copy code" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.getByRole("button", { name: "Switch to light mode" }).click();
    await page.getByRole("link", { name: /All writing/ }).click();
    await expect(page).toHaveURL("/blog");
    await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
  });
}

test("copy the article and its code sample", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(article);
  await page.getByRole("button", { name: "Copy Markdown" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain("## Case Study Timeline");
  await page.locator("summary", { hasText: "Openspec Task Final Analyzer" }).click();
  await page.getByRole("button", { name: "Copy code" }).click();
  const code = await page.locator("pre code").textContent();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(code);
});

test("Cloudflare serves the article, feed, sitemap and missing pages", async ({ request }) => {
  for (const path of ["/", "/blog", article]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain(`rel="canonical" href="${site}${path}"`);
  }
  for (const path of ["/rss.xml", "/sitemap-0.xml"]) {
    expect(await (await request.get(path)).text()).toContain(site + article);
  }
  const missing = await request.get("/blog/missing-article");
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("Page not found");
});
