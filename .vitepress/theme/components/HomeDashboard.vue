<script setup lang="ts">
/**
 * 首页仪表盘：学习概况、功能入口、今日任务、最近学习、薄弱考点、随机抽题
 */
import { computed, ref } from 'vue'
import { useData } from '../composables/useData'
import { useStore } from '../composables/useStore'

const { site, knowledgePoints, examQuestions, figures, answerTemplates, outline, subjects, subjectColor, kpById, qById } = useData()
const { state, today, todayRecord, lastNDays } = useStore()

const stats = computed(() => site.stats)
const streak = computed(() => state.streak)
const todayQ = computed(() => todayRecord().questions)
const mistakes = computed(() => state.mistakes.filter((m) => !m.mastered).length)

const modules = [
  { name: '知识库', desc: '按科目/章节浏览 152 个知识点与详情', icon: '📖', to: '/knowledge/', color: 'var(--psy-primary)' },
  { name: '真题练习', desc: '2012-2025 真题在线作答与解析', icon: '📝', to: '/exam/', color: 'var(--psy-primary)' },
  { name: '大纲进度', desc: '大纲条目掌握情况可视化', icon: '🗺️', to: '/outline/', color: 'var(--psy-accent)' },
  { name: '命题分析', desc: '分值占比、题型趋势、高频考点', icon: '📊', to: '/analysis/', color: 'var(--psy-accent)' },
  { name: '背诵清单', desc: '按重要度排序，打卡 + 背诵模式', icon: '📚', to: '/recitation/', color: 'var(--psy-primary)' },
  { name: '考点归纳', desc: '考点×年份×题型×关联真题', icon: '🎯', to: '/points/', color: 'var(--psy-accent)' },
  { name: '答题模板', desc: '七科万能模板与踩分结构', icon: '🧩', to: '/templates/', color: 'var(--psy-primary)' },
  { name: '人物理论', desc: '心理学家四件套：人物-观点-实验-评价', icon: '🧠', to: '/figures/', color: 'var(--psy-accent)' },
  { name: '闪卡复习', desc: '简单/模糊/忘记，间隔复习调度', icon: '🃏', to: '/cards/', color: 'var(--psy-primary)' },
  { name: '错题本', desc: '自动收录错题，重做巩固', icon: '📕', to: '/mistakes/', color: 'var(--psy-danger)' },
  { name: '学习仪表盘', desc: '日历热力图与学习统计', icon: '📅', to: '/dashboard/', color: 'var(--psy-accent)' },
  { name: '关于本站', desc: '项目说明与使用指南', icon: '💡', to: '/about', color: 'var(--psy-primary)' },
]

const randomQuestion = ref<{ qid: string } | null>(null)
function drawRandom() {
  const arr = examQuestions.filter((x) => x.type === '单选题' || x.type === '多选题')
  const q = arr[Math.floor(Math.random() * arr.length)]
  randomQuestion.value = { qid: q.id }
}
const rq = computed(() => (randomQuestion.value ? qById.value.get(randomQuestion.value.qid) : null))

const recitationDone = computed(() => Object.keys(state.recitation).length)
const last7 = computed(() => lastNDays(7))
const weekLevel = computed(() => {
  let n = 0
  for (const d of last7.value) n += d.record.questions + d.record.cards
  return n
})

const weak = computed(() => {
  const miss = new Map<string, number>()
  for (const m of state.mistakes) {
    if (m.mastered) continue
    for (const k of qById.value.get(m.qid)?.knowledge_points || []) miss.set(k, (miss.get(k) || 0) + 1)
  }
  return [...miss.entries()]
    .map(([id, n]) => ({ kp: kpById.value.get(id), n }))
    .filter((x) => x.kp)
    .sort((a, b) => b.n - a.n)
    .slice(0, 5)
})

const hotKps = computed(() => [...knowledgePoints].sort((a, b) => b.frequency - a.frequency).slice(0, 6))
</script>

