<script setup lang="ts">
/**
 * 人物理论库：心理学家、理论名称、核心观点、实验、贡献、相关考点与真题
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useData, SUBJECT_ORDER } from '../composables/useData'

const { figures, subjectColor, kpById, examQuestions } = useData()

const subject = ref('全部')
const school = ref('全部')
const q = ref('')
const selected = ref('')

const schools = computed(() => ['全部', ...new Set(figures.map((f) => f.school).filter(Boolean))])

const list = computed(() => {
  let arr = figures
  if (subject.value !== '全部') arr = arr.filter((f) => f.related_subjects?.includes(subject.value))
  if (school.value !== '全部') arr = arr.filter((f) => f.school === school.value)
  const kw = q.value.trim()
  if (kw) arr = arr.filter((f) => f.name.includes(kw) || (f.theories || []).some((t) => t.includes(kw)) || (f.keywords || []).some((k) => k.includes(kw)))
  return arr
})

const current = computed(() => figures.find((f) => f.id === selected.value))
const kpsOf = computed(() => (current.value?.related_kp || []).map((id) => kpById.value.get(id)).filter(Boolean))
const questionsOfFigure = computed(() => {
  if (!current.value) return []
  const kpIds = current.value.related_kp || []
  return examQuestions.filter((x) => (x.knowledge_points || []).some((k) => kpIds.includes(k))).slice(0, 8)
})

function open(id: string) {
  selected.value = id
  location.hash = `fig/${id}`
}
function close() {
  selected.value = ''
  history.replaceState(null, '', location.pathname + location.search)
}
onMounted(() => {
  const m = location.hash.match(/#fig\/([^/]+)/)
  if (m) selected.value = m[1]
})
watch(
  () => location.hash,
  () => {
    const m = location.hash.match(/#fig\/([^/]+)/)
    selected.value = m ? m[1] : ''
  },
)
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex" style="gap: 6px; margin-bottom: 8px">
        <button class="psy-chip" :class="{ active: subject === '全部' }" @click="subject = '全部'">全部领域</button>
        <button v-for="s in SUBJECT_ORDER" :key="s" class="psy-chip" :class="{ active: subject === s }" @click="subject = s">{{ s }}</button>
      </div>
      <div class="psy-flex" style="gap: 6px; margin-bottom: 8px">
        <button class="psy-chip accent" :class="{ active: school === '全部' }" @click="school = '全部'">全部流派</button>
        <button v-for="sc in schools.slice(1, 14)" :key="sc" class="psy-chip accent" :class="{ active: school === sc }" @click="school = sc">{{ sc }}</button>
      </div>
      <input v-model="q" class="psy-input" style="max-width: 320px" type="search" placeholder="搜索人物 / 理论 / 关键词…" />
    </div>

    <div v-if="list.length === 0" class="psy-empty">没有匹配的人物</div>

    <div class="psy-grid cols-3">
      <div v-for="f in list" :key="f.id" class="psy-card hoverable" style="cursor: pointer" @click="open(f.id)">
        <div class="psy-flex" style="gap: 8px; margin-bottom: 6px">
          <strong style="font-size: 16px">{{ f.name }}</strong>
          <span class="psy-muted">{{ f.country }}</span>
        </div>
        <div class="psy-flex" style="gap: 4px; margin-bottom: 6px">
          <span class="psy-tag sage">{{ f.school }}</span>
          <span v-for="t in (f.theories || []).slice(0, 2)" :key="t" class="psy-tag">{{ t }}</span>
        </div>
        <div class="psy-muted" style="font-size: 12.5px; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">
          {{ (f.coreIdeas || []).slice(0, 2).join('；') }}
        </div>
        <div class="psy-flex" style="margin-top: 8px">
          <span v-if="f.kp_count" class="psy-tag warn">关联考点 {{ f.kp_count }}</span>
          <span v-for="s in (f.related_subjects || []).slice(0, 2)" :key="s" class="psy-tag" :style="{ background: subjectColor(s) + '22', color: subjectColor(s) }">{{ s }}</span>
        </div>
      </div>
    </div>

    <div v-if="current" class="psy-detail-overlay" @click.self="close">
      <div class="psy-detail-panel">
        <div class="psy-flex between" style="margin-bottom: 8px">
          <span class="psy-tag sage">{{ current.school }}</span>
          <button class="psy-btn ghost" @click="close">✕ 关闭</button>
        </div>
        <h2 style="margin: 0 0 4px; font-size: 23px">{{ current.name }} <span class="psy-muted" style="font-size: 14px">{{ current.country }} · {{ current.era }}</span></h2>
        <div class="psy-flex" style="gap: 6px; margin-bottom: 10px">
          <span v-for="t in current.theories" :key="t" class="psy-tag">{{ t }}</span>
        </div>

        <div class="psy-section-title">核心观点</div>
        <div class="psy-card" style="font-size: 14px; line-height: 1.95">
          <p v-for="(c, i) in current.coreIdeas" :key="i" style="margin: 0 0 6px">· {{ c }}</p>
        </div>

        <div v-if="current.experiments?.length" class="psy-section-title">经典实验 / 代表作</div>
        <div v-if="current.experiments?.length" class="psy-card" style="font-size: 13.5px; line-height: 1.9">
          <p v-for="(e, i) in current.experiments" :key="i" style="margin: 0 0 4px">· {{ e }}</p>
        </div>

        <div class="psy-section-title">贡献</div>
        <div class="psy-card" style="font-size: 13.5px; line-height: 1.9">
          <p v-for="(c, i) in current.contributions" :key="i" style="margin: 0 0 4px">· {{ c }}</p>
        </div>

        <div v-if="current.limitations?.length" class="psy-section-title">局限 / 争议</div>
        <div v-if="current.limitations?.length" class="psy-card" style="font-size: 13.5px; line-height: 1.9">
          <p v-for="(l, i) in current.limitations" :key="i" style="margin: 0">· {{ l }}</p>
        </div>

        <div class="psy-section-title">关联考点（{{ current.related_kp.length }}）</div>
        <div class="psy-flex">
          <a v-for="k in kpsOf" :key="k.id" class="psy-chip" :href="'/Aoipsy/knowledge/#kp/' + k.id" @click.prevent="close(); location.hash = 'kp/' + k.id; setTimeout(() => window.location.assign('/Aoipsy/knowledge/#' + 'kp/' + k.id), 0)">{{ k.subject }} · {{ k.title }}</a>
          <span v-if="!kpsOf.length" class="psy-muted">暂无直接关联</span>
        </div>

        <div v-if="questionsOfFigure.length" class="psy-section-title">相关真题（节选）</div>
        <div v-if="questionsOfFigure.length" class="psy-scroll-x">
          <table class="psy-table">
            <thead><tr><th>年份</th><th>题型</th><th>题干</th><th>答案</th></tr></thead>
            <tbody>
              <tr v-for="q in questionsOfFigure" :key="q.id">
                <td>{{ q.year }}</td>
                <td>{{ q.type }}</td>
                <td style="max-width: 320px">{{ q.question.slice(0, 40) }}…</td>
                <td>{{ q.answer || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
