<script setup lang="ts">
/**
 * 考点详情抽屉：重要性 / 考频 / 摘要 / 关联真题 / 易混 / 助记 / 关联人物 / 背诵提示
 */
import { computed } from 'vue'
import { useData } from '../composables/useData'

const props = defineProps<{ kpId: string }>()
const emit = defineEmits<{ close: [] }>()

const { kpById, questionsOfKp, figuresOfKp, subjectColor } = useData()

const kp = computed(() => kpById.value.get(props.kpId))
const questions = computed(() => (kp.value ? questionsOfKp(kp.value.id) : []))
const figures = computed(() => (kp.value ? figuresOfKp(kp.value.id) : []))
const related = computed(() =>
  (kp.value?.related_kp || []).map((id) => kpById.value.get(id)).filter(Boolean),
)

const starText = computed(() => '★'.repeat(kp.value?.importance || 3) + '☆'.repeat(5 - (kp.value?.importance || 3)))
</script>

<template>
  <div v-if="kp" class="psy-detail-overlay" @click.self="emit('close')">
    <div class="psy-detail-panel" role="dialog" aria-label="考点详情">
      <div class="psy-flex between" style="margin-bottom: 12px">
        <span class="psy-tag" :style="{ background: subjectColor(kp.subject) + '22', color: subjectColor(kp.subject) }">{{ kp.subject }}</span>
        <button class="psy-btn ghost" @click="emit('close')">✕ 关闭</button>
      </div>

      <h2 style="margin: 0 0 6px; font-size: 22px">{{ kp.title }}</h2>
      <div class="psy-flex" style="gap: 8px">
        <span class="psy-tag sage">{{ kp.chapter }}</span>
        <span class="psy-stars" :title="'重要度 ' + kp.importance + ' 星'">{{ starText }}</span>
        <span v-if="kp.frequency > 0" class="psy-tag warn">考过 {{ kp.frequency }} 次</span>
        <span v-if="kp.types?.length" class="psy-tag">{{ kp.types.join(' / ') }}</span>
      </div>

      <div class="psy-section-title">考查年份</div>
      <div class="psy-flex">
        <template v-if="kp.exam_years?.length">
          <span v-for="y in [...kp.exam_years].sort()" :key="y" class="psy-chip" style="cursor: default">{{ y }}</span>
        </template>
        <span v-else class="psy-muted">暂无真题命中记录（可结合大纲与讲义复习）</span>
      </div>

      <div class="psy-section-title">核心内容</div>
      <div class="psy-card" style="line-height: 1.95; font-size: 14px; white-space: pre-wrap">{{ kp.summary }}</div>

      <div v-if="kp.method" class="psy-section-title">考察方式</div>
      <div v-if="kp.method" class="psy-card" style="font-size: 13.5px; color: var(--psy-text-2)">{{ kp.method }}</div>

      <div class="psy-section-title">关联知识点</div>
      <div class="psy-flex">
        <a
          v-for="r in related"
          :key="r.id"
          class="psy-chip"
          :href="'/Aoipsy/knowledge/#kp/' + r.id"
          @click.prevent="emit('close'); location.hash = 'kp/' + r.id"
        >{{ r.subject }} · {{ r.title }}</a>
        <span v-if="!related.length" class="psy-muted">暂无</span>
      </div>

      <div class="psy-section-title">关联真题（{{ questions.length }}）</div>
      <div v-if="questions.length" class="psy-scroll-x">
        <table class="psy-table">
          <thead><tr><th>年份</th><th>题型</th><th>题干</th><th>答案</th></tr></thead>
          <tbody>
            <tr v-for="q in questions.slice(0, 12)" :key="q.id">
              <td>{{ q.year }}</td>
              <td>{{ q.type }}</td>
              <td style="max-width: 340px">{{ q.question.slice(0, 46) }}{{ q.question.length > 46 ? '…' : '' }}</td>
              <td>{{ q.answer || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="psy-muted">暂无直接命中</div>

      <div class="psy-section-title">关联人物</div>
      <div class="psy-flex">
        <a
          v-for="f in figures"
          :key="f.id"
          class="psy-chip"
          :href="'/Aoipsy/figures/#fig/' + f.id"
          @click.prevent="emit('close'); location.hash = 'fig/' + f.id; setTimeout(() => window.location.assign('/Aoipsy/figures/#' + 'fig/' + f.id), 0)"
        >{{ f.name }} · {{ f.school }}</a>
        <span v-if="!figures.length" class="psy-muted">暂无</span>
      </div>

      <div class="psy-section-title">背诵提示</div>
      <div class="psy-card" style="font-size: 13.5px">
        <p style="margin: 0 0 6px">· 用「人物 → 核心观点 → 实验证据 → 评价」四件套记忆理论类考点。</p>
        <p style="margin: 0">· 客观题背「适用条件与边界」；主观题背「分点 + 关键词」，每点开头放术语。</p>
      </div>
    </div>
  </div>
</template>
