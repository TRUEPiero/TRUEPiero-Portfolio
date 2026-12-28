export const profile = {
  name: 'TRUEPiero',
  role: 'Fullstack Developer',
  github: 'https://github.com/TRUEPiero',
  bio: 'Разрабатываю веб-приложения и расширения для браузера. Люблю интерфейсы, в которых можно разобраться на практике.',
  skills: ['JavaScript', 'TypeScript', 'PHP', 'Bun', 'Prisma', 'CSS', 'Bitrix'],
  projects: [
    {
      name: 'Holder',
      stack: 'Nuxt · Bun · Elysia · PostgreSQL',
      description:
        'Совместный учёт средств через веб-приложение и Telegram-бота. Интерфейс на Nuxt работает с API на Elysia.',
      repositories: [
        { label: 'Фронтенд', url: 'https://github.com/TRUEPiero/holder-frontend' },
        { label: 'Бэкенд', url: 'https://github.com/TRUEPiero/holder-backend' },
      ],
    },
    {
      name: 'Restaurant Booking',
      stack: 'PHP · 1С-Битрикс',
      description:
        'Модуль бронирования столиков. Для каждого ресторана можно отдельно настроить интеграции с amoCRM и Битрикс24.',
      url: 'https://github.com/TRUEPiero/restaurant.booking',
    },
    {
      name: 'Mockly',
      stack: 'TypeScript · Vue · WXT',
      description:
        'Расширение для проверки интерфейса с разными ответами API. Перехватывает Fetch и XHR, ведёт журнал запросов и генерирует тестовые данные.',
      url: 'https://github.com/TRUEPiero/Mockly',
    },
    {
      name: 'JSON Everywhere',
      stack: 'Vue · CodeMirror · WXT',
      description:
        'Редактор JSON в боковой панели браузера. Показывает дерево и код рядом, исправляет ошибки и сравнивает документы.',
      url: 'https://github.com/TRUEPiero/JSON-Everywhere',
    },
    {
      name: 'CSS Playground',
      stack: 'Vue · PostCSS · WXT',
      description:
        'Визуальный редактор стилей сайтов. Можно выбрать элемент на странице, изменить CSS и сохранить оформление для следующих посещений.',
      url: 'https://github.com/TRUEPiero/CSS-Playground',
    },
    {
      name: 'Праздничные эффекты',
      stack: 'JavaScript · Chrome MV3',
      description:
        'Семь тем для сайтов. Скорость, количество частиц и оформление углов можно настроить отдельно.',
      url: 'https://github.com/TRUEPiero/Holydays-Effect',
    },
    {
      name: 'DevLab',
      stack: 'TypeScript · Vue · SVG',
      description:
        'Симулятор веб-сервиса. Проследи путь запроса, отключи базу данных в пути и посмотри, когда кеш спасёт запрос от ошибки.',
      app: 'lab',
    },
    {
      name: 'Developer OS',
      stack: 'Nuxt · TypeScript · Canvas',
      description:
        'Это портфолио. Оконный интерфейс, процедурный пейзаж и терминал работают прямо в браузере.',
      app: 'terminal',
    },
  ],
  experience: [] as string[],
  email: '',
} as const
