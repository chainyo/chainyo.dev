import { expect, test, type Page } from "@playwright/test";

async function scroll(page: Page, fraction: number) {
  await page.evaluate(
    (p) =>
      window.scrollTo({
        top: p * (document.getElementById("painting")!.offsetHeight - innerHeight),
        behavior: "instant",
      }),
    fraction,
  );
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}

for (const [width, height] of [
  [1440, 810],
  [390, 844],
  [844, 390],
  [1024, 768],
]) {
  test(`explore and reverse at ${width}px`, async ({ page }, info) => {
    test.slow(!!process.env.CI, "The runner renders WebGL in software");
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (
        m.type() === "error" ||
        (m.type() === "warning" && !m.text().includes("GPU stall due to ReadPixels"))
      )
        errors.push(m.text());
    });
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const picture = (name: string) => page.screenshot({ path: info.outputPath(name + ".jpg"), quality: 90 });
    const home = page.getByRole("link", { name: "Thomas Chaigneau" });
    await expect(home).toBeInViewport({ ratio: 1 });
    const navigation = page.getByRole("navigation", { name: "Main" });
    const start = (await navigation.boundingBox())!;
    expect(start.x).toBeGreaterThan(width / 2);
    const headline = page.getByRole("heading", { level: 1 });
    await expect(headline).toBeInViewport({ ratio: 1 });
    const markers = page.getByRole("group", { name: "Career landmarks" });
    await expect(markers).toBeHidden();
    await expect(page.getByText("Material Difference", { exact: true }).last()).not.toBeInViewport();
    await expect(page.locator("canvas")).toBeVisible();
    const first = await picture("day");
    await expect.poll(async () => first.equals(await picture("motion")), { timeout: 20_000 }).toBe(false);
    expect(errors).toEqual([]);
    await scroll(page, 0.43);
    await expect(markers).toBeHidden();
    if (!process.env.CI) await picture("mix");
    await scroll(page, 1);
    const summit = markers.getByRole("link", { name: "Material Difference" });
    await expect(markers.getByRole("link")).toHaveCount(8);
    const labels = await markers.getByRole("link").evaluateAll(links => links.map(link => {
      const range = document.createRange();
      range.selectNodeContents(link);
      return range.getBoundingClientRect();
    }));
    for (const [i, a] of labels.entries()) {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(width);
      for (const b of labels.slice(i + 1)) {
        expect(Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom)).toBeGreaterThan(0);
      }
    }
    await expect(summit).toBeInViewport();
    await expect(headline).toBeInViewport({ ratio: 1 });
    const menu = (await navigation.boundingBox())!;
    const label = (await summit.getByText("Material Difference").boundingBox())!;
    const brand = (await home.boundingBox())!;
    expect(menu.x).toBeGreaterThan(brand.x + brand.width);
    if (width > 680) {
      expect(menu.x + menu.width / 2).toBeCloseTo(width / 2, 0);
      expect(menu.x + menu.width).toBeLessThan(label.x);
    } else {
      expect(menu.y + menu.height).toBeLessThan(label.y);
    }
    if (!process.env.CI) await picture("night");
    const anchor = (await summit.boundingBox())!.x;
    await page.mouse.move(width * 0.88, height * 0.7);
    await expect.poll(async () => Math.abs((await summit.boundingBox())!.x - anchor)).toBeGreaterThan(2);
    await summit.click();
    const entry = page.getByRole("heading", { name: "Material Difference" });
    await expect(entry).toBeInViewport();
    await expect(page.getByRole("listitem").filter({ has: entry }).locator("p")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Experience." })).toBeInViewport();
    await expect(markers).not.toBeInViewport();
    if (!process.env.CI) await picture("timeline");
    await scroll(page, 0);
    await expect(markers).toBeHidden();
    expect((await navigation.boundingBox())!.x).toBeCloseTo(start.x, 0);
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    expect(errors).toEqual([]);
  });
}

