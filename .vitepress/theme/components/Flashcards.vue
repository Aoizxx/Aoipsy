<script setup lang="ts">
/**
 * 闪卡复习：简单/模糊/忘记（简化 SM-2），localStorage 调度，按科目/章节选牌组
 */
import { computed, onMounted, ref } from 'vue'
import { useData, SUBJECT_ORDER } from '../composables/useData'
import { useStore } from '../composables/useStore'

const { knowledgePoints, chapters, subjectColor } = useData()
const { state, gradeCard, dueCards, todayRecord } = useStore()

const subject = ref('全部')
const chapter = ref('全部')
const card = ref<{ kpId: string } | null>(null)
const flipped = ref(false)
const finished = ref(0)

const chaptersOf = computed(() => chapters.filter((c) => c.subject === subject.value).sort((a, b) => a.order - b.order))
const pool = computed(() => {
  let arr = knowledgePoints
  if (subject.value !== '全部') arr = arr.filter((k) => k.subject === subject.value)
  if (chapter.value !== '全部') arr = arr.filter((k) => k.chapter === chapter.value)
  return arr.map((k) => ({ kpId: k.id }))
})

const due = computed(() => {
  const dueMap = new Map(dueCards(pool.value.map((c) => c.kpId)).map((c) => [c.kpId, c]))
  return pool.value.filter((c) => dueMap.has(c.kpId))
})

const kpOf = (id: string) => knowledgePoints.find((k) => k.id === id)

function start() {
  if (!due.value.length) return
  card.value = { kpId: due.value[0].kpId }
  flipped.value = false
  finished.value = 0
}
function flip() {
  flipped.value = true
}
function grade(g: 'again' | 'hard' | 'easy') {
  if (!card.value) return
  gradeCard(card.value.kpId, g)
  finished.value += 1
  const remaining = due.value.filter((c) => c.kpId !== card.value!.kpId)
  if (remaining.length) {
    card.value = { kpId: remaining[0].kpId }
    flipped.value = false
  } else {
    card.value = null
  }
}

const totalDue = computed(() => dueCards(knowledgePoints.map((k) => k.id)).length)

onMounted(() => {
  if (pool.value.length && due.value.length) start()
})
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex between">
        <strong>待复习 {{ due.length }} 张</strong>
        <span class="psy-muted">今日已复习 {{ todayRecord.cards }} 张 · 全部牌组待复习 {{ totalDue }} 张</span>
      </div>
    </div>

    <div class="psy-card" style="margin-bottom: 16px">
      <div class="psy-flex" style="gap: 6px; margin-bottom: 8px">
        <button class="psy-chip" :class="{ active: subject === '全部' }" @click="subject = '全部'">全部科目</button>
        <button v-for="s in SUBJECT_ORDER" :key="s" class="psy-chip" :class="{ active: subject === s }" @click="subject = s">{{ s }}</button>
      </div>
      <div v-if="subject !== '全部'" class="psy-flex" style="gap: 6px; margin-bottom: 8px">
        <button class="psy-chip" :class="{ active: chapter === '全部' }" @click="chapter = '全部'">全部章节</button>
        <button v-for="c in chaptersOf" :key="c.id" class="psy-chip" :class="{ active: chapter === c.name }" @click="chapter = c.name">{{ c.name }}</button>
      </div>
      <div class="psy-flex">
        <button class="psy-btn primary" :disabled="!due.length" @click="start">▶ 开始复习（{{ due.length }}）</button>
        <button class="psy-btn" @click="chapter = '全部'; subject = '全部'; start()">复习全部牌组</button>
        <span v-if="!due.length" class="psy-muted">当前牌组没有到期卡片 🎉</span>
      </div>
    </div>

    <div v-if="card" class="psy-card psy-flashcard" @click="!flipped && flip()">
      <template v-if="!flipped">
        <div class="front">{{ kpOf(card.kpId)?.title }}</div>
        <div class="psy-flex" style="margin-top: 10px; justify-content: center">
          <span class="psy-tag" :style="{ background: subjectColor(kpOf(card.kpId)?.subject || '') + '22', color: subjectColor(kpOf(card.kpId)?.subject || '') }">{{ kpOf(card.kpId)?.subject }}</span>
          <span class="psy-tag sage">{{ kpOf(card.kpId)?.chapter }}</span>
          <span class="psy-stars">{{ '★'.repeat(kpOf(card.kpId)?.importance || 3) }}</span>
        </div>
        <div class="hint">点击卡片查看内容</div>
      </template>
      <template v-else>
        <div class="psy-flex" style="justify-content: center; margin-bottom: 10px">
          <strong style="font-size: 18px">{{ kpOf(card.kpId)?.title }}</strong>
        </div>
        <div class="back-content">{{ kpOf(card.kpId)?.summary }}</div>
        <div v-if="kpOf(card.kpId)?.method" class="psy-muted" style="margin-top: 10px; font-size: 12.5px">考察方式：{{ kpOf(card.kpId)?.method }}</div>
        <div class="psy-flex" style="margin-top: 18px; justify-content: center; gap: 8px" @click.stop>
          <button class="psy-btn" style="border-color: var(--psy-danger); color: var(--psy-danger)" @click="grade('again')">忘记</button>
          <button class="psy-btn" style="border-color: var(--psy-warn); color: var(--psy-warn)" @click="grade('hard')">模糊</button>
          <button class="psy-btn" style="border-color: var(--psy-ok); color: var(--psy-ok)" @click="grade('easy')">简单</button>
        </div>
      </template>
    </div>

    <div v-else-if="finished > 0" class="psy-card" style="text-align: center; padding: 30px">
      <div style="font-size: 32px">🎉</div>
      <p style="font-weight: 700">本轮完成！共复习 {{ finished }} 张</p>
      <p class="psy-muted">间隔复习会按照你的掌握情况自动安排下次到期时间</p>
      <button class="psy-btn primary" @click="start">继续复习</button>
    </div>
    <div v-else class="psy-card" style="text-align: center; padding: 30px">
      <div style="font-size: 32px">🃏</div>
      <p class="psy-muted">选择牌组后点击“开始复习”。简单=延长间隔，模糊=缩短间隔，忘记=立即重学。</p>
    </div>
  </div>
</template>
