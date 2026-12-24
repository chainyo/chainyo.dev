## ADDED Requirements

### Requirement: Blog migration
The site SHALL publish Markdown posts with Astro and retain existing blog URLs.

#### Scenario: Read a post
- **WHEN** a reader opens a post from `/blog`
- **THEN** the reader can navigate the article by heading and copy code
- **AND** the reader can return to the index or the atlas.

### Requirement: Static delivery
The site SHALL serve the homepage, blog, feed and site map from one static build.

#### Scenario: Release the site
- **WHEN** the checks pass on the main branch
- **THEN** the workflow deploys the build to Cloudflare
- **AND** an unknown URL returns the custom 404 page.
