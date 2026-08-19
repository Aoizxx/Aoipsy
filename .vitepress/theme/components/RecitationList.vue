<script setup lang="ts">
/**
 * 背诵清单：按重要度/考频排序，支持打卡（localStorage），背诵模式（点击展开）
 */
import { computed, ref } from 'vue'
import { useData, SUBJECT_ORDER } from '../composables/useData'
import { useStore } from '../composables/useStore'

const { recitation, subjectColor } = useData()
const { state, toggleRecitation } = useStore()

const subject = ref('全部')
const sortBy = ref<'importance' | 'frequency'>('importance')
const q = ref('')
const reveal = ref<string>('') // 背诵模式下当前展开项
const hideMode = ref(false)

const list = computed(() => {
  let arr = recitation
  if (subject.value !== '全部') arr = arr.filter((r) => r.subject === subject.value)
  const kw = q.value.trim()
  if (kw) arr = arr.filter((r) => r.title.includes(kw) || r.content.includes(kw))
  return [...arr].sort((a, b) =>
    sortBy.value === 'importance' ? b.importance - a.importance || b.frequency - a.frequency : b.frequency - a.frequency || b.importance - a.importance,
  )
})

const doneCount = computed(() => recitation.filter((r) => state.recitation[r.id]).length)
const pct = computed(() => recitation.length ? Math.round((doneCount.value / recitation.length) * 100) : 0)

const subjectStats = computed(() =>
  SUBJECT_ORDER.map((s) => {
    const items = recitation.filter((r) => r.subject === s)
    const done = items.filter((r) => state.recitation[r.id]).length
    return { name: s, total: items.length, done, pct: items.length ? Math.round((done / items.length) * 100) : 0 }
  }),
)

function toggle(r: (typeof recitation)[number]) {
  toggleRecitation(r.id)
}
function toggleReveal(id: string) {
  reveal.value = reveal.value === id ? '' : id
}
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex between" style="margin-bottom: 8px">
        <strong>背诵进度</strong>
        <span class="psy-muted">已打卡 {{ doneCount }} / {{ recitation.length }}（{{ pct }}%）</span>
      </div>
      <div class="psy-progress"><span :style="{ width: pct + '%' }" /></div>
    </div>

    <div class="psy-grid cols-3" style="margin-bottom: 16px">
      <div v-for="s in subjectStats" :key="s.name" class="psy-card" style="padding: 10px 14px">
        <div class="psy-flex between" style="margin-bottom: 5px">
          <span style="font-size: 12.5px; font-weight: 600" :style="{ color: subjectColor(s.name) }">{{ s.name }}</span>
          <span class="psy-muted">{{ s.done }}/{{ s.total }}</span>
        </div>
        <div class="psy-progress" style="height: 6px"><span :style="{ width: s.pct + '%', background: subjectColor(s.name) }" /></div>
      </div>
    </div>

    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex" style="gap: 6px">
        <button class="psy-chip" :class="{ active: subject === '全部' }" @click="subject = '全部'">全部</button>
        <button v-for="s in SUBJECT_ORDER" :key="s" class="psy-chip" :class="{ active: subject === s }" @click="subject = s">{{ s }}</button>
        <span style="flex: 1" />
        <button class="psy-chip accent" :class="{ active: sortBy === 'importance' }" @click="sortBy = 'importance'">按重要度</button>
        <button class="psy-chip accent" :class="{ active: sortBy === 'frequency' }" @click="sortBy = 'frequency'">按考频</button>
        <button class="psy-chip" :class="{ active: hideMode }" @click="hideMode = !hideMode; reveal = ''">背诵模式</button>
      </div>
      <div class="psy-flex" style="margin-top: 8px">
        <input v-model="q" class="psy-input" style="max-width: 300px" type="search" placeholder="搜索背诵条目…" />
        <span class="psy-muted">共 {{ list.length }} 条</span>
      </div>
    </div>

    <div class="psy-card" style="padding: 6px 0">
      <div v-for="r in list" :key="r.id" class="psy-flex" style="padding: 10px 16px; border-bottom: 1px dashed var(--psy-border); gap: 12px; align-items: flex-start">
        <button
          class="psy-btn"
          :class="state.recitation[r.id] ? 'primary' : ''"
          style="min-width: 64px; justify-content: center"
          :aria-label="(state.recitation[r.id] ? '取消打卡：' : '打卡：') + r.title"
          @click="toggle(r)"
        >{{ state.recitation[r.id] ? '✓ 已背' : '打卡' }}</button>

        <div style="flex: 1; min-width: 0">
          <div class="psy-flex" style="gap: 6px; margin-bottom: 4px">
            <span class="psy-tag" :style="{ background: subjectColor(r.subject) + '22', color: subjectColor(r.subject) }">{{ r.subject }}</span>
            <span class="psy-tag sage">{{ r.chapter }}</span>
            <span class="psy-stars">{{ '★'.repeat(r.importance) }}</span>
            <span v-if="r.frequency > 0" class="psy-tag warn">考 {{ r.frequency }} 次</span>
            <span v-if="r.types?.length" class="psy-muted">{{ r.types.join('/') }}</span>
          </div>
          <strong style="font-size: 14.5px" :style="{ cursor: hideMode ? 'pointer' : 'default' }" @click="hideMode && toggleReveal(r.id)">{{ hideMode && reveal !== r.id ? '▸ ' + r.title + '（点击回忆）' : r.title }}</strong>
          <div v-if="!hideMode || reveal === r.id" class="psy-muted" style="margin-top: 5px; font-size: 13px; line-height: 1.85; white-space: pre-wrap; color: var(--psy-text-2)">{{ r.content }}</div>
        </div>
      </div>
    </div>
  </div>
</template>