test("the phone keeps the same render buffer during the zoom and resizes it on rotation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  const ratio = await page.locator("#day").evaluate((img: HTMLImageElement) => img.naturalWidth / img.naturalHeight);
  const aspectError = () => canvas.evaluate((el: HTMLCanvasElement, ratio) => Math.max(
    Math.abs(el.width / el.height - ratio),
    Math.abs(el.clientWidth / el.clientHeight - ratio),
  ), ratio);
  await expect.poll(aspectError).toBeLessThan(0.01);
  const bufferSize = () => canvas.evaluate((el: HTMLCanvasElement) => [el.width, el.height]);
  const portraitSize = await bufferSize();
  const opening = await canvas.boundingBox();
  await scroll(page, 1);
  const landmarks = page.getByRole("group", { name: "Career landmarks" });
  const summit = landmarks.getByRole("link", { name: "Material Difference" });
  await expect(summit).toBeInViewport();
  expect((await canvas.boundingBox())!.width).toBeLessThan(opening!.width);
  expect(await bufferSize()).toEqual(portraitSize);
  await page.setViewportSize({ width: 844, height: 390 });
  await scroll(page, 1);
  await expect.poll(bufferSize).not.toEqual(portraitSize);
  await expect.poll(aspectError).toBeLessThan(0.01);
  await expect(summit).toBeInViewport();
  await expect(canvas).toBeVisible();
});

test("main navigation links to projects, the blog and both profiles", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav).toBeInViewport({ ratio: 1 });
  for (const [name, url] of [
    ["Blog", "/blog"],
    ["GitHub", "https://github.com/chainyo"],
    ["LinkedIn", "https://www.linkedin.com/in/chainyo/"],
  ]) {
    await expect(nav.getByRole("link", { name })).toHaveAttribute("href", url);
  }
  await nav.getByRole("link", { name: "Projects" }).click();
  await expect(page.getByRole("heading", { name: "Personal projects." })).toBeInViewport();
});

test("reduced motion supports both views", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("canvas")).toBeHidden();
  await scroll(page, 1);
  await expect(
    page.getByRole("group", { name: "Career landmarks" }).getByRole("link", { name: "Arkéa" }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toBeHidden();
  await page.getByRole("link", { name: "Thomas Chaigneau" }).click();
  await expect(page).toHaveURL(/#painting$/);
  await expect(
    page.getByRole("group", { name: "Career landmarks" }).getByRole("link", { name: "Arkéa" }),
  ).toBeHidden();
});

test("the lava and ridge particles move while the markers stay still", async ({ page }) => {
  test.slow(!!process.env.CI, "The runner renders WebGL in software");
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  await scroll(page, 1);
  const landmarks = page.getByRole("group", { name: "Career landmarks" });
  const source = landmarks.getByRole("link", { name: "Open source", exact: true });
  await expect(source).toBeInViewport();
  const marker = await source.boundingBox();
  const route = () => page.screenshot({ clip: { x: 550, y: 465, width: 200, height: 115 } });
  const ridge = () => page.screenshot({ clip: { x: 570, y: 275, width: 200, height: 100 } });
  const first = await route();
  const background = await ridge();
  const frames = { timeout: 20_000 };
  await expect.poll(async () => first.equals(await route()), frames).toBe(false);
  await expect.poll(async () => background.equals(await ridge()), frames).toBe(false);
  expect(await source.boundingBox()).toEqual(marker);
  await source.click();
  await expect(page.getByRole("heading", { name: "Open source contributions." })).toBeInViewport();
});

test("the route works without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, "transferControlToOffscreen", { value: undefined });
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  const group = page.getByRole("group", { name: "Career landmarks" });
  for (const name of ["Arkéa", "Wordcab", "Owkin", "CHAPTR", "Mistral AI", "Kubeply", "Material Difference", "Open source"]) {
    await scroll(page, 1);
    await expect(page.locator("canvas")).toBeHidden();
    await group.getByRole("link", { name }).click();
    const destination = name === "Open source" ? page : page.getByRole("region", { name: "Experience." });
    await expect(destination.getByRole("heading", { name })).toBeInViewport();
  }
});

test("the cartographer and the cloud bank move independently of scroll", async ({ page }, info) => {
  test.slow(!!process.env.CI, "The runner renders WebGL in software");
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.clock.install();
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  const shot = async (name: string, x: number, y: number, width: number, height: number) =>
    page.screenshot({ clip: { x, y, width, height }, path: info.outputPath(name + ".png") });
  const pose = () => shot("figure", 1345, 360, 327, 420);
  const sky = () => shot("sky", 706, 85, 234, 119);
  const first = await pose(),
    clouds = await sky();
  await page.clock.fastForward(3400);
  const next = await shot("moving", 1345, 360, 327, 420);
  expect(first.equals(next)).toBe(false);
  expect(clouds.equals(await shot("clouds", 706, 85, 234, 119))).toBe(false);
  await page.clock.fastForward(4300);
  await shot("valley", 1345, 360, 327, 420);
});

