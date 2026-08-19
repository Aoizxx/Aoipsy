# psyAoi · 312 心理学统考知识库

> 个人备考 312 心理学专业基础综合的**可成长学习知识库** —— 以「考官思维」组织大纲、背诵、真题、考点、模板、人物，纯静态部署到 GitHub Pages。

![VitePress](https://img.shields.io/badge/VitePress-1.6-2E5E8C) ![Vue3](https://img.shields.io/badge/Vue-3-5F7161) ![TypeScript](https://img.shields.io/badge/TypeScript-%E5%8F%AF%E9%80%89-3178C6) ![纯静态](https://img.shields.io/badge/纯静态-无后端-FA9C34)

## ✨ 功能一览

| 模块 | 说明 |
| --- | --- |
| 🏠 首页仪表盘 | 学习天数、今日任务、最近学习、薄弱考点、随机抽题 |
| 📖 知识库 | 7 科目 × 40 章节 × 152 知识点，筛选/搜索/详情（重要度·考频·关联真题·关联人物） |
| 📝 真题练习 | 2012-2025 年 401 题在线作答、答案解析、**自动记录错题** |
| 🗺️ 大纲进度 | 274 条大纲条目「已掌握/学习中/未开始」勾选，进度存 localStorage |
| 📊 命题分析 | ECharts：科目分值占比、2010-2025 题型趋势、高频考点排行 |
| 📚 背诵清单 | 按重要度/考频排序，打卡 + 背诵模式（点击回忆） |
| 🎯 考点归纳 | 考点 × 年份 × 考查形式 × 关联真题 |
| 🧩 答题模板 | 14 个模板：通用/科目/题型三类，含踩分点 |
| 🧠 人物理论 | 90 位心理学家「人物-观点-实验-贡献-局限」四件套 |
| 🃏 闪卡复习 | 简单/模糊/忘记，简化 SM-2 间隔调度 |
| 📕 错题本 | 错题重做、掌握度管理、薄弱分布 |
| 📅 学习仪表盘 | 日历热力图、连续天数、学习统计 |

其他：暗色模式、响应式、Ctrl+K 全局搜索、阅读进度条、返回顶部、上一篇/下一篇、SEO meta + sitemap.xml。

## 🚀 部署到 GitHub Pages（四步）

1. **新建仓库**：在 GitHub 新建公开仓库 `psyAoi`（仓库名必须是小写 `psyAoi`）
2. **推送代码**：
   ```bash
   git init
   git add .
   git commit -m "init psyAoi"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/psyAoi.git
   git push -u origin main
   ```
3. **开启 Pages**：仓库 `Settings → Pages → Source` 选择 **GitHub Actions**
4. **访问站点**：`https://<你的用户名>.github.io/Aoipsy/`

> ⚠️ 部署前请修改 `scripts/raw/site.json` 中的 `githubUser` 与 `url`，然后运行 `npm run data:build`。
> 推送后等待 Actions 构建（约 2-3 分钟），绿色对勾即部署成功。

## 🛠 本地开发

```bash
npm install          # 安装依赖
npm run docs:dev     # 本地开发 http://localhost:5173
npm run docs:build   # 生产构建（自动先重新生成数据 + 生成 sitemap）
npm run docs:preview # 预览构建产物
npm run data:verify  # 校验数据完整性
```

要求：Node.js ≥ 18。

## 📁 项目结构

```
psyAoi/
├── docs/                    # 站点页面（Markdown + frontmatter）
│   ├── index.md             # 首页仪表盘
│   ├── knowledge/ exam/ outline/ analysis/ recitation/
│   ├── points/ templates/ figures/ cards/ mistakes/ dashboard/
│   ├── about.md 404.md
│   └── public/logo.svg
├── .vitepress/
│   ├── config.mts           # 站点配置（base: '/Aoipsy/'、SEO、sitemap）
│   └── theme/
│       ├── index.ts         # 主题入口（扩展默认主题）
│       ├── composables/     # useData（数据索引）/ useStore（localStorage）
│       ├── components/      # 13 个功能组件 + 全局搜索/阅读进度
│       └── styles/theme.css # 设计系统（米白/鼠尾草绿/深海蓝）
├── data/                    # 结构化数据（由脚本生成，全部提交）
│   ├── knowledge_points.json exam_questions.json exam_analysis.json
│   ├── outline.json recitation.json subjects.json chapters.json
│   ├── figures.json answer_templates.json tags.json ocr_pending.json site.json
├── scripts/
│   ├── build-data.mjs       # 数据生成脚本（原始资料 → data/*.json）
│   ├── verify-data.mjs      # 数据完整性校验
│   └── raw/                 # 原始资料（xlsx 导出、大纲、真题文本、策展 JSON）
├── .github/workflows/deploy.yml  # GitHub Actions 自动部署
└── package.json
```

## 🔄 如何更新内容（可成长性）

### 新增/修改知识点

编辑 `scripts/raw/recitation.json`（背诵重点 xlsx 的导出）→ `npm run data:build` → 站点自动更新，**无需改代码**。

```json
{
  "id": "kp-999",
  "subject": "普通心理学",
  "chapter": "感觉",
  "title": "绝对阈限",
  "importance": 5,
  "types": ["单选题"],
  "summary": "刚刚能引起感觉的最小刺激量…",
  "exam_years": [2012, 2015, 2018, 2021],
  "frequency": 8,
  "related_kp": ["kp-002"]
}
```

### 新增真题

1. 将真题文本（PDF 提取的 .txt）放入 `scripts/raw/exam/`
2. 若为扫描版：先 OCR 再放入
3. `npm run data:build` —— 自动解析题干/选项/答案并建立考点关联

### 新增科目

1. `scripts/raw/subjects.json` 增加科目（名称/分值/颜色/章节）
2. `scripts/raw/recitation.json` 增加对应 sheet 数据
3. `scripts/raw/tags.json` 补充标签 → 重新生成

### 修改主题

编辑 `.vitepress/theme/styles/theme.css` 顶部的 CSS 变量：

```css
--psy-bg: #faf9f6;        /* 页面背景（米白） */
--psy-primary: #1f4e6f;   /* 深海蓝 */
--psy-accent: #5f7161;    /* 鼠尾草绿 */
--psy-text: #2e3a45;      /* 正文 */
```

### OCR 待处理文件

`data/ocr_pending.json` 列出所有扫描版文件；识别完成后放入 `scripts/raw/exam/` 重新生成即可。

## 📚 数据来源与说明

- 背诵重点 / 考点归纳：本地《312学习资料》xlsx（已解析入库）
- 大纲：2026 划重点版《312考试大纲》（含星级）
- 真题：2012-2025（2010-2019 为扫描版，仅答案/解析入库）
- 命题逻辑：考官思维分析文本
- 题库中标注「OCR 瑕疵 / 答案待补」的题目为扫描件提取局限，**未编造内容**

## 📄 License

个人学习使用。数据版权归各原始资料提供方所有，仅限个人备考学习。
