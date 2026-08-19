/**
 * psyAoi · 本地状态管理（localStorage）
 * 统一封装学习进度 / 错题 / 打卡 / 闪卡 / 背诵打卡的读写与响应式状态。
 */
import { reactive, watch } from 'vue'

const PREFIX = 'psyAoi:'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function persist(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* 存储满等异常静默 */
  }
}

/* ---------- 大纲进度：outlineId -> mastered | learning | todo ---------- */
export interface OutlineProgress {
  [id: string]: 'mastered' | 'learning' | 'todo'
}

/* ---------- 错题 ---------- */
export interface Mistake {
  qid: string
  year: number
  number: number
  type: string
  question: string
  yourAnswer: string
  answer: string
  wrongAt: number
  reviewCount: number
  mastered: boolean
}

/* ---------- 打卡与学习记录：date(YYYY-MM-DD) -> 记录 ---------- */
export interface StudyRecord {
  minutes: number
  questions: number
  cards: number
  kps: number
}

/* ---------- 闪卡（简化 SM-2） ---------- */
export interface CardState {
  kpId: string
  due: number // timestamp
  interval: number // 天
  ease: number
  reps: number
  last: number
}

/* ---------- 背诵打卡 ---------- */
export interface RecitationState {
  [recId: string]: number // 最近一次打卡时间戳
}

