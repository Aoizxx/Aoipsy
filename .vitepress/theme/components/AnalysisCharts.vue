<script setup lang="ts">
/**
 * 命题逻辑分析：ECharts 按需引入
 * 1) 各科目分值占比（大纲理论值 + 近年实测）
 * 2) 2010-2025 题型变化趋势
 * 3) 高频考点排行
 * 4) 各科目题量年度堆叠
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent, TitleComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { useData } from '../composables/useData'

echarts.use([BarChart, LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent, CanvasRenderer])

const { examAnalysis, subjects, subjectColor, site } = useData()
const isDark = ref(false)

const elShare = ref<HTMLElement | null>(null)
const elTypes = ref<HTMLElement | null>(null)
const elFreq = ref<HTMLElement | null>(null)
const elYears = ref<HTMLElement | null>(null)

const charts: echarts.ECharts[] = []

const palette = ['#1f4e6f', '#5f7161', '#7c9082', '#8c7a5c', '#7a5c61', '#5c7a8c', '#8a6e9e']

function textColor() {
  return getComputedStyle(document.documentElement).getPropertyValue('--psy-text-2').trim() || '#5d6672'
}
function axisColor() {
  return getComputedStyle(document.documentElement).getPropertyValue('--psy-border-strong').trim() || '#d6d0c2'
}

const scoreData = computedForScore()
function computedForScore() {
  return subjects.map((s, i) => ({ name: s.name, value: s.score, itemStyle: { color: s.color || palette[i % palette.length] } }))
}

const typeData = () => {
  const years = examAnalysis.years
  return {
    years: years.map((y) => y.year),
    单选: years.map((y) => y.types.单选 || 0),
    多选: years.map((y) => y.types.多选 || 0),
    简答: years.map((y) => y.types.简答 || 0),
    综合: years.map((y) => y.types.综合 || 0),
  }
}

const freqData = () =>
  examAnalysis.highFreq.slice(0, 18).map((h) => ({ name: h.title, value: h.count }))

const yearsSubj = () => {
  const subjectsSet = [...new Set(examAnalysis.years.flatMap((y) => Object.keys(y.subjects)))]
  return {
    subjects: subjectsSet,
    years: examAnalysis.years.map((y) => ({
      year: y.year,
      data: subjectsSet.map((s) => y.subjects[s] || 0),
    })),
  }
}

function renderCharts() {
  const tc = textColor()
  const ac = axisColor()
  const base = { textStyle: { color: tc, fontFamily: 'inherit' } }

  const c1 = echarts.init(elShare.value!)
  c1.setOption({
    ...base,
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: tc } },
    series: [{
      type: 'pie',
      radius: ['42%', '68%'],
      center: ['50%', '46%'],
      itemStyle: { borderRadius: 6, borderColor: 'transparent', borderWidth: 2 },
      label: { color: tc, formatter: '{b}\n{d}%' },
      data: scoreData,
    }],
  })

  const t = typeData()
  const c2 = echarts.init(elTypes.value!)
  c2.setOption({
    ...base,
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: tc } },
    grid: { left: 40, right: 16, top: 34, bottom: 30 },
    xAxis: { type: 'category', data: t.years, axisLabel: { color: tc }, axisLine: { lineStyle: { color: ac } } },
    yAxis: { type: 'value', axisLabel: { color: tc }, splitLine: { lineStyle: { color: ac, opacity: 0.4 } } },
    series: [
      { name: '单选题', type: 'line', smooth: true, data: t.单选, itemStyle: { color: '#1f4e6f' }, areaStyle: { opacity: 0.08 } },
      { name: '多选题', type: 'line', smooth: true, data: t.多选, itemStyle: { color: '#b07a2a' } },
      { name: '简答题', type: 'line', smooth: true, data: t.简答, itemStyle: { color: '#5f7161' } },
      { name: '综合题', type: 'line', smooth: true, data: t.综合, itemStyle: { color: '#b0483a' } },
    ],
  })

  const f = freqData()
  const c3 = echarts.init(elFreq.value!)
  c3.setOption({
    ...base,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 8, right: 36, top: 10, bottom: 24, containLabel: true },
    xAxis: { type: 'value', axisLabel: { color: tc }, splitLine: { lineStyle: { color: ac, opacity: 0.4 } } },
    yAxis: { type: 'category', data: f.map((x) => x.name).reverse(), axisLabel: { color: tc, width: 120, overflow: 'truncate' }, axisLine: { lineStyle: { color: ac } } },
    series: [{
      type: 'bar',
      data: f.map((x) => x.value).reverse(),
      itemStyle: { color: '#5f7161', borderRadius: [0, 5, 5, 0] },
      label: { show: true, position: 'right', color: tc },
    }],
  })

  const ys = yearsSubj()
  const c4 = echarts.init(elYears.value!)
  c4.setOption({
    ...base,
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: tc }, type: 'scroll' },
    grid: { left: 40, right: 16, top: 36, bottom: 30 },
    xAxis: { type: 'category', data: ys.years.map((y) => y.year), axisLabel: { color: tc }, axisLine: { lineStyle: { color: ac } } },
    yAxis: { type: 'value', axisLabel: { color: tc }, splitLine: { lineStyle: { color: ac, opacity: 0.4 } } },
    series: ys.subjects.map((s, i) => ({
      name: s,
      type: 'bar',
      stack: 't',
      itemStyle: { color: subjects.find((x) => x.name === s)?.color || palette[i % palette.length] },
      data: ys.years.map((y) => y.data[i]),
    })),
  })

  charts.push(c1, c2, c3, c4)
}

function checkDark() {
  isDark.value = document.documentElement.classList.contains('dark')
  for (const c of charts) {
    c?.dispose()
  }
  charts.length = 0
  if (elShare.value && elTypes.value && elFreq.value && elYears.value) renderCharts()
}

onMounted(() => {
  checkDark()
  const obs = new MutationObserver(checkDark)
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  window.addEventListener('resize', resize)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  for (const c of charts) c?.dispose()
})
function resize() {
  for (const c of charts) c?.resize()
}
</script>

<template>
  <div>
    <div class="psy-card" style="margin-bottom: 16px">
      <h3 style="margin: 0 0 8px">📊 各科目分值占比</h3>
      <p class="psy-muted" style="margin: 0 0 6px">理论分值：普通心理学约 100 分（含社会心理约 10 分）· 发展与教育约 70 分 · 实验心理学约 60 分 · 统计与测量约 70 分。近年客观题实际题量分布见下图。</p>
      <div ref="elShare" style="height: 320px" aria-label="各科目分值占比饼图" />
    </div>

    <div class="psy-grid cols-2">
      <div class="psy-card">
        <h3 style="margin: 0 0 8px">📈 2010-2025 题型变化趋势</h3>
        <p class="psy-muted" style="margin: 0 0 6px">2025 新大纲调整：单选 60×2、多选 10×4、简答 4×10、综合 4×25。</p>
        <div ref="elTypes" style="height: 300px" aria-label="题型变化趋势折线图" />
      </div>
      <div class="psy-card">
        <h3 style="margin: 0 0 8px">🏆 高频考点排行（Top 18）</h3>
        <p class="psy-muted" style="margin: 0 0 6px">依据 2010-2025 真题答案解析中的“本题主要考查”自动统计。</p>
        <div ref="elFreq" style="height: 300px" aria-label="高频考点排行条形图" />
      </div>
    </div>

    <div class="psy-card" style="margin-top: 16px">
      <h3 style="margin: 0 0 8px">🗂 各科目客观题题量年度分布</h3>
      <p class="psy-muted" style="margin: 0 0 6px">由各年真题（2010-2019 依据答案解析主题、2020-2025 依据完整题干）自动分类。</p>
      <div ref="elYears" style="height: 340px" aria-label="各科目题量年度堆叠柱状图" />
    </div>

    <div class="psy-card" style="margin-top: 16px">
      <h3 style="margin: 0 0 10px">🎯 考官视角 · 命题逻辑总结</h3>
      <div style="font-size: 14px; line-height: 1.9; color: var(--psy-text-2)">
        <p style="margin: 0 0 8px"><strong style="color: var(--psy-primary)">选拔目标</strong>：不是“背书机器”，而是具备学科思维的准研究者 —— 重理解轻死记、重方法轻结论、重整合轻孤立、重应用轻理论。</p>
        <p style="margin: 0 0 8px"><strong style="color: var(--psy-primary)">客观题陷阱</strong>：易混概念辨析（感受性 vs 阈限、信度 vs 效度、正强化 vs 负强化）、理论-人物-实验-结论四件套、数字/公式适用边界、反向提问。</p>
        <p style="margin: 0 0 8px"><strong style="color: var(--psy-primary)">主观题套路</strong>：简答=定义+分点+关键词（踩点给分）；综合题三种固定模式 —— 理论论述、实验设计/分析（几乎必考）、统计/测量计算（几乎必考）。</p>
        <p style="margin: 0"><strong style="color: var(--psy-primary)">趋势</strong>：实验权重隐性增加、统计从“背公式”转向“用方法”、跨科目整合题增多、考官“反押题”（考次热点、经典理论换角度考、材料分析）。</p>
      </div>
    </div>
  </div>
</template>
