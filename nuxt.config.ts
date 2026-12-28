export default defineNuxtConfig({
  compatibilityDate: '2025-11-01',
  devtools: { enabled: false },
  css: ['~/assets/desktop.css'],
  app: {
    head: {
      title: 'TRUEPiero — Developer OS',
      htmlAttrs: { lang: 'ru' },
      link: [
        {
          rel: 'icon',
          href:
            'data:image/svg+xml,' +
            encodeURIComponent(
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#141926"/><path d="M7 9l8 7-8 7M17 23h9" fill="none" stroke="#78ebce" stroke-width="3"/></svg>',
            ),
        },
      ],
    },
  },
})