for (const [width, height] of [
  [1440, 844],
  [1001, 540],
  [390, 844],
]) {
  test(`section index at ${width}px`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    await page.goto("/#material-difference");
    const nav = page.getByRole("navigation", { name: "Section index" });
    await expect(nav).toBeInViewport();
    const employers = nav.getByRole("group", { name: "Experience" });
    await expect(employers.getByRole("link")).toHaveCount(7);
    await expect(nav.getByRole("link")).toHaveCount(12);
    for (const link of await nav.getByRole("link").all()) {
      await expect(link).toBeInViewport({ ratio: 1 });
    }
    await nav.getByRole("link", { name: "Experience" }).click();
    await expect(page.getByRole("heading", { name: "Experience." })).toBeInViewport();
    await expect(page.getByRole("listitem").first().locator("p")).toBeHidden();
    for (const name of [
      "Mistral AI",
      "Open source",
      "Tools",
      "Personal projects",
      "Writing & talks",
      "Arkéa",
      "CHAPTR",
      "Owkin",
      "Wordcab",
      "Kubeply",
      "Material Difference",
    ]) {
      const isRole = !["Open source", "Tools", "Personal projects", "Writing & talks"].includes(name);
      const item = (isRole ? employers : nav).getByRole("link", { name });
      await item.click();
      await expect(item).toHaveAttribute("aria-current", "location");
      if (name === "Tools") {
        await expect(page.getByRole("region", { name })).toBeInViewport({ ratio: 1 });
      } else if (isRole) {
        const role = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name }) });
        await expect(role.getByRole("heading")).toBeInViewport();
        await expect(role.locator("p")).toBeVisible();
      } else {
        await expect(page.getByRole("heading", { name, level: 2 })).toBeInViewport();
      }
      await page.screenshot({ path: info.outputPath(name + ".jpg"), quality: 90 });
    }
  });
}

for (const width of [390, 1440]) {
  test(`the index follows tools between open source and projects at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 840 });
    await page.goto("/#open-source");
    const nav = page.getByRole("navigation", { name: "Section index" });
    const projects = page.getByRole("region", { name: "Personal projects." });
    for (const [position, name, numeral] of [
      [0.95, "Open source", "II"],
      [0.7, "Tools", "III"],
      [0.4, "Personal projects", "IV"],
      [0.7, "Tools", "III"],
      [0.95, "Open source", "II"],
    ] as const) {
      await projects.evaluate((section, fraction) => {
        window.scrollBy({ top: section.getBoundingClientRect().top - innerHeight * fraction, behavior: "instant" });
      }, position);
      await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "location");
      if (width === 390) {
        await expect(nav.locator("svg")).toBeHidden();
        const marked = await nav.locator("b").evaluateAll(numbers =>
          numbers.filter(number => getComputedStyle(number, "::before").content !== "none")
            .map(number => number.textContent),
        );
        expect(marked).toEqual([numeral]);
      } else if (name === "Tools") {
        const banner = (await page.getByRole("region", { name }).boundingBox())!;
        const connector = await nav.locator("path").evaluate(path => path.getBoundingClientRect());
        expect(Math.abs(connector.top - banner.y)).toBeLessThan(1);
        expect(Math.abs(connector.bottom - banner.y - banner.height)).toBeLessThan(1);
      }
    }
  });
}

for (const width of [320, 768, 1440]) {
  test(`full-width contact footer at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.goto("/#epilogue");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("button")).toHaveCount(0);
    await expect(footer.getByRole("navigation", { name: "Social profiles" })).toHaveText("", { useInnerText: true });
    const index = page.getByRole("navigation", { name: "Section index" });
    await expect(index.getByRole("link", { name: "Epilogue" })).toHaveCount(0);
    const image = footer.locator("img");
    await image.evaluate((img: HTMLImageElement) => img.decode());
    const scene = (await image.boundingBox())!;
    const sidebar = (await index.boundingBox())!;
    expect(sidebar.y + sidebar.height).toBeLessThanOrEqual(scene.y + 1);
    expect(scene.x).toBeLessThanOrEqual(0);
    expect(scene.x + scene.width).toBeGreaterThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(await footer.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    for (const [name, url] of [
      ["thomas@chainyo.dev", "mailto:thomas@chainyo.dev"],
      ["GitHub", "https://github.com/chainyo"],
      ["X", "https://x.com/chainyo_ai"],
      ["LinkedIn", "https://www.linkedin.com/in/chainyo/"],
    ]) {
      const link = footer.getByRole("link", { name, exact: true });
      await expect(link).toHaveAttribute("href", url);
      await expect(link).toBeInViewport({ ratio: 1 });
    }
  });
}

