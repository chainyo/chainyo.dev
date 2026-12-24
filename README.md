# chainyo.dev

Astro builds the portfolio and blog at [chainyo.dev](https://chainyo.dev).

## Local development

Use the Node.js version in `.node-version` and Bun 1.3.14.

1. Run `bun install --frozen-lockfile` to install the dependencies.
2. Run `bun run dev` to start the development server.

## New articles

1. Add a Markdown file to `src/content/blog/`. Use lowercase letters, digits and hyphens for the file name.
2. Set `title`, `date` (YYYY-MM-DD) and `summary` in the YAML front matter.
3. For an illustration, set `cover` to the relative path of the image.
4. Start the article with the first paragraph. Use level two headings for the sections.

Astro uses the file name for the article URL. Keep the file name after publication.
The article appears on the homepage, in the blog and in the RSS feed.
For links to other publications, update `src/blog/elsewhere.ts`.

## Checks and deployment

1. Run `bun run check` to check the types.
2. Run `bun run playwright install chromium` to install the test browser.
3. Run `bun run test` to build the site and test it with the local Cloudflare runtime.

GitHub Actions checks each pull request to `main`.
After a merge, the workflow checks the site again.
If the checks pass, the workflow sends the files in `dist/` to Cloudflare Workers.
The deployment uses `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the `prod` job.