function todayStr(): string {
  const d = new Date()
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export interface Store {
  outline: OutlineProgress
  mistakes: Mistake[]
  checkin: Record<string, StudyRecord>
  cards: Record<string, CardState>
  recitation: RecitationState
  streak: number
  firstDay: string
  dailyTarget: number
}

export function useStore() {
  return storeImpl
}

/** 模块级单例：页面内多个组件共享同一状态 */
const storeImpl = (() => {
  const state = reactive<Store>({
    outline: load('outline', {}),
    mistakes: load('mistakes', []),
    checkin: load('checkin', {}),
    cards: load('cards', {}),
    recitation: load('recitation', {}),
    streak: load('streak', 0),
    firstDay: load('firstDay', todayStr()),
    dailyTarget: load('dailyTarget', 20),
  })

  watch(
    () => state.outline,
    (v) => persist('outline', v),
    { deep: true },
  )
  watch(
    () => state.mistakes,
    (v) => persist('mistakes', v),
    { deep: true },
  )
  watch(
    () => state.checkin,
    (v) => persist('checkin', v),
    { deep: true },
  )
  watch(
    () => state.cards,
    (v) => persist('cards', v),
    { deep: true },
  )
  watch(
    () => state.recitation,
    (v) => persist('recitation', v),
    { deep: true },
  )
  watch(
    () => state.streak,
    (v) => persist('streak', v),
  )
  watch(
    () => state.firstDay,
    (v) => persist('firstDay', v),
  )
  watch(
    () => state.dailyTarget,
    (v) => persist('dailyTarget', v),
  )

  const today = todayStr()

  /** 记录一次学习活动并更新连续天数 */
  function logStudy(record: Partial<StudyRecord>) {
    const cur = state.checkin[today] || { minutes: 0, questions: 0, cards: 0, kps: 0 }
    Object.assign(cur, {
      minutes: cur.minutes + (record.minutes || 0),
      questions: cur.questions + (record.questions || 0),
      cards: cur.cards + (record.cards || 0),
      kps: cur.kps + (record.kps || 0),
    })
    state.checkin[today] = cur
    // 连续天数：若昨天也有记录则 +1，否则从今天重新计
    const y = new Date()
    y.setDate(y.getDate() - 1)
    const ym = `${y.getMonth() + 1}`.padStart(2, '0')
    const yd = `${y.getDate()}`.padStart(2, '0')
    const yesterday = `${y.getFullYear()}-${ym}-${yd}`
    state.streak = state.checkin[yesterday] ? state.streak + 1 : 1
  }

  /** 记录一次做题（含对错），返回是否正确 */
  function recordAnswer(q: { id: string; year: number; number: number; type: string; question: string; answer: string }, yourAnswer: string): boolean {
    const correct = normalizeAnswer(yourAnswer) === normalizeAnswer(q.answer)
    logStudy({ questions: 1 })
    if (!correct) {
      const existing = state.mistakes.find((m) => m.qid === q.id)
      if (existing) {
        existing.yourAnswer = yourAnswer
        existing.wrongAt = Date.now()
        existing.mastered = false
      } else {
        state.mistakes.unshift({
          qid: q.id,
          year: q.year,
          number: q.number,
          type: q.type,
          question: q.question,
          yourAnswer,
          answer: q.answer,
          wrongAt: Date.now(),
          reviewCount: 0,
          mastered: false,
        })
      }
    }
    return correct
  }

  /** 错题重做：答对则推进掌握度 */
  function reviewMistake(qid: string, correct: boolean) {
    const m = state.mistakes.find((x) => x.qid === qid)
    if (!m) return
    m.reviewCount += 1
    if (correct) m.mastered = true
    else m.mastered = false
  }

  /** 移除错题 */
  function removeMistake(qid: string) {
    state.mistakes = state.mistakes.filter((m) => m.qid !== qid)
  }

  /* ---------- 闪卡：简化 SM-2 ---------- */
  function gradeCard(kpId: string, grade: 'again' | 'hard' | 'easy') {
    const c = state.cards[kpId] || { kpId, due: 0, interval: 0, ease: 2.5, reps: 0, last: 0 }
    const now = Date.now()
    if (grade === 'again') {
      c.interval = 0
      c.reps = 0
    } else if (grade === 'hard') {
      c.interval = Math.max(1, c.interval * 1.2)
      c.ease = Math.max(1.3, c.ease - 0.15)
      c.reps += 1
    } else {
      c.reps += 1
      c.interval = c.interval === 0 ? 1 : Math.round(c.interval * c.ease)
      c.ease = Math.min(3, c.ease + 0.1)
    }
    c.due = now + c.interval * 24 * 3600 * 1000
    c.last = now
    state.cards[kpId] = c
    logStudy({ cards: 1 })
  }

  function dueCards(allKpIds: string[]): CardState[] {
    const now = Date.now()
    return allKpIds
      .map((id) => state.cards[id] || { kpId: id, due: 0, interval: 0, ease: 2.5, reps: 0, last: 0 })
      .filter((c) => c.due <= now)
  }

  /* ---------- 背诵打卡 ---------- */
  function toggleRecitation(recId: string) {
    if (state.recitation[recId]) delete state.recitation[recId]
    else state.recitation[recId] = Date.now()
    logStudy({ kps: 1 })
  }

  /* ---------- 统计 ---------- */
  function daysStudied(): number {
    return Object.keys(state.checkin).length
  }
  function todayRecord(): StudyRecord {
    return state.checkin[today] || { minutes: 0, questions: 0, cards: 0, kps: 0 }
  }
  function lastNDays(n: number): { date: string; record: StudyRecord }[] {
    const out: { date: string; record: StudyRecord }[] = []
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const m = `${d.getMonth() + 1}`.padStart(2, '0')
      const day = `${d.getDate()}`.padStart(2, '0')
      const key = `${d.getFullYear()}-${m}-${day}`
      out.push({ date: key, record: state.checkin[key] || { minutes: 0, questions: 0, cards: 0, kps: 0 } })
    }
    return out
  }

  return {
    state,
    today,
    logStudy,
    recordAnswer,
    reviewMistake,
    removeMistake,
    gradeCard,
    dueCards,
    toggleRecitation,
    daysStudied,
    todayRecord,
    lastNDays,
  }
})()

export function normalizeAnswer(a: string): string {
  return String(a || '')
    .replace(/\s+/g, '')
    .toUpperCase()
    .split('')
    .filter((c) => /[A-D]/.test(c))
    .sort()
    .join('')
}
