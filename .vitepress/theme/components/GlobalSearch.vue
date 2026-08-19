<script setup lang="ts">
/**
 * 全局搜索（轻量全文搜索）
 * - 索引：知识点 / 真题题干 / 人物 / 答题模板 / 大纲条目
 * - 快捷键 Ctrl/Cmd + K 唤起
 * - 点击结果跳转到对应模块（知识库/真题/人物/模板/大纲）
 */
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useData } from '../composables/useData'

const { knowledgePoints, examQuestions, figures, answerTemplates, outline, subjects } = useData()

const open = ref(false)
const query = ref('')
const inputEl = ref<HTMLInputElement | null>(null)

interface Hit {
  title: string
  sub: string
  group: string
  to: string
  icon: string
}

const GROUP_ORDER = ['知识点', '真题', '人物', '模板', '大纲']
const GROUP_ICON: Record<string, string> = { 知识点: '📖', 真题: '📝', 人物: '🧠', 模板: '🧩', 大纲: '🗺️' }

const hits = computed<Hit[]>(() => {
  const q = query.value.trim().toLowerCase()
  if (q.length < 1) return []
  const out: Hit[] = []
  const push = (group: string, title: string, sub: string, to: string) =>
    out.push({ group, title, sub, to, icon: GROUP_ICON[group] || '·' })

  for (const kp of knowledgePoints) {
    if (kp.title.toLowerCase().includes(q) || kp.summary.toLowerCase().includes(q)) {
      push('知识点', kp.title, `${kp.subject} · ${kp.chapter}`, `/knowledge/#kp/${kp.id}`)
    }
  }
  for (const qq of examQuestions) {
    if (qq.question && qq.question.toLowerCase().includes(q)) {
      push('真题', `${qq.year}年·${qq.type}·${qq.question.slice(0, 36)}`, qq.subject || '', `/exam/?q=${qq.id}`)
    }
  }
  for (const f of figures) {
    if (f.name.toLowerCase().includes(q) || (f.theories || []).some((t) => t.toLowerCase().includes(q))) {
      push('人物', f.name, `${f.school} · ${(f.theories || []).join(' / ')}`, `/figures/#fig/${f.id}`)
    }
  }
  for (const t of answerTemplates) {
    if (t.name.toLowerCase().includes(q)) {
      push('模板', t.name, `适用于${t.subject || '全部科目'} · ${t.type}`, `/templates/#tpl/${t.id}`)
    }
  }
  for (const o of outline) {
    if (o.title.toLowerCase().includes(q)) {
      push('大纲', o.title, `${o.subject} · ${o.section}`, `/outline/?kw=${encodeURIComponent(o.title)}`)
    }
  }
  // 科目
  for (const s of subjects) {
    if (s.name.toLowerCase().includes(q)) {
      push('知识点', `${s.name}（科目）`, s.description.slice(0, 40), `/knowledge/?subject=${encodeURIComponent(s.name)}`)
    }
  }
  return out
    .sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group))
    .slice(0, 40)
})

const grouped = computed(() => {
  const map = new Map<string, Hit[]>()
  for (const h of hits.value) {
    if (!map.has(h.group)) map.set(h.group, [])
    map.get(h.group)!.push(h)
  }
  return map
})

function openSearch() {
  open.value = true
  nextTick(() => inputEl.value?.focus())
}
function closeSearch() {
  open.value = false
  query.value = ''
}

function onKey(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open.value ? closeSearch() : openSearch()
  } else if (e.key === 'Escape' && open.value) {
    closeSearch()
  }
}

function go(h: Hit) {
  closeSearch()
  if (h.to.startsWith('/exam/?q=')) {
    sessionStorage.setItem('psyAoi:focusQ', h.to.slice(h.to.indexOf('=') + 1))
    window.location.href = '/Aoipsy/exam/'
  } else if (h.to.startsWith('/outline/?kw=')) {
    sessionStorage.setItem('psyAoi:outlineKw', decodeURIComponent(h.to.slice(h.to.indexOf('=') + 1)))
    window.location.href = '/Aoipsy/outline/'
  } else {
    window.location.href = '/psyAoi' + h.to.split('#')[0] + (h.to.includes('#') ? '#' + h.to.split('#')[1] : '')
  }
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="psy-search-wrap">
    <button class="psy-search-trigger" aria-label="搜索（Ctrl+K）" @click="openSearch">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <span class="lbl">搜索</span>
      <kbd>Ctrl K</kbd>
    </button>

    <Teleport to="body">
      <div v-if="open" class="psy-search-overlay" @click.self="closeSearch">
        <div class="psy-search-box" role="dialog" aria-label="全局搜索">
          <div class="psy-search-input">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input ref="inputEl" v-model="query" type="text" placeholder="搜索知识点、真题、人物、模板、大纲…" aria-label="搜索输入" />
            <button class="psy-btn ghost" style="padding: 3px 8px" @click="closeSearch">Esc</button>
          </div>
          <div v-if="!query.trim()" class="psy-empty">输入关键词开始搜索，支持 Ctrl/Cmd + K 唤起</div>
          <div v-else-if="hits.length === 0" class="psy-empty">未找到与「{{ query }}」相关的内容</div>
          <div v-else class="psy-search-results">
            <template v-for="(list, group) in grouped" :key="group">
              <div class="psy-search-group">{{ group }}（{{ list.length }}）</div>
              <a v-for="h in list" :key="h.to + h.title" class="psy-search-item" href="#" @click.prevent="go(h)">
                <div class="t">{{ h.icon }} {{ h.title }}</div>
                <div class="s">{{ h.sub }}</div>
              </a>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
