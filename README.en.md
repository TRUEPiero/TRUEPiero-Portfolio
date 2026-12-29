<div align="center">

<img src="public/piero.svg" width="80" height="80" alt="PieroOS" />

# PieroOS (Developer OS)

![Nuxt](https://img.shields.io/badge/Nuxt-4-00DC82)
![Vue](https://img.shields.io/badge/Vue-3-42B883)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6)
![Bun](https://img.shields.io/badge/Bun-1.2.18-14151A)
![Playwright](https://img.shields.io/badge/Playwright-Chromium-2EAD33)

</div>

[Русский](README.md) · [English](README.en.md)

PieroOS is TRUEPiero’s interactive portfolio. Explore the developer’s projects and experience on a virtual desktop or follow an HTTP request through the DevLab simulator.

## Features

- Press `Ctrl+K` and select “Проекты” (Projects) in the app search.
- Append `#classic` to the URL to open the résumé or `#lab` to open DevLab.
- Run `curl /api/about` in the built-in terminal and follow the request in DevLab. The simulation runs in the browser without connecting to live services.

## Quick start

Install Node.js 24.24 and Bun 1.2.18. You’ll need Git to clone the repository.

```sh
git clone https://github.com/TRUEPiero/truepiero.github.io.git
cd truepiero.github.io
bun install --frozen-lockfile
bun run dev
```

Open the URL printed by Nuxt. On your first visit, you should see the desktop with the profile window open.

## Checks

From the project root, run the linter, check formatting and types, and run the fast tests.

```sh
bun run lint
bun run format:check
bun run typecheck
bun test
```

Use the first command to install Chromium before your first browser test run and after updating Playwright. The tests require `127.0.0.1:4173` to be available.

```sh
bun run playwright install chromium --no-shell
bun run test:e2e
```

## GitHub Pages

The site is served at [https://truepiero.github.io/](https://truepiero.github.io/) with the base path `/`. Run `bun run generate:pages` to build the static site in `.output/public`. The command `bun run test:e2e` builds the same site and tests it in Chromium. Neither command publishes the site.

The [GitHub Pages workflow](.github/workflows/pages.yml) checks pull requests targeting `main` and pushes to `main`. Only a manual run from `main` deploys the tested build.

1. In the repository, open **Settings → Pages** and select **GitHub Actions** under **Source**.
2. To deploy, open **Actions → GitHub Pages → Run workflow**, select the `main` branch and click **Run workflow**.
