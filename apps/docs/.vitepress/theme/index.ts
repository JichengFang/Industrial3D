import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import './style.css'

const labUrl = import.meta.env.DEV ? 'http://127.0.0.1:5173/' : '/'

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'nav-bar-content-after': () =>
        h('a', { class: 'model-lab-link', href: labUrl, target: '_self' }, 'Model Lab'),
      'nav-screen-content-after': () =>
        h('a', { class: 'model-lab-link', href: labUrl, target: '_self' }, 'Model Lab'),
    }),
}
