import { expect, test } from "@playwright/test";

const site = "https://chainyo.dev";
const article = "/blog/the-2026-focus-for-developers-crafting-skills";
const author = {
  "@type": "Person",
  "@id": site + "/#person",
  name: "Thomas Chaigneau",
  url: site + "/",
};

test.use({ javaScriptEnabled: false });

for (const [path, type] of [["/", "ProfilePage"], ["/blog", "Blog"], [article, "BlogPosting"]]) {
  test(`${type} identifies the author and provides a shareable image without JavaScript`, async ({ page }) => {
    await page.goto(path + "?utm_source=test");
    const title = await page.title();
    const meta = (key: string) => page.locator(`meta[name="${key}"], meta[property="${key}"]`).getAttribute("content");
    const description = await meta("description");
    expect(title).toContain(author.name);
    expect(description).toBeTruthy();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", site + path);
    expect(await meta("robots")).not.toContain("noindex");
    expect(await meta("og:url")).toBe(site + path);
    expect(await meta("og:type")).toBe(path === article ? "article" : "website");
    expect(await meta("twitter:card")).toBe("summary_large_image");
    expect(await meta("twitter:creator")).toBe("@chainyo_ai");
    const card = site + "/social" + (path === "/" ? "/home" : path) + ".jpg";
    const alt = await meta("og:image:alt");
    expect(alt).toContain(author.name);
    for (const prefix of ["og", "twitter"]) {
      expect(await meta(prefix + ":title")).toBe(title);
      expect(await meta(prefix + ":description")).toBe(description);
      expect(await meta(prefix + ":image")).toBe(card);
      expect(await meta(prefix + ":image:alt")).toBe(alt);
    }

    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
    expect(data).toMatchObject({
      "@context": "https://schema.org", "@type": type, url: site + path, description,
    });
    if (path === "/") {
      expect(data.mainEntity).toMatchObject({
        ...author,
        alternateName: "chainyo",
        jobTitle: "Founding Engineer",
        worksFor: { name: "Material Difference" },
        sameAs: expect.arrayContaining([
          "https://github.com/chainyo", "https://www.linkedin.com/in/chainyo/", "https://x.com/chainyo_ai",
        ]),
      });
    } else {
      expect(data.author).toMatchObject(author);
    }
    if (path === article) {
      expect(data.headline).toBe(await page.locator("article h1").innerText());
      expect(data.datePublished).toBe(await meta("article:published_time"));
      expect(data.datePublished.slice(0, 10)).toBe(await page.locator("article time").getAttribute("datetime"));
      expect(data.isPartOf["@id"]).toBe(site + "/blog#blog");
      expect(data.image).toMatch(/^https:\/\/chainyo\.dev\/_astro\//);
    }
    const response = await page.goto(new URL(card).pathname);
    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-type"]).toContain("image/jpeg");
    await expect(page.locator("img")).toHaveJSProperty("naturalWidth", 1200);
    await expect(page.locator("img")).toHaveJSProperty("naturalHeight", 630);
  });
}

test("missing pages stay out of search and social previews", async ({ page }) => {
  const response = await page.goto("/blog/missing-article");
  expect(response?.status()).toBe(404);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.locator('link[rel="canonical"], script[type="application/ld+json"], meta[property="og:url"]')).toHaveCount(0);
});
