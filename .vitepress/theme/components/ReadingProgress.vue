<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const width = ref(0)
let raf = 0

function onScroll() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(() => {
    const doc = document.documentElement
    const max = doc.scrollHeight - doc.clientHeight
    width.value = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0
  })
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  onScroll()
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  cancelAnimationFrame(raf)
})
</script>

<template>
  <div class="psy-reading-progress" :style="{ width: width + '%' }" aria-hidden="true" />
</template>
