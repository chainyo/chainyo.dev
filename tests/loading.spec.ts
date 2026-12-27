import { expect, test } from "@playwright/test";

test("a direct project visit starts the atlas only when the visitor scrolls back", async ({ page }) => {
  const workers: string[] = [];
  page.on("worker", worker => workers.push(worker.url()));
  await page.goto("/#personal");
  await expect(page.getByRole("heading", { name: "Personal projects." })).toBeInViewport();
  await expect(page.locator("canvas")).toBeHidden();
  expect(workers).toHaveLength(0);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator("canvas")).toBeVisible({ timeout: 15000 });
  expect(workers).toHaveLength(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("canvas")).toBeHidden();
  await expect(page.locator("#day")).toBeVisible();
  await page.evaluate(() => scrollTo({
    top: document.getElementById("painting")!.offsetHeight - innerHeight,
    behavior: "instant",
  }));
  await expect(page.locator("#night")).toHaveCSS("opacity", "1");
  await expect(page.locator("#night")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("canvas")).toBeVisible();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  expect(workers).toHaveLength(1);
});

test("the painting animates while the map loads and catches up with the scroll position", async ({ page }) => {
  const pending = Promise.withResolvers<void>();
  await page.route(/\/atlas\.[^/]+\.(avif|webp)$/, async route => {
    await pending.promise;
    await route.continue();
  });
  const landmarks = page.getByRole("group", { name: "Career landmarks" });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("canvas")).toBeVisible({ timeout: 15000 });
    await expect(page.locator("#night")).toHaveJSProperty("complete", false);
    await page.evaluate(() => scrollTo({
      top: document.getElementById("painting")!.offsetHeight - innerHeight,
      behavior: "instant",
    }));
    await expect(landmarks).toBeHidden();
  } finally {
    pending.resolve();
  }
  await expect(landmarks.getByRole("link", { name: "Material Difference" })).toBeInViewport();
  await expect(page.locator("canvas")).toBeVisible();
});

test("the painting still animates without offscreen canvas support", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, "transferControlToOffscreen", { value: undefined });
  });
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible({ timeout: 15000 });
});

test("only fingerprinted assets get immutable caching", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const home = await page.goto("/");
  const painting = await page.locator("#day").evaluate((image: HTMLImageElement) => image.currentSrc);
  const asset = await request.head(painting);
  expect(asset.headers()["cache-control"]).toContain("immutable");
  expect(home!.headers()["cache-control"]).not.toContain("immutable");
});

for (const failed of [false, true]) {
  test(`the homepage stays usable when the painting ${failed ? "fails" : "loads slowly"}`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const painting = page.locator("#day");
    const url = await painting.evaluate((img: HTMLImageElement) => img.currentSrc);
    await page.goto("about:blank");
    if (failed) await page.setViewportSize({ width: 390, height: 844 });
    else await page.emulateMedia({ reducedMotion: "no-preference" });
    const pending = Promise.withResolvers<void>();
    await page.route(url, async route => {
      await pending.promise;
      if (failed) await route.abort();
      else await route.continue();
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const preview = page.locator(".underpainting");
    const compass = page.locator(".compass");
    try {
      await expect(compass).toBeVisible();
      await expect(compass).toHaveCSS("opacity", "1");
      if (!failed) {
        const needle = compass.locator("g");
        const angle = () => needle.evaluate(el => getComputedStyle(el).transform);
        const initial = await angle();
        await expect.poll(angle).not.toBe(initial);
      }
      await preview.evaluate((image: HTMLImageElement) => image.decode());
      await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
      await page.getByRole("link", { name: "Blog", exact: true }).click({ trial: true });
      await page.screenshot({ path: info.outputPath("loading.jpg") });
    } finally {
      pending.resolve();
    }
    await expect(compass).toBeHidden();
    if (failed) {
      await expect(preview).toBeVisible();
      await expect(painting).toBeHidden();
    } else {
      await painting.evaluate((image: HTMLImageElement) => image.decode());
      await expect(painting).toBeVisible();
      await expect(preview).toBeHidden();
    }
  });
}
