import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SITE = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/site.json'), 'utf-8'))

const title = 'psyAoi · 312心理学统考知识库'
const description = '个人备考 312 心理学专业基础综合的学习知识库：考试大纲、背诵重点、真题题库、考点归纳、答题模板、人物理论、闪卡与错题本，纯静态可部署到 GitHub Pages。'

export default defineConfig({
  lang: 'zh-CN',
  title,
  description,
  base: '/Aoipsy/',
  cleanUrls: true,
  lastUpdated: true,
  srcDir: 'docs',
  outDir: 'docs/.vitepress/dist',
  cacheDir: 'docs/.vitepress/cache',
  head: [
    ['meta', { name: 'theme-color', content: '#1F4E6F' }],
    ['meta', { name: 'keywords', content: '312心理学,心理学考研,统考,背诵重点,真题,考点归纳,答题模板' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:site_name', content: 'psyAoi' }],
    ['meta', { name: 'twitter:card', content: 'summary' }],
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/Aoipsy/logo.svg' }],
  ],
  vite: {
    build: { chunkSizeWarningLimit: 1600 },
  },
  markdown: {
    theme: { light: 'github-light', dark: 'github-dark' },
    lineNumbers: false,
  },
  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: '首页', link: '/' },
      { text: '知识库', link: '/knowledge/' },
      { text: '真题练习', link: '/exam/' },
      { text: '大纲进度', link: '/outline/' },
      { text: '命题分析', link: '/analysis/' },
      { text: '背诵清单', link: '/recitation/' },
      { text: '考点归纳', link: '/points/' },
      { text: '答题模板', link: '/templates/' },
      { text: '人物理论', link: '/figures/' },
      {
        text: '学习工具',
        items: [
          { text: '学习仪表盘', link: '/dashboard/' },
          { text: '闪卡复习', link: '/cards/' },
          { text: '错题本', link: '/mistakes/' },
        ],
      },
      { text: '关于', link: '/about' },
    ],
    sidebar: {
      '/': [
        {
          text: '开始',
          items: [
            { text: '首页仪表盘', link: '/' },
            { text: '学习仪表盘', link: '/dashboard/' },
            { text: '关于本网站', link: '/about' },
          ],
        },
        {
          text: '知识体系',
          items: [
            { text: '知识库浏览', link: '/knowledge/' },
            { text: '考试大纲进度', link: '/outline/' },
            { text: '背诵清单', link: '/recitation/' },
            { text: '考点归纳', link: '/points/' },
            { text: '答题模板库', link: '/templates/' },
            { text: '人物理论库', link: '/figures/' },
          ],
        },
        {
          text: '练习与命题',
          items: [
            { text: '真题练习', link: '/exam/' },
            { text: '命题逻辑分析', link: '/analysis/' },
            { text: '错题本', link: '/mistakes/' },
            { text: '闪卡复习', link: '/cards/' },
          ],
        },
      ],
    },
    outline: { label: '本页目录', level: [2, 3] },
    docFooter: { prev: '上一篇', next: '下一篇' },
    darkModeSwitchLabel: '深色模式',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    returnToTopLabel: '返回顶部',
    lastUpdated: { text: '更新于', formatOptions: { dateStyle: 'medium', timeStyle: 'short' } },
    footer: {
      message: '312 心理学统考 · 个人备考知识库',
      copyright: '© 2026 psyAoi · 以知识为灯塔',
    },
  },
  /** VitePress 内置 sitemap 生成（补全 base 子路径、剔除 404） */
  sitemap: {
    hostname: SITE.url.replace(/\/$/, ''),
    transformItems: (items) =>
      items
        .filter((i) => i.url !== '404' && !i.url.startsWith('/Aoipsy/404'))
        .map((i) => ({ ...i, url: '/Aoipsy/' + i.url.replace(/^\/+/, '') })),
  },
})
