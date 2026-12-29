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

PieroOS — интерактивное портфолио TRUEPiero. На виртуальном рабочем столе можно изучить проекты и опыт разработчика или проследить путь HTTP-запроса в симуляторе DevLab.

## Возможности

- Нажми `Ctrl+K` и выбери «Проекты» в поиске приложений.
- Добавь `#classic` к адресу, чтобы открыть резюме, или `#lab`, чтобы перейти в DevLab.
- Выполни `curl /api/about` во встроенном терминале и проследи за запросом в DevLab. Симуляция работает в браузере без подключения к реальным сервисам.

## Быстрый старт

Установи Node.js 24.24 и Bun 1.2.18. Для загрузки репозитория понадобится Git.

```sh
git clone https://github.com/TRUEPiero/TRUEPiero-Portfolio.git
cd TRUEPiero-Portfolio
bun install --frozen-lockfile
bun run dev
```

Открой адрес из вывода Nuxt. При первом запуске появится рабочий стол с окном профиля.

## Проверки

В корне проекта выполни команды для проверки кода, форматирования, типов и запуска быстрых тестов.

```sh
bun run lint
bun run format:check
bun run typecheck
bun test
```

Перед первым запуском браузерных тестов и после обновления Playwright установи Chromium первой командой. Для тестов нужен свободный порт `127.0.0.1:4173`.

```sh
bun run playwright install chromium --no-shell
bun run test:e2e
```

> [!IMPORTANT]
> `bun run test:e2e` заново генерирует сайт в `.output/public` для корневого пути `/`. Чтобы получить сборку для GitHub Pages после тестов, выполни `bun run generate:pages`.

## GitHub Pages

Для локальной проверки сборки по адресу будущего сайта выполни в PowerShell:

```powershell
bun run generate:pages
bun exec 'PLAYWRIGHT_BASE_PATH=/TRUEPiero-Portfolio/ bun run playwright test'
```

Команда `bun run generate:pages` создаёт статический сайт в `.output/public` с базовым путём `/TRUEPiero-Portfolio/`. Локальная сборка ничего не публикует.

[Процесс GitHub Pages](.github/workflows/pages.yml) проверяет pull request в `main` и изменения, поступившие в `main`. Chromium проверяет готовую сборку по пути репозитория. Публикация доступна только при ручном запуске (`workflow_dispatch`) из `main`.

> [!IMPORTANT]
> Когда файл процесса появится в `main`, выполняй следующие шаги только при готовности открыть публичный доступ к портфолио.

1. В настройках репозитория открой **Settings → Pages** и выбери **GitHub Actions** в поле **Source**.
2. Для публикации открой **Actions → GitHub Pages → Run workflow**, выбери ветку `main` и нажми **Run workflow**.
