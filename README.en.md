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

PieroOS is the interactive portfolio of programmer Vladislav (TRUEPiero). Explore his seven projects on a virtual desktop.

## Features

- Open Profile to see the tech stack, visit GitHub, send a message on Telegram or send an email. In both views, use the buttons beside the contacts to copy the email address or Telegram handle. Wait for confirmation. If the browser blocks copying, a message appears and the links remain available.
- In the Profile window, click the retro computer or focus it with Tab and press Enter to open the terminal. In classic view, the computer is just an illustration.
- Drag shortcuts to reposition them. Use the desktop menu to reset shortcuts or open settings. To open the menu, right-click the background or press Shift+F10 with the desktop focused.
- Windows open from the selected shortcut or dock icon, minimize to the dock icon and return from there. On phones, windows don’t travel across the screen.
- In desktop mode, the wallpaper grid slowly changes shape on its own. Click an empty spot on the wallpaper to send a pulse through the grid. Enabling reduced motion in your system settings keeps the background still and turns off screen effects and transitions. All controls remain available.
- As you move the mouse over a project card, the part of its border closest to the pointer lights up.
- The dock gives you access to five apps — Profile, Projects, Terminal, Files and Settings.
- At widths up to 760 px and on touchscreen phones in landscape up to 960 × 500 px, the active window fills the workspace. To see all open windows, including minimized ones, tap the window list button or swipe up from the handle.
- To preview an open or minimized window, hover over its dock icon or press Tab to focus it. Click the preview card or the icon, or press Enter to return to the window. Escape hides the preview. With touch input or in mobile mode, the icon responds on the first tap or click without a preview.
- In desktop mode, drag a title bar to either side to fill half the desktop or to the top to maximize. Release when the preview appears. To snap the active window without dragging, choose “Закрепить слева” (Snap left) or “Закрепить справа” (Snap right) from the desktop menu.
- Cards for other open windows, including minimized ones, appear directly over the wallpaper on the free half of the desktop. Select a card or dismiss the picker by pressing Escape or clicking anywhere outside the cards.
- Drag the inner edge of a snapped window to adjust its width. If two windows are paired, both resize together. Use Tab to focus the divider and the arrow keys to move it.
- Press `Ctrl+K` and select “Проекты” (Projects) in the app search.
- In both desktop and classic views, each project card shows a screenshot and icons for the main technologies. Select a category or search by technology. The selected category is highlighted and the counter shows how many projects match. Search also covers the tools listed under “Также в проекте” (Also used in this project). Open Details to explore the features, architecture and solution to an engineering challenge. In the gallery, enlarge a screenshot and browse the images. Press Escape to close the viewer. Returning to the cards restores your filters, scroll position and focus.
- Append `#classic` to the URL to open the single-page portfolio. Select “Проекты” (Projects) to jump to the catalog.
- Run `curl /api/about` in the built-in terminal. The command immediately displays information about the developer from the portfolio’s local data.

## Interactive examples

Select “Попробовать” (Try it) in the project details. The examples run locally with fictional data. They don’t send or save your input or change data in the actual projects.

- **Restaurant Booking** — choose a time and an available table on the floor plan. No reservation is made.
- **JSON Everywhere** — edit the JSON to generate a TypeScript type or a Zod schema. Input is limited to 2,000 characters and 6 levels of nesting.
- **Mockly** — switch between a successful response, an empty result and a 503 error to see how the file list changes.
- **Holder** — enter an income or expense amount and select “Применить” (Apply) to recalculate the sample cash balance.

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

## GitHub statistics

Each card shows the latest commit date. Project details include the collection date, stars, forks, commit count on the default branch, license and language shares by bytes of code. Holder lists the frontend and backend separately. Its card shows the latest available commit date across both repositories. Hover over a language name, tap it or focus it with Tab to highlight both the label and its segment in the chart.

Local builds use the snapshot in `app/data/github-stats.json` and work offline. The browser never calls the GitHub API. To refresh the snapshot before building, run `bun run github:refresh` from the project root with network access. Pass the optional `GITHUB_TOKEN` only to this command.

If the API fails or hits a rate limit, each repository that could not be refreshed keeps its previous data and collection date. Projects without saved data remain available without statistics.

GitHub Actions restores and saves the cached snapshot only on runs from `main`. For pull requests or when the cache is unavailable, the refresh starts from the JSON file in Git, which may contain older data.

## GitHub Pages

The site is served at [https://truepiero.github.io/](https://truepiero.github.io/) with the base path `/`. Run `bun run generate:pages` to build the static site in `.output/public`. The command `bun run test:e2e` builds the same site and tests it in Chromium. Neither command publishes the site.

The [GitHub Pages workflow](.github/workflows/pages.yml) refreshes the snapshot in a separate step before building. Pull requests targeting `main` and pushes to `main` run checks without deploying. The daily run is scheduled for 03:37 UTC. It deploys a tested build only from `main` and only when the repository variable `PAGES_AUTO_REFRESH` is set to `true`. Deployment is manual by default.

1. In the repository, open **Settings → Pages** and select **GitHub Actions** under **Source**.
2. To deploy, open **Actions → GitHub Pages → Run workflow**, select the `main` branch and click **Run workflow**.
