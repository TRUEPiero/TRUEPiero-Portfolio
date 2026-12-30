export const skillGroups = {
  'Основной стек': [
    'JavaScript',
    'TypeScript',
    'Vue',
    'Nuxt',
    'CSS',
    'PHP',
    'Bitrix',
    'Bun',
    'Elysia',
    'Prisma',
    'PostgreSQL',
  ],
  'Дополнительный стек': ['Dart', 'Flutter', 'Python', 'Django'],
  Инфраструктура: ['Linux', 'Docker', 'Nginx', 'Traefik', 'CI/CD', 'Prometheus', 'Grafana'],
} as const

export const profile = {
  name: 'Владислав',
  role: 'Программист',
  github: 'https://github.com/TRUEPiero',
  telegram: { handle: '@truepiero', url: 'https://t.me/truepiero' },
  bio: 'Fullstack-разработчик. Создаю веб-приложения, сервисы и инструменты для разработчиков. Люблю разбираться в том, как устроены системы, проектировать их архитектуру и доводить идеи до работающих продуктов. Особое внимание уделяю читаемости кода, надёжности и удобству использования.',
  skills: Object.values(skillGroups).flat(),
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
        'Модуль онлайн-бронирования для 1С-Битрикс. Гость выбирает время и бронирует свободный столик прямо на интерактивной карте зала.',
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
        'Расширение для просмотра, редактирования и конвертации JSON в другие форматы. По примеру данных генерирует типы TypeScript и схемы Zod для валидации форм.',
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
      name: 'Developer OS',
      stack: 'Nuxt · TypeScript · Canvas',
      description:
        'Это портфолио. Оконный интерфейс, анимированный фон и терминал работают прямо в браузере.',
      app: 'terminal',
    },
  ],
  email: 'vladislav.akbashev@yandex.ru',
} as const
