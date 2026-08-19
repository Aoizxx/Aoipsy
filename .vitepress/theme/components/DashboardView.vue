<script setup lang="ts">
/**
 * 学习仪表盘：学习日历热力图、打卡记录、学习统计、薄弱考点、连续天数
 */
import { computed, ref } from 'vue'
import { useData, SUBJECT_ORDER } from '../composables/useData'
import { useStore } from '../composables/useStore'

const { knowledgePoints, examQuestions, qById, subjectColor } = useData()
const { state, today, daysStudied, todayRecord, lastNDays } = useStore()

const weeks = 20 // 展示最近 20 周

const heatCells = computed(() => {
  const out: { date: string; level: number; label: string }[] = []
  const start = new Date()
  start.setDate(start.getDate() - weeks * 7)
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    const m = `${d.getMonth() + 1}`.padStart(2, '0')
    const day = `${d.getDate()}`.padStart(2, '0')
    const key = `${d.getFullYear()}-${m}-${day}`
    const rec = state.checkin[key]
    let level = 0
    if (rec) {
      const n = rec.questions + rec.cards + rec.kps
      level = n >= 8 ? 4 : n >= 5 ? 3 : n >= 2 ? 2 : 1
    }
    out.push({ date: key, level, label: `${key}：${rec ? rec.questions + ' 题 / ' + rec.cards + ' 卡 / ' + rec.kps + ' 点' : '无记录'}` })
  }
  return out
})

const weekHeaders = computed(() => {
  const arr: string[] = []
  for (let w = 0; w < weeks; w++) {
    const d = new Date()
    d.setDate(d.getDate() - (weeks - 1 - w) * 7)
    arr.push(`${d.getMonth() + 1}/${d.getDate()}`)
  }
  return arr
})

const total = computed(() => {
  let questions = 0
  let cards = 0
  let kps = 0
  for (const rec of Object.values(state.checkin)) {
    questions += rec.questions || 0
    cards += rec.cards || 0
    kps += rec.kps || 0
  }
  return { questions, cards, kps, days: daysStudied() }
})

const weakKps = computed(() => {
  const miss = new Map<string, number>()
  for (const m of state.mistakes) {
    if (m.mastered) continue
    const q = qById.value.get(m.qid)
    for (const k of q?.knowledge_points || []) miss.set(k, (miss.get(k) || 0) + 1)
  }
  return [...miss.entries()]
    .map(([id, n]) => ({ kp: knowledgePoints.find((k) => k.id === id), n }))
    .filter((x) => x.kp)
    .sort((a, b) => b.n - a.n)
    .slice(0, 8)
})

const last7 = computed(() => lastNDays(7))

const accuracy = computed(() => {
  let done = 0
  let right = 0
  for (const m of state.mistakes) {
    done += m.reviewCount + 1
    if (m.mastered) right += 1
  }
  return done ? Math.round((right / done) * 100) : 0
})

const target = ref(state.dailyTarget)
function setTarget() {
  state.dailyTarget = Math.max(1, Math.min(100, target.value || 20))
}

function fmtDate(d: string) {
  const [, m, day] = d.split('-')
  return `${+m}月${+day}日`
}
</script>

