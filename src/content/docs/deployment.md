---
title: Deployment & Production
description: Building static output, configuring site environment variables, and deploying to static hosting platforms.
group: Operations
order: 6
---

Tiny generates 100% static HTML, CSS, and images. It does not require a Node.js runtime, serverless functions, or a database in production.

## Building the Site

To create an optimized production build:

```sh
pnpm build
```

This compiles your content into the `./dist` directory:

```
dist/
├── index.html
├── posts/
│   ├── index.html
│   └── ...
├── browse/
├── docs/
├── rss.xml
├── sitemap-index.xml
└── ...
```

To test the compiled production site locally before deploying:

```sh
pnpm preview
```

## Environment Variables

Tiny requires one critical environment variable: `SITE_URL`.

| Variable | Description | Example |
| :--- | :--- | :--- |
| `SITE_URL` | Canonical URL of your site (without trailing slash) | `https://example.com` |

`SITE_URL` is used to generate:
- Canonical link tags `<link rel="canonical">`
- Absolute links in the RSS feed (`/rss.xml`)
- Sitemaps (`/sitemap-index.xml`)
- Open Graph and Twitter share card URLs

### Local Development vs Production

In local development, define `SITE_URL` in `.env`:

```sh
SITE_URL=http://localhost:4321
```

In production, set `SITE_URL` in your hosting platform's environment variables dashboard.

### Content From Another Directory

By default Tiny reads content from `src/content/`. Set the optional `CONTENT_DIR` variable to read it from elsewhere, such as an Obsidian vault on your machine or a content repository cloned during the build:

```sh
CONTENT_DIR=../my-vault pnpm dev
```

The directory needs the same folders as `src/content/` (`posts/`, `pages/`, `site/config.md`, and `docs/` if the docs feature is on). Relative paths resolve from the project root. Symlinked directories work too.

### Building a Content Repository Against a Tiny Release

To keep your content in its own repository and pick up Tiny only when you choose, connect the host (Cloudflare Pages, Netlify) to the **content** repository and let its build step fetch a tagged Tiny release:

```sh
git clone --depth 1 --branch v0.4.0 https://github.com/thelocalhoststudio/tiny .tiny \
  && cd .tiny && pnpm install --frozen-lockfile && CONTENT_DIR=.. pnpm build
```

Set the output directory to `.tiny/dist`. A push to the content repository publishes; Tiny changes reach your site only when you change the tag. Put your `site/config.md` and `site/custom.css` in the content repository too.

## Deployment Platforms

### Cloudflare Pages

1. Create a new Cloudflare Pages project connected to your Git repository.
2. Configure build settings:
   - **Framework preset**: None / Astro
   - **Build command**: `pnpm build`
   - **Build output directory**: `dist`
3. In **Environment Variables**, set:
   - `NODE_VERSION`: `22.12.0`
   - `SITE_URL`: `https://your-site.pages.dev`

### Vercel

1. Import your repository into Vercel.
2. Vercel automatically detects Astro.
3. In **Project Settings** &rarr; **Environment Variables**, add `SITE_URL`.

### Netlify

1. Link your repository in Netlify.
2. Build settings:
   - **Build command**: `pnpm build`
   - **Publish directory**: `dist`
3. In **Site Configuration** &rarr; **Environment variables**, set `SITE_URL` and `NODE_VERSION: 22.12.0`.

### GitHub Pages

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
        env:
          SITE_URL: https://example.com
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```
