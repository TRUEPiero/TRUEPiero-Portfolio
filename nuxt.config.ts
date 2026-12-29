export default defineNuxtConfig({
  compatibilityDate: '2025-11-01',
  devtools: { enabled: false },
  css: ['~/assets/desktop.css'],
  app: {
    head: {
      title: 'TRUEPiero — Developer OS',
      htmlAttrs: { lang: 'ru' },
      link: [{ rel: 'icon', href: `${process.env.NUXT_APP_BASE_URL || '/'}piero.svg` }],
    },
  },
})
