# Project guide

Read `AGENTS.md` before you change the site.
See `README.md` for the development commands and the publication procedure.

- `src/pages/` contains the Astro routes.
- `src/Head.astro` sets the page metadata.
- `src/atlas/` contains the homepage sections and the Three.js scene.
- `src/blog/` contains the blog layout and the links to other publications.
- `src/content.config.ts` defines the metadata for the Markdown articles in `src/content/blog/`.
- `src/assets/` contains the source images and audio. Astro processes these files during the build.
- `public/` contains the files that Astro copies to the site without changes.
- `tests/` contains the Playwright tests.
- `wrangler.jsonc` specifies the static files and the Cloudflare routing rules.
- `.github/workflows/deploy.yaml` defines the checks and the production deployment.
