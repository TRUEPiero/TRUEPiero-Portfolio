const title = 'Владислав (TRUEPiero) — Программист · Developer OS'
const description =
  'Владислав (TRUEPiero) — программист. Изучите проекты, их архитектуру и стек технологий в интерактивном портфолио.'

// Сохранённые окна не входят в реестр компонентов и типы приложения.
const detachedWindows = ['LabWindow.vue', 'SystemMonitor.vue']

export default defineNuxtConfig({
  compatibilityDate: '2025-11-01',
  devtools: { enabled: false },
  components: [{ path: '~/components', ignore: detachedWindows }],
  typescript: {
    appTsConfig: {
      exclude: detachedWindows.map((file) => `../app/components/${file}`),
    },
  },
  css: ['~/assets/desktop.css'],
  app: {
    head: {
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
      title,
      htmlAttrs: { lang: 'ru' },
      meta: [
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:type', content: 'website' },
        { property: 'og:description', content: description },
        { property: 'og:url', content: 'https://truepiero.github.io/' },
        { property: 'og:image', content: 'https://truepiero.github.io/desktop.jpg' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
      link: [{ rel: 'icon', href: `${process.env.NUXT_APP_BASE_URL || '/'}piero.svg` }],
    },
  },
})
