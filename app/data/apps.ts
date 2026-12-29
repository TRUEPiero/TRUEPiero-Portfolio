export const apps = {
  home: {
    title: 'Профиль',
    path: 'M4 21v-2a8 6 0 0 1 16 0v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  },
  projects: {
    title: 'Проекты',
    path: 'M2 6q0-2 2-2h6l3 3h7q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z M2 10h20',
  },
  lab: {
    title: 'DevLab',
    path: 'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
  },
  terminal: { title: 'Терминал', path: 'M2 4h20v16H2z M6 8l4 4-4 4m7 0h5' },
  monitor: { title: 'Монитор', path: 'M2 13h5l3-9 4 16 3-9 2 2h3' },
  resume: { title: 'Резюме', path: 'M5 2h10l4 4v16H5z M9 10h6m-6 4h6m-6 4h4' },
  files: { title: 'Файлы', path: 'M2 5h8l3 3h9v12H2zM3 11h18' },
  settings: {
    title: 'Настройки',
    path: 'M3 6h6m4 0h8M3 17h11m4 0h3M9 3h4v6H9zM14 14h4v6h-4z',
  },
} as const
export type AppId = keyof typeof apps
