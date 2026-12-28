export const apps = {
  home: {
    title: 'Профиль',
    color: '#8262eb',
    path: 'M4 21v-2a8 6 0 0 1 16 0v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  },
  projects: {
    title: 'Проекты',
    color: '#348fe3',
    path: 'M2 6q0-2 2-2h6l3 3h7q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z M2 10h20',
  },
  lab: {
    title: 'DevLab',
    color: '#8c59ce',
    path: 'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
  },
  terminal: { title: 'Терминал', color: '#182239', path: 'M4 6l6 6-6 6m9 0h7' },
  monitor: { title: 'Монитор', color: '#129e92', path: 'M2 13h5l3-9 4 16 3-9 2 2h3' },
  resume: { title: 'Резюме', color: '#e08a39', path: 'M5 2h10l4 4v16H5z M9 10h6m-6 4h6m-6 4h4' },
  files: { title: 'Файлы', color: '#288aab', path: 'M2 5h8l3 3h9v12H2zM3 11h18' },
  settings: {
    title: 'Настройки',
    color: '#64738e',
    path: 'M3 6h6m4 0h8M3 17h11m4 0h3M9 3h4v6H9zM14 14h4v6h-4z',
  },
} as const
export type AppId = keyof typeof apps
