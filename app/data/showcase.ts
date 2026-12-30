import type { profile } from './profile'

export type ProjectName = (typeof profile.projects)[number]['name']

// Данные витрины не попадают в локальные ответы curl и файлы терминала.
interface ProjectStory {
  category: string
  extraStack: string[]
  steps: string[]
  features: string[]
  challenge?: string
  decision: string
  symbol: string
}

export const showcase: Record<ProjectName, ProjectStory> = {
  Holder: {
    category: 'Fullstack',
    symbol: '₽',
    extraStack: [
      'TypeScript',
      'Vue',
      'Nuxt UI',
      'Pinia',
      'SCSS',
      'i18n',
      'Eden',
      'Zod',
      'Prisma',
      'Redis',
      'grammY',
      'Telegram Bot API',
      'Docker',
    ],
    steps: ['Nuxt', 'API на Elysia', 'PostgreSQL'],
    features: [
      'Переводы между кассами',
      'Лимиты расходов по категориям',
      'Запись операций через Telegram',
    ],
    challenge:
      'Как вести совместный учёт финансов, если деньги распределены между несколькими счетами?',
    decision:
      'Holder объединяет счета в рамках одного проекта, позволяет отслеживать доходы и расходы, планировать бюджет и переводить средства между счетами без искажения финансовой статистики.',
  },
  'Restaurant Booking': {
    category: 'PHP',
    symbol: '24',
    extraStack: [
      'JavaScript',
      'Vue',
      'Konva',
      'Canvas',
      'MySQL',
      'HTML',
      'CSS',
      'amoCRM',
      'Битрикс24',
    ],
    steps: ['Выбор времени', 'Интерактивная карта зала', 'Бронирование столика'],
    features: [
      'Проверка доступности столиков на выбранное время',
      'Выбор столика на карте зала',
      'Редактор плана зала',
    ],
    challenge: 'Как выбрать конкретный столик у окна или рядом со сценой при бронировании онлайн?',
    decision:
      'Модуль показывает, какие столики свободны на выбранное время. Гость выбирает и бронирует подходящий столик прямо на интерактивном плане зала.',
  },
  Mockly: {
    category: 'Расширения',
    symbol: '↔',
    extraStack: [
      'CodeMirror',
      'Faker.js',
      'GraphQL',
      'JSON Schema',
      'YAML',
      'IndexedDB',
      'Manifest V3',
    ],
    steps: ['Fetch или XHR', 'Правило подмены', 'Тестовый ответ'],
    features: [
      'Создание правил из журнала запросов',
      'Подмена отдельных полей ответа',
      'Имитация таймаутов',
    ],
    challenge: 'Как проверить ошибку при отправке формы, не создавая запись на сервере?',
    decision:
      'Mockly перехватывает Fetch и асинхронные XHR. Если запрос совпадает с правилом локального ответа, расширение возвращает заданный HTTP-статус и тело ответа без обращения к серверу.',
  },
  'JSON Everywhere': {
    category: 'Расширения',
    symbol: '{}',
    extraStack: [
      'TypeScript',
      'JSON Schema',
      'JSON5',
      'jsonrepair',
      'lossless-json',
      'Papa Parse',
      'YAML',
      'TOML',
      'Manifest V3',
    ],
    steps: ['Пример JSON', 'Редактор дерева и кода', 'Типы TypeScript и схемы Zod'],
    features: [
      'Просмотр и правка JSON в дереве или коде',
      'Преобразование JSON в YAML и другие форматы',
      'Генерация типов TypeScript и схем Zod',
    ],
    challenge: 'Как из примера JSON получить типы и схему валидации формы?',
    decision:
      'Редактор позволяет просматривать и менять JSON в дереве или коде, а также преобразовывать его в другие форматы. По структуре примера он генерирует типы TypeScript и схемы Zod для проверки полей формы.',
  },
  'CSS Playground': {
    category: 'Расширения',
    symbol: '#',
    extraStack: ['TypeScript', 'CSS', 'CodeMirror', 'Prettier', 'diff', 'Manifest V3'],
    steps: ['Элемент страницы', 'CSS-правило', 'Стиль сайта'],
    features: ['Настройка Flexbox и Grid', 'Наложение макета на страницу', 'Сравнение версий темы'],
    challenge:
      'Как сохранить изменения оформления сайта, если после перезагрузки страницы правки в DevTools исчезают?',
    decision:
      'Расширение сохраняет пользовательские CSS-правила локально и автоматически применяет их при следующем посещении сайта.',
  },
  'Праздничные эффекты': {
    category: 'Расширения',
    symbol: '✳',
    extraStack: ['HTML', 'CSS', 'Canvas', 'Shadow DOM', 'Chrome Storage API'],
    steps: ['Тема', 'Настройки частиц', 'Эффекты на странице'],
    features: [
      'Выбор из семи тем',
      'Настройка скорости и наклона частиц',
      'Накопление снега внизу страницы',
    ],
    challenge:
      'Как добавить праздничное оформление на любимые сайты без изменения их исходного кода?',
    decision:
      'Расширение накладывает на страницы декоративные элементы и анимированные эффекты с индивидуальными настройками.',
  },
  'Developer OS': {
    category: 'Интерфейсы',
    symbol: '>_',
    extraStack: ['Vue', 'Bun', 'CSS', 'Vue Router', 'Playwright', 'GitHub Actions', 'GitHub Pages'],
    steps: ['Рабочий стол', 'Менеджер окон', 'Приложения Vue'],
    features: [
      'Привязка двух окон к краям',
      'Предпросмотр окон в доке',
      'Запуск приложений из терминала',
    ],
    decision:
      'Менеджер окон проверяет идентификатор приложения в списке открытых окон. Если окно уже есть, менеджер восстанавливает его при необходимости и передаёт ему фокус.',
  },
}
