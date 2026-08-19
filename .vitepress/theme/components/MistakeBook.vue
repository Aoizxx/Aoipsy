<script setup lang="ts">
/**
 * 错题本：查看/筛选/重做/移除错题，掌握度统计
 */
import { computed, ref } from 'vue'
import { useData, SUBJECT_ORDER, TYPE_COLORS } from '../composables/useData'
import { useStore, normalizeAnswer } from '../composables/useStore'

const { qById, examQuestions, subjectColor } = useData()
const { state, reviewMistake, removeMistake } = useStore()

const subject = ref('全部')
const showMastered = ref(true)
const picked = ref<Record<string, string[]>>({})
const submitted = ref<Record<string, boolean>>({})

const list = computed(() => {
  let arr = [...state.mistakes].sort((a, b) => b.wrongAt - a.wrongAt)
  if (subject.value !== '全部') {
    arr = arr.filter((m) => {
      const q = qById.value.get(m.qid)
      return q?.subject === subject.value
    })
  }
  if (!showMastered.value) arr = arr.filter((m) => !m.mastered)
  return arr
})

const subjectStats = computed(() =>
  SUBJECT_ORDER.map((s) => {
    const cnt = state.mistakes.filter((m) => qById.value.get(m.qid)?.subject === s && !m.mastered).length
    return { name: s, count: cnt }
  }).filter((x) => x.count > 0),
)

const fullQuestion = (m: (typeof state.mistakes)[number]) => qById.value.get(m.qid) || examQuestions.find((q) => q.id === m.qid)

function pick(qid: string, letter: string) {
  if (submitted.value[qid]) return
  const arr = picked.value[qid] || (picked.value[qid] = [])
  const q = fullQuestion(state.mistakes.find((m) => m.qid === qid)!)
  if (q?.type === '多选题') {
    const i = arr.indexOf(letter)
    i >= 0 ? arr.splice(i, 1) : arr.push(letter)
  } else {
    picked.value[qid] = [letter]
  }
}

function submit(m: (typeof state.mistakes)[number]) {
  const q = fullQuestion(m)
  if (!q || submitted.value[m.qid] || !picked.value[m.qid]?.length) return
  submitted.value[m.qid] = true
  const correct = normalizeAnswer(picked.value[m.qid].join('')) === normalizeAnswer(q.answer)
  reviewMistake(m.qid, correct)
}

function reset(m: (typeof state.mistakes)[number]) {
  submitted.value[m.qid] = false
  picked.value[m.qid] = []
}

function clearAll() {
  if (confirm('确定清空全部错题记录？此操作不可恢复。')) {
    state.mistakes = []
  }
}
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex between">
        <div>
          <strong>错题本</strong>
          <span class="psy-muted" style="margin-left: 8px">未掌握 {{ state.mistakes.filter((m) => !m.mastered).length }} 题 · 已掌握 {{ state.mistakes.filter((m) => m.mastered).length }} 题</span>
        </div>
        <div class="psy-flex">
          <button class="psy-btn" :disabled="!state.mistakes.length" @click="clearAll">清空</button>
        </div>
      </div>
      <div v-if="subjectStats.length" class="psy-flex" style="margin-top: 10px; gap: 6px">
        <span class="psy-muted">未掌握分布：</span>
        <span v-for="s in subjectStats" :key="s.name" class="psy-tag" :style="{ background: subjectColor(s.name) + '22', color: subjectColor(s.name) }">{{ s.name }} {{ s.count }}</span>
      </div>
    </div>

    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex" style="gap: 6px">
        <button class="psy-chip" :class="{ active: subject === '全部' }" @click="subject = '全部'">全部</button>
        <button v-for="s in SUBJECT_ORDER" :key="s" class="psy-chip" :class="{ active: subject === s }" @click="subject = s">{{ s }}</button>
        <span style="flex: 1" />
        <label class="psy-flex" style="cursor: pointer; font-size: 13px">
          <input v-model="showMastered" type="checkbox" /> 显示已掌握
        </label>
      </div>
    </div>

    <div v-if="list.length === 0" class="psy-empty">暂无错题，去 <a href="/Aoipsy/exam/">真题练习</a> 做几道题吧 🎯</div>

    <div v-for="m in list" :key="m.qid" class="psy-card psy-q-card">
      <div class="psy-q-head">
        <span class="psy-tag" :style="{ background: TYPE_COLORS[m.type] + '22', color: TYPE_COLORS[m.type] }">{{ m.type }}</span>
        <span class="psy-tag">{{ m.year }}年 · 第{{ m.number }}题</span>
        <span v-if="fullQuestion(m)?.subject" class="psy-tag sage">{{ fullQuestion(m)?.subject }}</span>
        <span class="psy-tag" :class="m.mastered ? 'ok' : 'danger'">{{ m.mastered ? '✓ 已掌握' : '待复习' }}</span>
        <span class="psy-muted" style="margin-left: auto">错 {{ m.reviewCount + 1 }} 次</span>
      </div>
      <div class="psy-q-stem">{{ m.question }}</div>

      <div v-if="fullQuestion(m)?.options?.length" style="margin-bottom: 8px">
        <button
          v-for="opt in fullQuestion(m)!.options"
          :key="opt"
          class="psy-opt"
          :class="{
            selected: (picked[m.qid] || []).includes(opt[0]),
            correct: submitted[m.qid] && m.answer.includes(opt[0]),
            wrong: submitted[m.qid] && (picked[m.qid] || []).includes(opt[0]) && !m.answer.includes(opt[0]),
            disabled: submitted[m.qid],
          }"
          @click="pick(m.qid, opt[0])"
        >
          <span class="letter">{{ opt[0] }}</span>
          <span>{{ opt.slice(2) }}</span>
        </button>
      </div>

      <div class="psy-flex between">
        <div class="psy-flex">
          <button v-if="!submitted[m.qid]" class="psy-btn primary" :disabled="!picked[m.qid]?.length" @click="submit(m)">重做</button>
          <button v-else class="psy-btn" @click="reset(m)">再来一次</button>
          <button class="psy-btn ghost" @click="removeMistake(m.qid)">🗑 移除</button>
        </div>
        <div class="psy-muted">你的答案：{{ m.yourAnswer || '—' }} · 正确答案：{{ m.answer }}</div>
      </div>

      <div v-if="submitted[m.qid]" class="psy-answer-box" :class="normalizeAnswer(picked[m.qid].join('')) === normalizeAnswer(m.answer) ? 'right' : 'wrong'">
        <strong>{{ normalizeAnswer(picked[m.qid].join('')) === normalizeAnswer(m.answer) ? '✓ 答对了！' : '✗ 仍答错' }}</strong>
        <span style="margin-left: 8px">参考答案：{{ m.answer }}</span>
      </div>
    </div>
  </div>
</template>