<template>
  <div>
    <div class="psy-grid cols-4" style="margin-bottom: 16px">
      <div class="psy-card" style="text-align: center; padding: 16px">
        <div class="num" style="font-size: 26px; font-weight: 800; color: var(--psy-primary)">{{ state.streak }}</div>
        <div class="psy-muted">连续学习（天）</div>
      </div>
      <div class="psy-card" style="text-align: center; padding: 16px">
        <div class="num" style="font-size: 26px; font-weight: 800; color: var(--psy-primary)">{{ total.days }}</div>
        <div class="psy-muted">累计学习天数</div>
      </div>
      <div class="psy-card" style="text-align: center; padding: 16px">
        <div class="num" style="font-size: 26px; font-weight: 800; color: var(--psy-primary)">{{ total.questions }}</div>
        <div class="psy-muted">累计做题（题）</div>
      </div>
      <div class="psy-card" style="text-align: center; padding: 16px">
        <div class="num" style="font-size: 26px; font-weight: 800; color: var(--psy-primary)">{{ total.cards }}</div>
        <div class="psy-muted">累计复习闪卡</div>
      </div>
    </div>

    <div class="psy-card" style="margin-bottom: 16px">
      <h3 style="margin: 0 0 8px">📅 学习日历热力图（近 {{ weeks }} 周）</h3>
      <div class="psy-scroll-x">
        <div class="psy-heatmap" style="min-width: 520px">
          <div v-for="c in heatCells" :key="c.date" class="psy-heat-cell" :class="'l' + c.level" :title="c.label" />
        </div>
      </div>
      <div class="psy-flex" style="margin-top: 6px; font-size: 12px; color: var(--psy-text-3)">
        <span>少</span>
        <span class="psy-heat-cell l1" style="width: 12px; height: 12px" />
        <span class="psy-heat-cell l2" style="width: 12px; height: 12px" />
        <span class="psy-heat-cell l3" style="width: 12px; height: 12px" />
        <span class="psy-heat-cell l4" style="width: 12px; height: 12px" />
        <span>多</span>
        <span style="flex: 1" />
        <span>今日已完成 {{ todayRecord.questions }} 题 / {{ todayRecord.cards }} 卡</span>
      </div>
    </div>

    <div class="psy-grid cols-2">
      <div class="psy-card">
        <h3 style="margin: 0 0 8px">📋 最近 7 天记录</h3>
        <table class="psy-table">
          <thead><tr><th>日期</th><th>做题</th><th>闪卡</th><th>背诵点</th></tr></thead>
          <tbody>
            <tr v-for="d in last7" :key="d.date">
              <td>{{ d.date === today ? '今天' : fmtDate(d.date) }}</td>
              <td>{{ d.record.questions }}</td>
              <td>{{ d.record.cards }}</td>
              <td>{{ d.record.kps }}</td>
            </tr>
          </tbody>
        </table>
        <div class="psy-flex" style="margin-top: 10px">
          <label class="psy-muted">每日目标（题）：</label>
          <input v-model.number="target" type="number" min="1" max="100" class="psy-input" style="width: 80px" />
          <button class="psy-btn" @click="setTarget">保存</button>
          <span class="psy-muted">今日进度 {{ Math.min(100, Math.round((todayRecord.questions / Math.max(1, state.dailyTarget)) * 100)) }}%</span>
        </div>
      </div>

      <div class="psy-card">
        <h3 style="margin: 0 0 8px">🎯 薄弱考点（来自错题本）</h3>
        <div v-if="weakKps.length" class="psy-flex" style="gap: 6px">
          <a v-for="w in weakKps" :key="w.kp.id" class="psy-chip" :href="'/Aoipsy/knowledge/#kp/' + w.kp.id">
            {{ w.kp.subject }} · {{ w.kp.title }}（{{ w.n }}）
          </a>
        </div>
        <div v-else class="psy-empty">暂无薄弱考点，继续保持！</div>
        <div class="psy-section-title">学习准确率</div>
        <div class="psy-flex">
          <div class="psy-progress" style="flex: 1"><span :style="{ width: accuracy + '%' }" /></div>
          <strong>{{ accuracy }}%</strong>
        </div>
      </div>
    </div>

    <div class="psy-card" style="margin-top: 16px">
      <h3 style="margin: 0 0 8px">⚡ 快速开始</h3>
      <div class="psy-flex">
        <a class="psy-btn primary" href="/Aoipsy/exam/">开始刷题</a>
        <a class="psy-btn accent" href="/Aoipsy/cards/">复习闪卡</a>
        <a class="psy-btn" href="/Aoipsy/recitation/">背诵打卡</a>
        <a class="psy-btn" href="/Aoipsy/mistakes/">错题重做</a>
        <a class="psy-btn" href="/Aoipsy/outline/">大纲进度</a>
      </div>
    </div>
  </div>
</template>
