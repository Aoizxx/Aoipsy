import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { h } from 'vue'
import GlobalSearch from './components/GlobalSearch.vue'
import ReadingProgress from './components/ReadingProgress.vue'
import './styles/theme.css'

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'layout-top': () => h(ReadingProgress),
      'nav-bar-content-after': () => h(GlobalSearch),
    }),
  enhanceApp() {
    // 全局组件/指令按需注册
  },
} satisfies Theme
