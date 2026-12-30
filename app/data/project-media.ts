import type { ProjectName } from './showcase'

export interface Screenshot {
  src: string
  caption: string
}

interface ProjectMedia {
  accent: string
  shots: [Screenshot, Screenshot]
}

export const projectMedia: Record<ProjectName, ProjectMedia> = {
  Holder: {
    accent: '#33d9a1',
    shots: [
      { src: '/projects/holder-1.jpg', caption: 'Бюджет проекта' },
      { src: '/projects/holder-2.jpg', caption: 'Список проектов' },
    ],
  },
  'Restaurant Booking': {
    accent: '#f5ae56',
    shots: [
      { src: '/projects/restaurant-1.jpg', caption: 'План зала' },
      { src: '/projects/restaurant-2.jpg', caption: 'Выбор столика' },
    ],
  },
  Mockly: {
    accent: '#ad92ff',
    shots: [
      { src: '/projects/mockly-1.jpg', caption: 'Журнал запросов' },
      { src: '/projects/mockly-2.jpg', caption: 'Редактор правила' },
    ],
  },
  'JSON Everywhere': {
    accent: '#59b8ff',
    shots: [
      { src: '/projects/json-1.jpg', caption: 'Редактор JSON' },
      { src: '/projects/json-2.jpg', caption: 'Сравнение документов' },
    ],
  },
  'CSS Playground': {
    accent: '#fc8eb6',
    shots: [
      { src: '/projects/css-1.jpg', caption: 'Редактор стилей' },
      { src: '/projects/css-2.jpg', caption: 'Управление темами' },
    ],
  },
  'Праздничные эффекты': {
    accent: '#77dce8',
    shots: [
      { src: '/projects/holidays-1.jpg', caption: 'Новогоднее оформление' },
      { src: '/projects/holidays-2.jpg', caption: 'Настройки эффектов' },
    ],
  },
  'Developer OS': {
    accent: '#b7ea66',
    shots: [
      { src: '/desktop.jpg', caption: 'Рабочий стол' },
      { src: '/projects/os-2.jpg', caption: 'Терминал' },
    ],
  },
}
