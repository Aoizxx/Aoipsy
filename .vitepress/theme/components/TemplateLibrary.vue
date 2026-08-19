<script setup lang="ts">
/**
 * 答题模板库：按题型分类，展示答题结构、步骤、示例与注意事项
 */
import { computed, onMounted, ref } from 'vue'
import { useData } from '../composables/useData'

const { answerTemplates } = useData()

const category = ref('全部')
const categories = computed(() => ['全部', ...new Set(answerTemplates.map((t) => t.category))])

const list = computed(() =>
  category.value === '全部' ? answerTemplates : answerTemplates.filter((t) => t.category === category.value),
)

const selected = ref('')
function open(id: string) {
  selected.value = id
  location.hash = `tpl/${id}`
}
function close() {
  selected.value = ''
  history.replaceState(null, '', location.pathname + location.search)
}
const current = computed(() => answerTemplates.find((t) => t.id === selected.value))

function copy(text: string) {
  navigator.clipboard?.writeText(text).then(() => alert('已复制到剪贴板'))
}

onMounted(() => {
  const m = location.hash.match(/#tpl\/([^/]+)/)
  if (m) selected.value = m[1]
})
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <p style="margin: 0; font-size: 13.5px; color: var(--psy-text-2)">
        踩点给分是主观题铁律：每点开头放关键词，标序号 ①②③。综合题先搭框架再填内容，务必结合题目材料逐条分析。
      </p>
    </div>

    <div class="psy-flex" style="gap: 6px; margin-bottom: 14px">
      <button v-for="c in categories" :key="c" class="psy-chip" :class="{ active: category === c }" @click="category = c">{{ c }}</button>
    </div>

    <div class="psy-grid cols-2">
      <div v-for="t in list" :key="t.id" class="psy-card hoverable" style="cursor: pointer" @click="open(t.id)">
        <div class="psy-flex" style="gap: 6px; margin-bottom: 8px">
          <span class="psy-tag sage">{{ t.category }}</span>
          <span class="psy-tag">{{ t.type }}</span>
          <span v-if="t.subject" class="psy-tag warn">{{ t.subject }}</span>
        </div>
        <strong style="font-size: 15px">{{ t.name }}</strong>
        <ol style="margin: 10px 0 0; padding-left: 20px; font-size: 13px; color: var(--psy-text-2); line-height: 1.85">
          <li v-for="(s, i) in t.structure" :key="i">{{ s }}</li>
        </ol>
        <div v-if="t.notes" class="psy-muted" style="margin-top: 8px">💡 {{ t.notes }}</div>
      </div>
    </div>

    <!-- 模板详情 -->
    <div v-if="current" class="psy-detail-overlay" @click.self="close">
      <div class="psy-detail-panel">
        <div class="psy-flex between" style="margin-bottom: 10px">
          <span class="psy-tag sage">{{ current.category }}</span>
          <button class="psy-btn ghost" @click="close">✕ 关闭</button>
        </div>
        <h2 style="margin: 0 0 6px; font-size: 21px">{{ current.name }}</h2>
        <div class="psy-flex" style="gap: 6px">
          <span class="psy-tag">{{ current.type }}</span>
          <span v-if="current.subject" class="psy-tag warn">{{ current.subject }}</span>
        </div>

        <div class="psy-section-title">答题结构</div>
        <div class="psy-card" style="line-height: 2">
          <div v-for="(s, i) in current.structure" :key="i" style="font-size: 14px">{{ s }}</div>
        </div>

        <div v-if="current.example" class="psy-section-title">示例</div>
        <div v-if="current.example" class="psy-card" style="font-size: 13.5px; line-height: 1.9; white-space: pre-wrap">{{ current.example }}</div>

        <div v-if="current.notes" class="psy-section-title">注意事项</div>
        <div v-if="current.notes" class="psy-card" style="font-size: 13.5px">💡 {{ current.notes }}</div>

        <div class="psy-flex" style="margin-top: 18px">
          <button class="psy-btn accent" @click="copy(current.structure.join('\n'))">📋 复制模板</button>
          <a class="psy-btn" href="/Aoipsy/recitation/">去背诵重点</a>
        </div>
      </div>
    </div>
  </div>
</template>