test("the valley moves continuously in view and pauses offscreen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#epilogue");
  const footer = page.getByRole("contentinfo");
  const running = () => footer.evaluate(el => el.getAnimations({ subtree: true })
    .some(a => a.playState === "running" && a.effect?.getTiming().iterations === Infinity));
  await expect.poll(running).toBe(true);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(running).toBe(false);
  await footer.evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  await expect.poll(running).toBe(true);
});

test("writing shows selected work in date order and keeps earlier articles accessible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#writing");
  const writing = page.getByRole("region", { name: "Writing & talks" });
  const links = writing.getByRole("link");
  const dates = await links.locator("time").evaluateAll(items => items.map(item => item.getAttribute("datetime")));
  expect(dates).toEqual([...dates].sort().reverse());
  const destinations = await links.evaluateAll((items) =>
    items.map((item) => (item as HTMLAnchorElement).href),
  );
  expect(destinations).toEqual(expect.arrayContaining([
    "https://kubeply.com/blog/kubernetes-ai-agent-benchmark-results/",
    "https://kubeply.com/blog/how-infra-bench-evaluates-ai-agents-kubernetes/",
    "https://kubeply.com/blog/introducing-infra-bench/",
    new URL("/blog/the-2026-focus-for-developers-crafting-skills", page.url()).href,
    "https://wordcab.github.io/wordcab-posts/blog/2023/07/13/wordcab-transcribe/",
    "https://www.youtube.com/watch?v=ghKqy6Tzo-E",
    "https://wordcab.github.io/wordcab-posts/blog/2023/04/04/turbocharge-your-tokenization-exploiting-parallelism/",
  ]));
  const recording = writing.getByRole("link", { name: /PicAIsso.*AI Planet.*YouTube/ });
  await expect(recording.getByRole("img", { name: "YouTube" })).toBeVisible();
  const earlier = writing.getByText("View earlier writing");
  const medium = writing.getByRole("link", { name: /Medium/ });
  await expect(medium).toHaveCount(0);
  await earlier.press("Enter");
  await expect(medium).toHaveCount(4);
  const stories = await medium.evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
  expect(new Set(stories).size).toBe(4);
  for (const story of stories) expect(new URL(story).hostname).toBe("medium.com");
  await earlier.click();
  await expect(medium).toHaveCount(0);
});

test("every employer has a transparent mark", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#material-difference");
  const logos = page.getByRole("listitem").locator('img[alt=""]');
  await expect(logos).toHaveCount(7);
  for (const image of await logos.all()) {
    await image.evaluate(img => { img.closest("details")!.open = true });
    await image.scrollIntoViewIfNeeded();
    const result = await image.evaluate(async (logo: HTMLImageElement) => {
      await logo.decode();
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.drawImage(logo, 0, 0, 64, 64);
      const alpha = ctx.getImageData(0, 0, 64, 64).data.filter((_, index) => index % 4 === 3);
      return alpha.includes(0) && alpha.includes(255);
    });
    expect(result).toBe(true);
  }
});

test("each role has its own painting", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#material-difference");
  const entries = page.getByRole("listitem");
  await expect(entries).toHaveCount(7);
  const paintings = new Set<string>();
  for (const entry of await entries.all()) {
    const scene = entry.getByRole("img");
    await scene.scrollIntoViewIfNeeded();
    await expect.poll(() => scene.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(320);
    paintings.add(
      await scene.evaluate(async (image: HTMLImageElement) => {
        await image.decode();
        return image.currentSrc;
      }),
    );
  }
  expect(paintings.size).toBe(7);
});

test("external links and individual articles open in new tabs", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const homepage = page.url();
  const origin = new URL(homepage).origin;
  await context.route(url => url.origin !== origin, route =>
    route.fulfill({ contentType: "text/html", body: "<title>External destination</title>" }),
  );
  await page.getByText("View earlier writing").click();
  for (const link of await page.locator('a[href]:not([href^="#"], [href^="mailto:"], [href="/blog"])').all()) {
    const url = await link.evaluate((a: HTMLAnchorElement) => a.href);
    const [tab] = await Promise.all([page.waitForEvent("popup"), link.click()]);
    await expect(tab).toHaveURL(url);
    if (new URL(url).origin !== origin) await expect(tab).toHaveTitle("External destination");
    expect(await tab.evaluate(() => window.opener === null)).toBe(true);
    await tab.close();
    await expect(page).toHaveURL(homepage);
  }
});

