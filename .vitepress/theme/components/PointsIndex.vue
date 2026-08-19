<script setup lang="ts">
/**
 * 考点归纳：以考点为中心，展示考查年份、考查形式、关联知识点与真题
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useData, SUBJECT_ORDER } from '../composables/useData'
import KpDetail from './KpDetail.vue'

const { knowledgePoints, examQuestions, subjectColor } = useData()

const subject = ref('全部')
const hotOnly = ref(true)
const q = ref('')
const selected = ref('')

const list = computed(() => {
  let arr = [...knowledgePoints].sort((a, b) => b.frequency - a.frequency || b.importance - a.importance)
  if (subject.value !== '全部') arr = arr.filter((k) => k.subject === subject.value)
  if (hotOnly.value) arr = arr.filter((k) => k.frequency > 0)
  const kw = q.value.trim()
  if (kw) arr = arr.filter((k) => k.title.includes(kw) || k.summary.includes(kw))
  return arr
})

const qCount = (kpId: string) => examQuestions.filter((x) => (x.knowledge_points || []).includes(kpId)).length
const yearsOf = (kpId: string) => {
  const years = new Set<number>()
  for (const x of examQuestions) if ((x.knowledge_points || []).includes(kpId)) years.add(x.year)
  return [...years].sort((a, b) => a - b)
}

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
})
watch(
  () => location.hash,
  () => {
    const m = location.hash.match(/#kp\/([^/]+)/)
    selected.value = m ? m[1] : ''
  },
)
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <p style="margin: 0 0 8px; font-size: 13.5px; color: var(--psy-text-2)">
        以考点为中心：展示该考点在哪几年考过、考查形式（单选/多选/简答/综合）、关联知识点与真题。数据来自 2010-2025 真题答案解析的自动匹配。
      </p>
      <div class="psy-flex" style="gap: 6px">
        <button class="psy-chip" :class="{ active: subject === '全部' }" @click="subject = '全部'">全部</button>
        <button v-for="s in SUBJECT_ORDER" :key="s" class="psy-chip" :class="{ active: subject === s }" @click="subject = s">{{ s }}</button>
        <span style="flex: 1" />
        <button class="psy-chip" :class="{ active: hotOnly }" @click="hotOnly = !hotOnly">{{ hotOnly ? '仅看考过' : '含未考' }}</button>
        <input v-model="q" class="psy-input" style="max-width: 240px" type="search" placeholder="搜索考点…" />
      </div>
    </div>

    <div v-if="!list.length" class="psy-empty">暂无考点数据</div>

    <div class="psy-card" style="padding: 6px 0">
      <div v-for="kp in list.slice(0, 100)" :key="kp.id" class="psy-kp-card" style="cursor: pointer; border-bottom: 1px dashed var(--psy-border)" @click="openKp(kp.id)">
        <div class="head">
          <span class="psy-tag" :style="{ background: subjectColor(kp.subject) + '22', color: subjectColor(kp.subject) }">{{ kp.subject }}</span>
          <span class="psy-tag sage">{{ kp.chapter }}</span>
          <strong style="font-size: 14px">{{ kp.title }}</strong>
          <span class="psy-stars">{{ '★'.repeat(kp.importance) }}</span>
        </div>
        <div class="meta" style="margin-top: 6px">
          <span class="psy-tag warn">考 {{ kp.frequency }} 次 · {{ qCount(kp.id) }} 道题</span>
          <span v-for="y in yearsOf(kp.id)" :key="y" class="psy-chip" style="cursor: default">{{ y }}</span>
          <span v-if="kp.types?.length" class="psy-muted">考查形式：{{ kp.types.join(' / ') }}</span>
        </div>
      </div>
      <div v-if="list.length > 100" class="psy-muted" style="padding: 10px 16px">仅显示前 100 条，请使用筛选缩小范围。</div>
    </div>

    <KpDetail v-if="selected" :kp-id="selected" @close="closeKp" />
  </div>
</template>
