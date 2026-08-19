/**
 * psyAoi · 数据完整性校验
 * 运行：node scripts/verify-data.mjs
 * 检查：文件齐全、id 唯一、关联完整、无死链 id
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA = path.resolve(__dirname, '..', 'data')

const files = [
  'subjects.json', 'chapters.json', 'knowledge_points.json', 'outline.json',
  'recitation.json', 'exam_questions.json', 'exam_analysis.json', 'figures.json',
  'answer_templates.json', 'tags.json', 'ocr_pending.json', 'site.json',
]
let errors = 0

const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf-8'))

console.log('▶ psyAoi 数据校验\n')

for (const f of files) {
  if (!fs.existsSync(path.join(DATA, f))) {
    console.error(`  ✗ 缺少 ${f}`)
    errors++
    continue
  }
  const arr = read(f)
  console.log(`  ✓ ${f}: ${Array.isArray(arr) ? arr.length + ' 项' : '对象'}`)
}

const kps = read('knowledge_points.json')
const chapters = read('chapters.json')
const questions = read('exam_questions.json')
const figures = read('figures.json')
const rec = read('recitation.json')
const outline = read('outline.json')

// id 唯一性
for (const [name, list] of [['knowledge_points', kps], ['chapters', chapters], ['exam_questions', questions], ['figures', figures], ['recitation', rec]]) {
  const ids = list.map((x) => x.id)
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i)
  if (dup.length) {
    console.error(`  ✗ ${name} 存在重复 id：${[...new Set(dup)].join(', ')}`)
    errors++
  }
}

// 知识点关联
let broken = 0
const kpIds = new Set(kps.map((k) => k.id))
for (const k of kps) {
  for (const r of k.related_kp || []) if (!kpIds.has(r)) broken++
  if (k.chapter_id && !chapters.some((c) => c.id === k.chapter_id)) broken++
}
console.log(broken ? `  ✗ 知识点存在 ${broken} 处断裂关联` : '  ✓ 知识点关联完整')
if (broken) errors++

// 真题关联
const qIds = new Set(questions.map((q) => q.id))
broken = 0
for (const q of questions) {
  for (const k of q.knowledge_points || []) if (!kpIds.has(k)) broken++
}
console.log(broken ? `  ✗ 真题存在 ${broken} 处无效考点引用` : '  ✓ 真题-考点关联完整')

// 人物关联
broken = 0
for (const f of figures) for (const k of f.related_kp || []) if (!kpIds.has(k)) broken++
console.log(broken ? `  ✗ 人物存在 ${broken} 处无效考点引用` : '  ✓ 人物-考点关联完整')

// 背诵清单
broken = 0
for (const r of rec) if (!kpIds.has(r.kpId)) broken++
console.log(broken ? `  ✗ 背诵清单 ${broken} 处无效 kpId` : '  ✓ 背诵清单关联完整')

// 统计汇总
const withAns = questions.filter((q) => q.answer).length
console.log(`\n  ✔ 汇总：知识点 ${kps.length} · 章节 ${chapters.length} · 真题 ${questions.length}（含答案 ${withAns}）· 人物 ${figures.length} · 大纲 ${outline.length}`)

console.log(errors ? `\n✖ 校验失败：${errors} 类问题` : '\n✔ 校验通过')
process.exit(errors ? 1 : 0)
