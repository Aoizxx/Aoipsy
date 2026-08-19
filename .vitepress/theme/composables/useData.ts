/**
 * psyAoi · 数据加载与索引
 * 所有 data/*.json 在此集中导入，页面组件通过 useData() 获取。
 */
import { computed } from 'vue'
import subjects from '../../../data/subjects.json'
import chapters from '../../../data/chapters.json'
import knowledgePoints from '../../../data/knowledge_points.json'
import outline from '../../../data/outline.json'
import recitation from '../../../data/recitation.json'
import examQuestions from '../../../data/exam_questions.json'
import examAnalysis from '../../../data/exam_analysis.json'
import figures from '../../../data/figures.json'
import answerTemplates from '../../../data/answer_templates.json'
import tags from '../../../data/tags.json'
import ocrPending from '../../../data/ocr_pending.json'
import site from '../../../data/site.json'

export type Kp = (typeof knowledgePoints)[number]
export type Question = (typeof examQuestions)[number]
export type Figure = (typeof figures)[number]
export type Chapter = (typeof chapters)[number]

export function useData() {
  const kpById = computed(() => new Map(knowledgePoints.map((k) => [k.id, k])))
  const qById = computed(() => new Map(examQuestions.map((q) => [q.id, q])))
  const figById = computed(() => new Map(figures.map((f) => [f.id, f])))
  const chapterById = computed(() => new Map(chapters.map((c) => [c.id, c])))
  const subjectByName = computed(() => new Map(subjects.map((s) => [s.name, s])))

  const subjectColor = (name: string) => subjectByName.value.get(name)?.color || '#5f7161'

  /** 某个知识点的关联真题 */
  const questionsOfKp = (kpId: string) =>
    examQuestions.filter((q) => (q.knowledge_points || []).includes(kpId))

  /** 某个知识点的关联人物 */
  const figuresOfKp = (kpId: string) => figures.filter((f) => f.related_kp.includes(kpId))

  return {
    subjects,
    chapters,
    knowledgePoints,
    outline,
    recitation,
    examQuestions,
    examAnalysis,
    figures,
    answerTemplates,
    tags,
    ocrPending,
    site,
    kpById,
    qById,
    figById,
    chapterById,
    subjectByName,
    subjectColor,
    questionsOfKp,
    figuresOfKp,
  }
}

export const SUBJECT_ORDER = [
  '普通心理学',
  '发展心理学',
  '教育心理学',
  '实验心理学',
  '心理统计',
  '心理测量',
  '社会心理学',
]

export const TYPE_COLORS: Record<string, string> = {
  单选题: 'var(--psy-primary)',
  多选题: 'var(--psy-warn)',
  简答题: 'var(--psy-accent)',
  综合题: 'var(--psy-danger)',
}