test("the Kubeply founder entry links to its open source work", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page
    .getByRole("heading", { name: "Experience." })
    .evaluate((heading) => heading.scrollIntoView({ behavior: "instant" }));
  const entry = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Kubeply" }) });
  await entry.hover();
  const link = entry.getByRole("link", { name: /Kubeply/ });
  await expect(link).toBeInViewport();
  await Promise.all([
    page.evaluate(
      () => new Promise<void>((done) => document.addEventListener("scrollend", () => done(), { once: true })),
    ),
    link.click(),
  ]);
  const group = page.getByRole("group", { name: "Kubeply" });
  const index = page.getByRole("navigation", { name: "Section index" });
  await expect(index.getByRole("link", { name: "Open source" })).toHaveAttribute("aria-current", "location");
  await expect(group).toBeInViewport({ ratio: 1 });
  await group.screenshot({ path: info.outputPath("kubeply.jpg"), quality: 90 });
});

for (const width of [320, 768, 1440]) {
  test(`selected work at ${width}px`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/#open-source");
    const contributions = page.getByRole("region", { name: "Open source contributions." });
    const index = page.getByRole("navigation", { name: "Section index" });
    await expect(index.getByRole("link", { name: "Open source", exact: true })).toBeInViewport();
    const projects = page.getByRole("region", { name: "Personal projects." });
    await expect(contributions.getByRole("group").first()).toHaveAccessibleName("Hugging Face");
    const kubeply = contributions.getByRole("group", { name: "Kubeply" });
    const wordcab = contributions.getByRole("group", { name: "Wordcab" });
    for (const group of [kubeply, wordcab]) {
      await expect(group.getByRole("article")).toHaveCount(3);
      await expect(group.getByRole("link")).toHaveCount(3);
      await expect(group).not.toContainText(/merged PRs|My pull requests/i);
    }
    for (const repo of ["infra-bench", "rudolint", "ai-infra-platform"]) {
      await expect(kubeply.getByRole("link", { name: repo, exact: true })).toHaveAttribute(
        "href",
        "https://github.com/kubeply/" + repo,
      );
    }
    for (const [name, repo] of [
      ["Transcribe", "wordcab-transcribe"],
      ["Python SDK", "wordcab-python"],
      ["Rate That ASR", "rtasr"],
    ]) {
      await expect(wordcab.getByRole("link", { name, exact: true })).toHaveAttribute(
        "href", "https://github.com/Wordcab/" + repo,
      );
    }
    const huggingFace = contributions.getByRole("group", { name: "Hugging Face" });
    const pilot = contributions.getByRole("group", { name: "Tauri Pilot" });
    await expect(huggingFace.getByRole("article")).toHaveCount(4);
    await expect(pilot.getByRole("article")).toHaveCount(1);
    await expect(contributions.getByRole("link", { name: "MCP server", exact: true })).toHaveAttribute(
      "href",
      "https://github.com/mpiton/tauri-pilot",
    );
    await expect(projects.getByRole("article")).toHaveCount(2);
    for (const section of [huggingFace, kubeply, wordcab, pilot, projects]) {
      for (const article of await section.getByRole("article").all()) {
        const repository = article.getByRole("heading").getByRole("link");
        await expect(repository).toHaveAttribute("href", /^https:\/\/github\.com\/[\w-]+\/[\w-]+$/);
        await repository.click({ trial: true });
        await expect(article.getByRole("img", { name: /^[\d,]+ GitHub stars?$/ })).toBeVisible();
        if (section === huggingFace || section === pilot) {
          const history = article.getByRole("link", { name: /^My pull requests/ });
          await expect(history).toHaveAccessibleName(`${await history.innerText()} merged in ${await repository.innerText()}`);
          const url = new URL((await history.getAttribute("href"))!);
          expect(url.origin + url.pathname).toBe((await repository.getAttribute("href")) + "/pulls");
          expect(url.searchParams.get("q")).toContain("author:chainyo");
          expect(url.searchParams.get("q")).toContain("is:merged");
          await history.click({ trial: true });
        }
      }
      for (const image of await section.locator("img").all()) {
        if (await image.getAttribute("loading") === "lazy") await image.scrollIntoViewIfNeeded();
        await image.evaluate((img: HTMLImageElement) => img.decode());
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await contributions.screenshot({ path: info.outputPath("contributions.jpg"), quality: 90 });
  });
}

test("tool rows move in opposite directions and pause on hover or keyboard focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#open-source");
  await page.evaluate(() => document.fonts.ready);
  const tools = page.getByRole("region", { name: "Tools" });
  const link = page.getByRole("link", { name: "Tools" });
  await link.click();
  await expect(link).toHaveAttribute("aria-current", "location");
  await expect(page).toHaveURL("/#tools");
  await expect(tools).toBeInViewport({ ratio: 1 });
  const positions = () => tools.getByRole("img", { name: /^(Python|AWS)$/ }).evaluateAll(
    images => images.map(img => img.getBoundingClientRect().x)
  );
  const start = await positions();
  expect(start).toHaveLength(2);
  await expect.poll(async () => {
    const [top, bottom] = await positions();
    return top < start[0] - 2 && bottom > start[1] + 2;
  }).toBe(true);
  const expectPaused = async () => {
    await expect.poll(async () => {
      const before = await positions();
      await page.waitForTimeout(150);
      return (await positions()).every((x, i) => x === before[i]);
    }).toBe(true);
  };
  const icon = (await tools.getByRole("img", { name: "Codex" }).boundingBox())!;
  await page.mouse.move(icon.x + icon.width / 2, icon.y + icon.height / 2);
  await expect(tools.getByText("Codex", { exact: true })).toBeVisible();
  await expectPaused();
  await page.keyboard.press("Escape");
  await expect(tools.getByText("Codex", { exact: true })).toBeHidden();
  const paused = await positions();
  await page.mouse.move(0, 0);
  await expect.poll(positions).not.toEqual(paused);
  await page.keyboard.press("Tab");
  await expect(tools).toBeFocused();
  await expectPaused();
});

