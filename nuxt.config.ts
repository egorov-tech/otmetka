export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  ssr: false,
  css: ['~/assets/main.css'],
  app: {
    baseURL: process.env.BASE_URL || '/',
    head: {
      title: 'Отметка: ход стройки для генподрядчика, демо',
      htmlAttrs: { lang: 'ru' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Демо для генподрядчика: стыки трубопровода, контроль, испытания, путь конструкций до монтажа и открытый фронт работ. Данные вымышлены.' },
        { name: 'theme-color', content: '#F7F7F4' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: (process.env.BASE_URL || '/') + 'icon.svg' }],
    },
  },
  nitro: { prerender: { crawlLinks: false, routes: ['/', '/lines', '/line', '/structures', '/log'] } },
  typescript: { strict: true, tsConfig: { compilerOptions: { allowImportingTsExtensions: true, noEmit: true } } },
})
