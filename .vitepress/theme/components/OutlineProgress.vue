<script setup lang="ts">
/**
 * 考试大纲进度：大纲条目勾选“已掌握 / 学习中 / 未开始”，进度存 localStorage
 */
import { computed, onMounted, ref } from 'vue'
import { useData, SUBJECT_ORDER } from '../composables/useData'
import { useStore } from '../composables/useStore'

const { outline, subjects, subjectColor } = useData()
const { state } = useStore()

const subject = ref('全部')
const statusFilter = ref('全部')

const groups = computed(() => {
  const arr = subject.value === '全部' ? outline : outline.filter((o) => o.subject === subject.value)
  const map = new Map<string, typeof outline>()
  for (const o of arr) {
    const key = `${o.subject}::${o.section}`
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(o)
  }
  return [...map.entries()].map(([key, items]) => {
    const [subj, section] = key.split('::')
    return { subject: subj, section, items }
  })
})

const statusOf = (item: (typeof outline)[number]) => state.outline[`${item.subject}::${item.section}::${item.title}`] || 'todo'

const statusText: Record<string, string> = { mastered: '已掌握', learning: '学习中', todo: '未开始' }
const statusClass: Record<string, string> = { mastered: 'ok', learning: 'warn', todo: '' }

function setStatus(item: (typeof outline)[number], s: string) {
  state.outline[`${item.subject}::${item.section}::${item.title}`] = s as 'mastered' | 'learning' | 'todo'
}

const progress = computed(() => {
  const items = subject.value === '全部' ? outline : outline.filter((o) => o.subject === subject.value)
  const done = items.filter((o) => statusOf(o) === 'mastered').length
  const learning = items.filter((o) => statusOf(o) === 'learning').length
  return { total: items.length, done, learning, pct: items.length ? Math.round((done / items.length) * 100) : 0 }
})

const subjectProgress = computed(() =>
  SUBJECT_ORDER.map((name) => {
    const items = outline.filter((o) => o.subject === name)
    const done = items.filter((o) => statusOf(o) === 'mastered').length
    return { name, total: items.length, done, pct: items.length ? Math.round((done / items.length) * 100) : 0, color: subjects.find((s) => s.name === name)?.color }
  }),
)

const starsText = (n: number) => '★'.repeat(Math.max(1, n))

const kw = ref('')
onMounted(() => {
  const v = sessionStorage.getItem('psyAoi:outlineKw')
  if (v) {
    sessionStorage.removeItem('psyAoi:outlineKw')
    kw.value = v
    subject.value = '全部'
  }
})
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex between" style="margin-bottom: 12px">
        <strong>总体进度</strong>
        <span class="psy-muted">已掌握 {{ progress.done }} / {{ progress.total }}（学习中 {{ progress.learning }}）</span>
      </div>
      <div class="psy-progress" style="height: 12px"><span :style="{ width: progress.pct + '%' }" /></div>
    </div>

    <div class="psy-grid cols-3" style="margin-bottom: 16px">
      <div v-for="sp in subjectProgress" :key="sp.name" class="psy-card" style="padding: 12px 14px">
        <div class="psy-flex between" style="margin-bottom: 6px">
          <span style="font-weight: 600; font-size: 13px" :style="{ color: sp.color }">{{ sp.name }}</span>
          <span class="psy-muted">{{ sp.done }}/{{ sp.total }}</span>
        </div>
        <div class="psy-progress"><span :style="{ width: sp.pct + '%', background: sp.color }" /></div>
      </div>
    </div>

    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex" style="gap: 6px">
        <button class="psy-chip" :class="{ active: subject === '全部' }" @click="subject = '全部'">全部科目</button>
        <button v-for="s in SUBJECT_ORDER" :key="s" class="psy-chip" :class="{ active: subject === s }" @click="subject = s">{{ s }}</button>
        <span style="flex: 1" />
        <input v-model="kw" class="psy-input" style="max-width: 220px" type="search" placeholder="搜索大纲条目…" />
      </div>
    </div>

    <div v-for="g in groups" :key="g.subject + g.section">
      <div class="psy-section-title">{{ g.subject }} · {{ g.section }}</div>
      <div class="psy-card" style="padding: 8px 16px">
        <div v-for="item in g.items.filter((o) => !kw || o.title.includes(kw))" :key="item.title" class="psy-flex" style="padding: 7px 0; border-bottom: 1px dashed var(--psy-border); gap: 8px; justify-content: space-between">
          <div class="psy-flex" style="gap: 8px; flex: 1; min-width: 0">
            <span class="psy-stars">{{ starsText(item.stars) }}</span>
            <span style="font-size: 13.5px; flex: 1">{{ item.title }}</span>
            <span v-if="item.types?.length" class="psy-muted">{{ item.types.join('/') }}</span>
          </div>
          <div class="psy-flex" style="gap: 4px">
            <button
              v-for="s in ['todo', 'learning', 'mastered']"
              :key="s"
              class="psy-chip"
              :class="{ active: statusOf(item) === s, [statusClass[s]]: statusOf(item) === s }"
              @click="setStatus(item, s)"
            >{{ statusText[s] }}</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
