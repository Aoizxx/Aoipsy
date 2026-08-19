<script setup lang="ts">
/**
 * 真题练习：按年份 / 科目 / 题型 / 考点筛选，在线作答，答案解析，自动记录错题
 */
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useData, SUBJECT_ORDER, TYPE_COLORS } from '../composables/useData'
import { useStore, normalizeAnswer } from '../composables/useStore'

const { examQuestions, knowledgePoints, subjectColor } = useData()
const { state, recordAnswer, logStudy } = useStore()

const years = computed(() => [...new Set(examQuestions.map((q) => q.year))].sort((a, b) => b - a))
const types = ['全部', '单选题', '多选题', '简答题', '综合题']

const filter = reactive({
  years: [Math.max(...new Set(examQuestions.map((q) => q.year)))], // 默认最新年份
  subject: '全部',
  type: '全部',
  kpId: '',
  wrongOnly: false,
})
const visibleCount = ref(20)

const answers = reactive<Record<string, { picked: string[]; submitted: boolean }>>({})
const session = reactive({ total: 0, correct: 0, wrong: 0 })

const list = computed(() => {
  let arr = examQuestions
  if (filter.years.length) arr = arr.filter((q) => filter.years.includes(q.year))
  if (filter.subject !== '全部') arr = arr.filter((q) => q.subject === filter.subject)
  if (filter.type !== '全部') arr = arr.filter((q) => q.type === filter.type)
  if (filter.kpId) arr = arr.filter((q) => (q.knowledge_points || []).includes(filter.kpId))
  if (filter.wrongOnly) {
    const ids = new Set(state.mistakes.filter((m) => !m.mastered).map((m) => m.qid))
    arr = arr.filter((q) => ids.has(q.id))
  }
  return arr
})

const kpOptions = computed(() => knowledgePoints.filter((k) => k.frequency > 0).sort((a, b) => b.frequency - a.frequency))

function toggleYear(y: number) {
  const i = filter.years.indexOf(y)
  if (i >= 0) filter.years.splice(i, 1)
  else filter.years.push(y)
  visibleCount.value = 20
}
function showMore() {
  visibleCount.value += 20
}

function pick(qid: string, letter: string) {
  const a = answers[qid] || (answers[qid] = { picked: [], submitted: false })
  const q = examQuestions.find((x) => x.id === qid)!
  if (a.submitted) return
  if (q.type === '多选题') {
    const i = a.picked.indexOf(letter)
    i >= 0 ? a.picked.splice(i, 1) : a.picked.push(letter)
  } else {
    a.picked = [letter]
  }
}

function submit(q: (typeof examQuestions)[number]) {
  const a = answers[q.id] || (answers[q.id] = { picked: [], submitted: false })
  if (a.submitted || !a.picked.length) return
  a.submitted = true
  const correct = recordAnswer(q, a.picked.join(''))
  session.total += 1
  correct ? (session.correct += 1) : (session.wrong += 1)
}

function reset(qid: string) {
  delete answers[qid]
}

function randomQ() {
  const arr = list.value.filter((q) => q.type !== '简答' && q.type !== '综合')
  if (!arr.length) return
  const q = arr[Math.floor(Math.random() * arr.length)]
  const el = document.getElementById('q-' + q.id)
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  if (el) el.classList.add('psy-flash-q')
  setTimeout(() => el?.classList.remove('psy-flash-q'), 1600)
  logStudy({ minutes: 1 })
}

const isWrong = (q: (typeof examQuestions)[number]) => {
  const a = answers[q.id]
  return a?.submitted && !(normalizeAnswer(a.picked.join('')) === normalizeAnswer(q.answer))
}
const isRight = (q: (typeof examQuestions)[number]) => {
  const a = answers[q.id]
  return a?.submitted && normalizeAnswer(a.picked.join('')) === normalizeAnswer(q.answer)
}

const kpName = (id: string) => knowledgePoints.find((k) => k.id === id)?.title || ''