test("reduced motion shows all tool logos once on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#personal");
  const tools = page.getByRole("region", { name: "Tools" });
  await tools.evaluate(el => el.scrollIntoView({ block: "center" }));
  const logos = tools.getByRole("img");
  await expect(logos).toHaveCount(19);
  await expect(tools.getByRole("img", { name: "Astral" })).toHaveCount(0);
  for (const name of ["Google Cloud", "FastAPI", "uv", "Ruff", "ty"]) {
    await expect(tools.getByRole("img", { name, exact: true })).toBeVisible();
  }
  for (const logo of await logos.all()) await expect(logo).toBeInViewport({ ratio: 0.999 });
  expect(await tools.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test("preview a role on hover and collapse it on exit", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page
    .getByRole("heading", { name: "Experience." })
    .evaluate((heading) => heading.scrollIntoView({ behavior: "instant" }));
  const roles = page.getByRole("listitem");
  const first = roles.first();
  const next = roles.nth(1);
  await expect(first.locator("p")).toBeHidden();
  await page.screenshot({ path: info.outputPath("closed.jpg"), quality: 90 });
  const firstBox = (await first.boundingBox())!;
  await page.mouse.move(firstBox.x + 120, firstBox.y + firstBox.height / 2);
  await expect(first.locator("p")).toBeVisible();
  await expect(first.locator("p")).toBeInViewport({ ratio: 1 });
  await first.evaluate(async (entry) => {
    await Promise.all(entry.getAnimations({ subtree: true }).map((animation) => animation.finished));
  });
  await page.screenshot({ path: info.outputPath("first.jpg"), quality: 90 });
  const nextBox = (await next.boundingBox())!;
  await page.mouse.move(nextBox.x + 120, nextBox.y + nextBox.height / 2);
  await expect(next.locator("p")).toBeVisible();
  await expect(first.locator("p")).toBeHidden();
  await expect(next.locator("p")).toBeInViewport({ ratio: 1 });
  await page.mouse.move(20, 50);
  await expect(next.locator("p")).toBeHidden();
});

test("read a role by keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#career");
  const role = page.getByRole("listitem").first();
  await role.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(role.locator("p")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(role.locator("p")).toBeHidden();
});

test.describe("touch experience", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  test("tap a role to open and close it", async ({ page }) => {
    await page.goto("/#career");
    const role = page.getByRole("listitem").nth(1);
    await role.getByRole("heading").tap();
    await expect(role.locator("p")).toBeVisible();
    await role.getByRole("heading").tap();
    await expect(role.locator("p")).toBeHidden();
  });
});
