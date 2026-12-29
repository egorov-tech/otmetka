<script setup lang="ts">
import { jointsOf, lineStatus } from '~/utils/domain'
const { state } = useSite()
const rows = computed(() => state.value.lines.map(l => { const j = jointsOf(state.value, l.id); return { l, s: lineStatus(state.value, l), ok: j.filter(x => x.status === 'accepted').length, all: j.length, repair: j.filter(x => x.status === 'repair').length } }))
const label = { work: 'В работе', ready: 'Можно испытывать', tested: 'Испытана' }
</script>
<template><section class="stack"><div><h1>Трубопровод</h1><p class="muted">Закрашены участки, где приняты стыки с обеих сторон</p></div><ul class="grid"><li v-for="r in rows" :key="r.l.id"><NuxtLink :to="`/line?i=${r.l.id}`" class="sheet card"><div class="head"><h2>{{ r.l.id }}</h2><b :class="r.s">{{ label[r.s] }}</b></div><p class="muted small">{{ r.l.name }}, труба {{ r.l.pipe }}, титул {{ r.l.title }}</p><div class="pic"><IsoLine :line="r.l" mini /></div><p>Принято {{ r.ok }} из {{ r.all }}<span v-if="r.repair" class="err">, в ремонте {{ r.repair }}</span></p></NuxtLink></li></ul></section></template>
<style scoped>.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 430px), 1fr)); gap: 16px; } .card { display: grid; gap: 8px; text-decoration: none; transition: border-color 150ms; } .card:hover { border-color: var(--ink); } .pic { height: 170px; display: grid; place-items: center; } b.ready, b.tested { color: var(--done); } b.work { color: var(--muted); }</style>