onMounted(() => {
  const focusQ = sessionStorage.getItem('psyAoi:focusQ')
  if (focusQ) {
    sessionStorage.removeItem('psyAoi:focusQ')
    const q = examQuestions.find((x) => x.id === focusQ)
    if (q) {
      filter.years = [q.year]
      setTimeout(() => {
        document.getElementById('q-' + q.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 300)
    }
  }
})
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex between" style="margin-bottom: 10px">
        <strong>筛选题目</strong>
        <div class="psy-flex">
          <span class="psy-tag ok">本次答对 {{ session.correct }}</span>
          <span class="psy-tag danger">答错 {{ session.wrong }}</span>
          <span class="psy-muted">共 {{ session.total }} 题</span>
          <button class="psy-btn accent" @click="randomQ">🎲 随机抽题</button>
        </div>
      </div>

      <div class="psy-flex" style="gap: 6px; margin-bottom: 8px">
        <button v-for="y in years" :key="y" class="psy-chip" :class="{ active: filter.years.includes(y) }" @click="toggleYear(y)">{{ y }}</button>
        <span v-if="!filter.years.length" class="psy-muted">（未选择年份 = 全部）</span>
      </div>
      <div class="psy-flex" style="gap: 6px; margin-bottom: 8px">
        <button class="psy-chip" :class="{ active: filter.subject === '全部' }" @click="filter.subject = '全部'">全部科目</button>
        <button v-for="s in SUBJECT_ORDER" :key="s" class="psy-chip" :class="{ active: filter.subject === s }" @click="filter.subject = s">{{ s }}</button>
      </div>
      <div class="psy-flex" style="gap: 6px; margin-bottom: 8px">
        <button v-for="t in types" :key="t" class="psy-chip accent" :class="{ active: filter.type === t }" @click="filter.type = t">{{ t }}</button>
        <label class="psy-flex" style="cursor: pointer; font-size: 13px; margin-left: 6px">
          <input v-model="filter.wrongOnly" type="checkbox" /> 只看错题
        </label>
      </div>
      <div class="psy-flex" style="gap: 6px">
        <select v-model="filter.kpId" class="psy-select" style="max-width: 300px" aria-label="按考点筛选">
          <option value="">按考点筛选（高频）</option>
          <option v-for="k in kpOptions.slice(0, 40)" :key="k.id" :value="k.id">{{ k.title }}（{{ k.frequency }}次）</option>
        </select>
        <span class="psy-muted">共 {{ list.length }} 题</span>
      </div>
    </div>

    <div v-if="list.length === 0" class="psy-empty">没有符合条件的题目，调整筛选条件或清除“只看错题”</div>

    <div v-for="q in list.slice(0, visibleCount)" :id="'q-' + q.id" :key="q.id" class="psy-card psy-q-card">
      <div class="psy-q-head">
        <span class="psy-tag" :style="{ background: TYPE_COLORS[q.type] + '22', color: TYPE_COLORS[q.type] }">{{ q.type }}</span>
        <span class="psy-tag">{{ q.year }}年 · 第{{ q.number }}题</span>
        <span v-if="q.subject" class="psy-tag sage" :style="{ background: subjectColor(q.subject) + '22', color: subjectColor(q.subject) }">{{ q.subject }}</span>
        <span v-if="q.flag === 'garble'" class="psy-tag warn">OCR 瑕疵</span>
        <span v-if="q.flag === 'noanswer'" class="psy-tag danger">答案待补</span>
        <span v-if="isRight(q)" class="psy-tag ok">✓ 答对</span>
        <span v-if="isWrong(q)" class="psy-tag danger">✗ 答错</span>
        <span class="psy-muted" style="margin-left: auto">{{ q.difficulty ? '难度 ' + q.difficulty + '/5' : '' }}</span>
      </div>

      <div class="psy-q-stem">{{ q.question }}</div>

      <div v-if="q.options && q.options.length" style="margin-bottom: 8px">
        <button
          v-for="opt in q.options"
          :key="opt"
          class="psy-opt"
          :class="{
            selected: (answers[q.id]?.picked || []).includes(opt[0]),
            correct: answers[q.id]?.submitted && q.answer.includes(opt[0]),
            wrong: answers[q.id]?.submitted && (answers[q.id]?.picked || []).includes(opt[0]) && !q.answer.includes(opt[0]),
            disabled: answers[q.id]?.submitted,
          }"
          @click="pick(q.id, opt[0])"
        >
          <span class="letter">{{ opt[0] }}</span>
          <span>{{ opt.slice(2) }}</span>
        </button>
      </div>
      <div v-else-if="q.type !== '简答' && q.type !== '综合'" class="psy-empty" style="padding: 12px">本题选项缺失（OCR 或图片选项）</div>

      <div class="psy-flex" style="justify-content: space-between">
        <button
          v-if="!answers[q.id]?.submitted"
          class="psy-btn primary"
          :disabled="!(answers[q.id]?.picked || []).length"
          @click="submit(q)"
        >提交{{ q.type === '多选题' ? '（可多选）' : '' }}</button>
        <button v-else class="psy-btn" @click="reset(q.id)">重做本题</button>

        <div v-if="q.knowledge_points?.length" class="psy-flex" style="gap: 6px">
          <span class="psy-muted">考点：</span>
          <a
            v-for="k in q.knowledge_points"
            :key="k"
            class="psy-chip"
            :href="'/Aoipsy/knowledge/#kp/' + k"
          >{{ kpName(k) }}</a>
        </div>
      </div>

      <div v-if="answers[q.id]?.submitted">
        <div class="psy-answer-box" :class="isRight(q) ? 'right' : 'wrong'">
          <strong>参考答案：{{ q.answer || '（暂缺）' }}</strong>
          <template v-if="q.answer">　你的答案：{{ answers[q.id].picked.join('') || '未作答' }}</template>
          <span v-if="q.flag === 'noanswer'" style="margin-left: 8px">（答案来自 OCR，待人工校对）</span>
        </div>
        <div v-if="q.explanation" class="psy-answer-box explain"><strong>解析：</strong>{{ q.explanation }}</div>
        <div v-else class="psy-answer-box explain">本题暂无解析，可点击上方考点链接查看知识点详情。</div>
      </div>
    </div>

    <div v-if="list.length > visibleCount" style="text-align: center; margin: 16px 0">
      <button class="psy-btn" @click="showMore">加载更多（{{ list.length - visibleCount }} 题）</button>
    </div>
  </div>
</template>

<style scoped>
.psy-flash-q { animation: psyFlash 1.6s ease; }
@keyframes psyFlash { 0%, 100% { box-shadow: none; } 30% { box-shadow: 0 0 0 3px var(--psy-accent); } }
</style>
