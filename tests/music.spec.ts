import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("music starts quietly without a click when autoplay is allowed", async ({ playwright, baseURL }) => {
  const browser = await playwright.chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  try {
    const page = await browser.newPage({ baseURL, reducedMotion: "reduce" });
    await page.goto("/");
    const pause = page.getByRole("button", { name: "Pause music" });
    await expect(pause).toBeVisible();
    await pause.hover();
    await expect(page.getByRole("slider", { name: "Music volume" })).toHaveValue("5");
  } finally {
    await browser.close();
  }
});

test("links and keyboard navigation never unlock blocked music", async ({ page }) => {
  const tracks: string[] = [];
  page.on("request", request => {
    if (request.url().endsWith(".mp3")) tracks.push(request.url());
  });
  await page.goto("/");
  const play = page.getByRole("button", { name: "Play music" });
  const navigation = page.getByRole("navigation", { name: "Main" });
  await navigation.getByRole("link", { name: "Blog" }).click();
  await expect(page).toHaveURL("/blog");
  expect(page.context().pages()).toHaveLength(1);
  await page.goBack();
  await expect(page).toHaveURL("/");
  await navigation.getByRole("link", { name: "Projects" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Personal projects." })).toBeInViewport();
  await expect(play).toBeVisible();
  expect(tracks).toHaveLength(0);
});

test("leaving the page pauses music until the visitor presses play", async ({ page }) => {
  await page.goto("/");
  const play = page.getByRole("button", { name: "Play music" });
  const pause = page.getByRole("button", { name: "Pause music" });
  await expect(play).toBeVisible();
  await play.click();
  await expect(pause).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(play).toBeVisible();
  await page.mouse.click(400, 400);
  await page.keyboard.press("ArrowDown");
  await expect(play).toBeVisible();
  await play.click();
  await expect(pause).toBeVisible();
});

test("the keyboard controls keep the volume across pause and resume", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => {
    if (request.url().endsWith(".mp3")) requests.push(request.url());
  });
  await page.goto("/");
  const play = page.getByRole("button", { name: "Play music" });
  const pause = page.getByRole("button", { name: "Pause music" });
  const volume = page.getByRole("slider", { name: "Music volume" });
  await expect(play).toBeVisible();
  await expect(volume).toBeHidden();
  expect(requests).toHaveLength(0);
  await page.keyboard.press("Tab");
  await expect(play).toBeFocused();
  await expect(volume).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(pause).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(volume).toBeFocused();
  await expect(volume).toHaveValue("5");
  await volume.press("Home");
  await expect(volume).toHaveAttribute("aria-valuetext", "0%");
  await volume.press("ArrowRight");
  await pause.click();
  await play.press("Space");
  await expect(pause).toBeVisible();
  await expect(volume).toHaveValue("1");
  expect(requests).toHaveLength(1);
});

test("the volume control hides when the pointer leaves during playback", async ({ page }) => {
  await page.goto("/");
  const player = page.getByRole("group", { name: "Background music" });
  const speaker = player.getByRole("button");
  const volume = player.getByRole("slider");
  await speaker.hover();
  await expect(volume).toBeVisible();
  await speaker.click();
  await expect(speaker).toHaveAccessibleName("Pause music");
  await volume.click();
  await page.mouse.move(400, 400);
  await expect(volume).toBeHidden();
  await expect(speaker).toHaveAccessibleName("Pause music");
});

test("a failed music request can be retried", async ({ page }) => {
  await page.route("**/*.mp3", route => route.abort(), { times: 1 });
  await page.goto("/");
  const play = page.getByRole("button", { name: "Play music" });
  await play.click();
  await expect(page.getByRole("status")).toContainText("retry");
  await play.click();
  await expect(page.getByRole("button", { name: "Pause music" })).toBeVisible();
  await expect(page.getByRole("status")).toBeEmpty();
});

for (const [width, height] of [[320, 568], [667, 375], [844, 390], [1440, 810]]) {
  test(`music controls clear the index and contact links at ${width}px`, async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, reducedMotion: "reduce" });
    await page.goto("/#career");
    const player = page.getByRole("group", { name: "Background music" });
    await expect(player.getByRole("slider")).toBeHidden();
    await player.getByRole("button").tap();
    await expect(player.getByRole("button", { name: "Pause music" })).toBeVisible();
    await expect(player.getByRole("slider")).toBeInViewport({ ratio: 1 });
    const index = page.getByRole("navigation", { name: "Section index" });
    const last = (await index.getByRole("link").last().boundingBox())!;
    expect(last.y + last.height).toBeLessThan((await player.boundingBox())!.y);
    await page.touchscreen.tap(width - 10, 5);
    await expect(player.getByRole("slider")).toBeHidden();
    await page.getByRole("contentinfo").evaluate(el => el.scrollIntoView({ block: "end" }));
    const email = page.getByRole("link", { name: "thomas@chainyo.dev" });
    await expect(email).toBeInViewport();
    await expect.poll(async () => {
      const box = (await player.boundingBox())!;
      return box.y + box.height < (await email.boundingBox())!.y;
    }).toBe(true);
    await player.getByRole("button").tap();
    await expect(player.getByRole("button", { name: "Play music" })).toBeVisible();
    await page.close();
  });
}
