# Developer OS

Портфолио на Nuxt 4, Vue и TypeScript. Для разработки нужны Bun и Node.js 24 LTS (24.11 или новее в ветке 24).

## Запуск

```sh
bun install --frozen-lockfile
bun run dev
```

Открой адрес, который напечатает Nuxt. Для перехода сразу к симулятору добавь к адресу #lab, для резюме — #classic. Поиск приложений открывается через Ctrl+K.

## Где менять код

- `app/data/profile.ts` — текст профиля, ссылки, навыки, опыт и проекты.
- `app/data/apps.ts` — названия и иконки приложений. Компоненты окон перечислены в `app/app.vue`.
- `app/composables/useDesktop.ts` — открытые окна, порядок окон, настройки и общий экземпляр симулятора.
- `app/components/AppWindow.vue` — перемещение и сохранение размеров. Геометрия и оформление хранятся в localStorage.
- `app/components/DevLab.vue` и `TerminalView.vue` обращаются к одной модели в `app/utils/simulator.ts`.
- `app/assets/desktop.css` — оформление и адаптивные стили.

В терминале выполни дважды `curl /api/projects`, затем `service redis stop` и повтори запрос. Кеш изменит ответ с MISS на HIT, затем на BYPASS. Терминал моделирует команды локально. Фоновая нагрузка рассчитывается отдельно от ручных запросов.

## Проверки и публикация

```sh
bun test
bun run typecheck
bun run format
bun run generate
```

Статический сайт находится в `.output/public`. Публикуй содержимое этой папки через GitHub Pages. Для адреса вида `username.github.io/portfolio-demo/` перед генерацией задай в PowerShell `$env:NUXT_APP_BASE_URL = '/portfolio-demo/'`. Для сайта в корне домена оставь базовый путь по умолчанию.
