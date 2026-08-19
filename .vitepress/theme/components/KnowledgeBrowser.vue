<script setup lang="ts">
/**
 * 知识库浏览：按科目 / 章节 / 标签筛选，全文搜索，知识点详情（hash 路由 #kp/xxx）
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useData, SUBJECT_ORDER } from '../composables/useData'
import KpDetail from './KpDetail.vue'

const { knowledgePoints, subjects, chapters, subjectColor } = useData()

const subject = ref('全部')
const chapter = ref('全部')
const tag = ref('全部')
const q = ref('')
const hotOnly = ref(false)
const selected = ref('')

const chaptersOf = computed(() =>
  chapters.filter((c) => c.subject === subject.value).sort((a, b) => a.order - b.order),
)
const tags = computed(() => {
  const set = new Set<string>()
  for (const kp of knowledgePoints) for (const t of kp.types || []) set.add(t)
  return ['全部', ...set]
})

const list = computed(() => {
  let arr = knowledgePoints
  if (subject.value !== '全部') arr = arr.filter((k) => k.subject === subject.value)
  if (chapter.value !== '全部') arr = arr.filter((k) => k.chapter === chapter.value)
  if (tag.value !== '全部') arr = arr.filter((k) => (k.types || []).includes(tag.value))
  if (hotOnly.value) arr = arr.filter((k) => k.frequency > 0)
  const kw = q.value.trim()
  if (kw) {
    const lower = kw.toLowerCase()
    arr = arr.filter((k) => k.title.toLowerCase().includes(lower) || k.summary.toLowerCase().includes(lower))
  }
  return [...arr].sort((a, b) => b.importance - a.importance || b.frequency - a.frequency)
})

const counts = computed(() => {
  const map = new Map<string, number>()
  for (const kp of knowledgePoints) map.set(kp.subject, (map.get(kp.subject) || 0) + 1)
  return map
})

function openKp(id: string) {
  selected.value = id
  location.hash = `kp/${id}`
}
function closeKp() {
  selected.value = ''
  history.replaceState(null, '', location.pathname + location.search)
}

onMounted(() => {
  const m = location.hash.match(/#kp\/([^/]+)/)
  if (m) selected.value = m[1]
  const params = new URLSearchParams(location.search)
  const s = params.get('subject')
  if (s && subjects.some((x) => x.name === s)) subject.value = s
})
watch(
  () => location.hash,
  () => {
    const m = location.hash.match(/#kp\/([^/]+)/)
    selected.value = m ? m[1] : ''
  },
)
watch(subject, () => (chapter.value = '全部'))
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex" style="margin-bottom: 10px">
        <input v-model="q" class="psy-input" style="max-width: 320px" type="search" placeholder="搜索知识点标题或内容…" aria-label="搜索知识点" />
        <label class="psy-flex" style="cursor: pointer; font-size: 13px">
          <input v-model="hotOnly" type="checkbox" /> 只看考过
        </label>
        <span class="psy-muted">共 {{ list.length }} 个知识点</span>
      </div>
      <div class="psy-flex" style="gap: 6px">
        <button class="psy-chip" :class="{ active: subject === '全部' }" @click="subject = '全部'">全部（{{ knowledgePoints.length }}）</button>
        <button
          v-for="s in SUBJECT_ORDER"
          :key="s"
          class="psy-chip"
          :class="{ active: subject === s }"
          @click="subject = s"
        >{{ s }}（{{ counts.get(s) || 0 }}）</button>
      </div>
      <div v-if="subject !== '全部'" class="psy-flex" style="margin-top: 8px; gap: 6px">
        <button class="psy-chip" :class="{ active: chapter === '全部' }" @click="chapter = '全部'">全部章节</button>
        <button v-for="c in chaptersOf" :key="c.id" class="psy-chip" :class="{ active: chapter === c.name }" @click="chapter = c.name">{{ c.name }}</button>
      </div>
      <div class="psy-flex" style="margin-top: 8px; gap: 6px">
        <button v-for="t in tags" :key="t" class="psy-chip accent" :class="{ active: tag === t }" @click="tag = t">{{ t }}</button>
      </div>
    </div>

    <div v-if="list.length === 0" class="psy-empty">没有符合条件的知识点，试试调整筛选条件</div>

    <div class="psy-grid cols-2">
      <div v-for="kp in list" :key="kp.id" class="psy-card hoverable psy-kp-card" @click="openKp(kp.id)">
        <div class="head">
          <span class="psy-tag" :style="{ background: subjectColor(kp.subject) + '22', color: subjectColor(kp.subject) }">{{ kp.subject }}</span>
          <span class="psy-tag sage">{{ kp.chapter }}</span>
          <span class="psy-stars" :title="'重要度 ' + kp.importance">{{ '★'.repeat(kp.importance) }}</span>
          <span v-if="kp.frequency > 0" class="psy-tag warn">考 {{ kp.frequency }} 次</span>
        </div>
        <div class="title">{{ kp.title }}</div>
        <div class="summary">{{ kp.summary }}</div>
        <div class="meta">
          <span v-for="t in (kp.types || [])" :key="t" class="psy-tag">{{ t }}</span>
          <span v-if="kp.exam_years?.length" class="psy-muted">{{ kp.exam_years.join('、') }} 年</span>
        </div>
      </div>
    </div>

    <KpDetail v-if="selected" :kp-id="selected" @close="closeKp" />
  </div>
</template>