<template>
  <div>
    <div class="psy-hero">
      <h1>欢迎来到 psyAoi · 312 心理学统考知识库</h1>
      <p class="sub">以「考官思维」备考：大纲 → 背诵 → 真题 → 归纳 → 模板，把知识变成分数。</p>
      <div class="stats">
        <div class="psy-stat"><div class="num">{{ stats.knowledge_points }}</div><div class="lbl">知识点</div></div>
        <div class="psy-stat"><div class="num">{{ stats.questions }}</div><div class="lbl">真题（2012-2025）</div></div>
        <div class="psy-stat"><div class="num">{{ stats.figures }}</div><div class="lbl">心理学家</div></div>
        <div class="psy-stat"><div class="num">{{ stats.outline_items }}</div><div class="lbl">大纲条目</div></div>
        <div class="psy-stat"><div class="num">{{ streak }}</div><div class="lbl">连续天数</div></div>
        <div class="psy-stat"><div class="num">{{ todayQ }}</div><div class="lbl">今日做题</div></div>
      </div>
      <div class="psy-flex">
        <a class="psy-btn primary" style="padding: 10px 22px" href="/Aoipsy/exam/">开始刷题 →</a>
        <a class="psy-btn accent" style="padding: 10px 22px" href="/Aoipsy/cards/">复习闪卡</a>
        <button class="psy-btn" style="padding: 10px 22px" @click="drawRandom">🎲 随机抽一题</button>
      </div>
      <div v-if="rq" class="psy-card" style="margin-top: 14px; background: var(--psy-bg)">
        <div class="psy-flex" style="gap: 6px; margin-bottom: 6px">
          <span class="psy-tag">{{ rq.year }}年</span>
          <span class="psy-tag">{{ rq.type }}</span>
          <span class="psy-tag sage">{{ rq.subject }}</span>
        </div>
        <p style="margin: 0 0 8px; font-size: 14px">{{ rq.question }}</p>
        <a class="psy-btn" :href="'/Aoipsy/exam/?q=' + rq.id" @click.prevent="sessionStorage.setItem('psyAoi:focusQ', rq.id); location.href = '/Aoipsy/exam/'">去作答 →</a>
      </div>
    </div>

    <div class="psy-section-title">开始浏览</div>
    <div class="psy-grid cols-3">
      <a v-for="m in modules" :key="m.to" class="psy-module-card" :href="'/psyAoi' + (m.to === '/' ? '/' : m.to)">
        <span class="icon">{{ m.icon }}</span>
        <span class="name">{{ m.name }}</span>
        <span class="desc">{{ m.desc }}</span>
      </a>
    </div>

    <div class="psy-grid cols-2" style="margin-top: 20px">
      <div class="psy-card">
        <h3 style="margin: 0 0 8px">🔥 今日任务</h3>
        <ul style="margin: 0; padding-left: 18px; font-size: 13.5px; line-height: 2">
          <li>本周学习量：{{ weekLevel }}（做题+闪卡）</li>
          <li>背诵打卡：{{ recitationDone }} / {{ stats.knowledge_points }}</li>
          <li>待复习错题：{{ mistakes }} 道 → <a href="/Aoipsy/mistakes/">去重做</a></li>
          <li>背诵进度：{{ Math.round((recitationDone / Math.max(1, stats.knowledge_points)) * 100) }}% → <a href="/Aoipsy/recitation/">去打卡</a></li>
        </ul>
      </div>

      <div class="psy-card">
        <h3 style="margin: 0 0 8px">📈 最近 7 天</h3>
        <div class="psy-scroll-x">
          <div class="psy-heatmap" style="min-width: 340px">
            <div v-for="d in last7" :key="d.date" class="psy-heat-cell" :class="'l' + Math.min(4, d.record.questions + d.record.cards ? (d.record.questions + d.record.cards >= 6 ? 4 : d.record.questions + d.record.cards >= 3 ? 3 : d.record.questions + d.record.cards >= 1 ? 2 : 1) : 0)" :title="d.date + '：' + d.record.questions + ' 题'" />
          </div>
        </div>
        <div class="psy-muted" style="margin-top: 8px">{{ last7[6].date }}：今天完成 {{ todayQ }} 题 · 打卡 {{ recitationDone }} 点</div>
      </div>
    </div>

    <div class="psy-grid cols-2" style="margin-top: 16px">
      <div class="psy-card">
        <h3 style="margin: 0 0 8px">🚨 薄弱考点</h3>
        <div v-if="weak.length" class="psy-flex" style="gap: 6px">
          <a v-for="w in weak" :key="w.kp.id" class="psy-chip" :href="'/Aoipsy/knowledge/#kp/' + w.kp.id">{{ w.kp.subject }} · {{ w.kp.title }}</a>
        </div>
        <div v-else class="psy-muted">暂无，继续保持 👍</div>
        <div class="psy-section-title">⭐ 高频考点速览</div>
        <div class="psy-flex" style="gap: 6px">
          <a v-for="k in hotKps" :key="k.id" class="psy-chip" :href="'/Aoipsy/knowledge/#kp/' + k.id" :title="'考过 ' + k.frequency + ' 次'">{{ k.title }}（{{ k.frequency }}）</a>
        </div>
      </div>

      <div class="psy-card">
        <h3 style="margin: 0 0 8px">🗂 科目概览</h3>
        <table class="psy-table">
          <thead><tr><th>科目</th><th>分值</th><th>知识点</th><th>真题</th></tr></thead>
          <tbody>
            <tr v-for="s in subjects" :key="s.id">
              <td><span style="font-weight: 600" :style="{ color: s.color }">{{ s.name }}</span></td>
              <td>{{ s.score }} 分</td>
              <td>{{ s.kp_count }}</td>
              <td>{{ s.question_count }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="psy-card" style="margin-top: 16px; text-align: center">
      <p class="psy-muted" style="margin: 0">
        本站为纯静态站点，学习进度保存在浏览器 localStorage 中 · 数据来自
        <a href="/Aoipsy/about">资料清单</a>
        · 快捷键 <kbd style="border: 1px solid var(--psy-border); border-radius: 4px; padding: 0 5px">Ctrl K</kbd> 全局搜索
      </p>
    </div>
  </div>
</template>
