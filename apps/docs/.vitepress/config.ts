import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Industrial3D',
  description: 'Procedural industrial models for Three.js',
  base: '/docs/',
  vite: { server: { host: '127.0.0.1' } },
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/' },
      { text: 'Models', link: '/models/factory' },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Quick start', link: '/guide/' },
          { text: 'Coordinates and lifecycle', link: '/guide/conventions' },
          { text: 'Custom models', link: '/guide/custom-models' },
        ],
      },
      {
        text: 'Model reference',
        items: [
          { text: 'Industrial factory', link: '/models/factory' },
          { text: 'Solar module', link: '/models/solar-panel' },
          { text: 'Solar array', link: '/models/solar-array' },
          { text: 'Industrial park', link: '/models/park' },
        ],
      },
    ],
    search: { provider: 'local' },
  },
})
