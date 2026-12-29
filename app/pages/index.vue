<script setup lang="ts">
import { CHAIN, delays, front, STAGES } from '~/utils/domain'
import { TODAY } from '~/utils/seed'
const { state, role } = useSite()
const title = ref(''), all = ref(false)
const titleOf = (id: string) => state.value.structures.find(x => x.id === id)?.title ?? state.value.lines.find(l => id === l.id || id.startsWith(`${l.id}/`))?.title
const rows = computed(() => front(state.value, TODAY).filter(r => !title.value || titleOf(r.id) === title.value))
const mine = computed(() => role.value === 'manager' ? rows.value : rows.value.filter(r => r.party === role.value))
const shown = computed(() => all.value ? mine.value : mine.value.slice(0, 8))
const stop = computed(() => delays(rows.value))
const steel = computed(() => state.value.structures.filter(x => !title.value || x.title === title.value))
const chain = computed(() => { const total = steel.value.reduce((s, x) => s + x.mass, 0); return [...CHAIN].reverse().map(s => { const l = steel.value.filter(x => x.stage === s), t = l.reduce((a, x) => a + x.mass, 0); return { s, n: l.length, t, pct: t / total * 100 } }) })
const joints = computed(() => { const l = state.value.joints.filter(j => !title.value || titleOf(j.id) === title.value); return { ok: l.filter(j => j.status === 'accepted').length, all: l.length } })
const heading = { manager: 'Фронт работ', welder: 'Фронт сварки', lab: 'Фронт лаборатории', installer: 'Фронт монтажа' }
watch([role, title], () => { all.value = false })
</script>
<template>
  <section class="stack">
    <div class="head"><div><h1>{{ heading[role] }}</h1><p class="muted">Установка подготовки пара, {{ day(TODAY) }}</p></div><label class="field t">Титул<select v-model="title"><option value="">Весь объект</option><option value="211">211, теплообменная</option><option value="305">305, эстакада</option></select></label></div>
    <section class="sheet"><div class="head"><h2>Путь конструкций, тонны</h2><p class="muted small">Стыков принято {{ joints.ok }} из {{ joints.all }}</p></div>
      <div class="track" aria-hidden="true"><i v-for="(c, i) in chain" :key="c.s" :class="`c${i}`" :style="{ width: `${c.pct}%` }" /></div>
      <ul class="legend"><li v-for="(c, i) in chain" :key="c.s"><i :class="`c${i}`" /><NuxtLink :to="`/structures?s=${c.s}`"><b>{{ tons(c.t) }}</b>{{ STAGES[c.s] }}</NuxtLink></li></ul></section>
    <div class="cols"><section class="sheet"><h2>{{ role === 'manager' ? 'Разбирать сейчас' : 'Можно делать сейчас' }}</h2>
      <ol v-if="mine.length" class="rows"><li v-for="r in shown" :key="r.id"><NuxtLink :to="r.to"><span><b>{{ r.code }}</b><small :class="{ err: r.bad }">{{ r.text }}</small></span><span class="who">{{ r.holder }}</span><span class="d" :class="{ err: r.days >= 5 }">{{ r.days ? plural(r.days, 'день', 'дня', 'дней') : 'сегодня' }}</span></NuxtLink></li></ol><p v-else class="empty">Сейчас ничего не ждёт. Новое появится, как только соседи сдадут свою часть.</p>
      <button v-if="mine.length > 8" class="btn ghost sm more" type="button" @click="all = !all">{{ all ? 'Свернуть' : `Показать все ${mine.length}` }}</button></section>
      <section class="sheet"><h2>У кого стоит</h2><p class="muted small">Среднее время без движения</p><ul class="stop"><li v-for="s in stop" :key="s.holder"><span><b>{{ s.holder }}</b><small>{{ plural(s.n, 'позиция', 'позиции', 'позиций') }}, самая долгая {{ s.max }} дн.</small></span><b class="n">{{ s.days }}<small>дн.</small></b></li></ul></section></div>
  </section>
</template>
<style scoped>
.t { width: 230px; } .track { display: flex; gap: 2px; height: 34px; margin: 16px 0 14px; } .track i { min-width: 0; } .track i:first-child { border-radius: 4px 0 0 4px; } .track i:last-child { border-radius: 0 4px 4px 0; } .c0 { background: #b84a28; } .c1 { background: #cf7a5d; } .c2 { background: #e3b5a4; } .c3 { background: #c9cfd1; } .c4 { background: #98a4aa; }
.legend { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; } .legend li { display: flex; gap: 9px; } .legend i { width: 12px; height: 12px; margin-top: 6px; border-radius: 2px; flex: none; } .legend a { text-decoration: none; font-size: 13px; color: var(--muted); } .legend b { display: block; font-size: 17px; }
.cols { display: grid; grid-template-columns: minmax(0, 1.9fr) minmax(280px, 1fr); gap: 16px; align-items: start; } .rows { margin-top: 8px; } .rows a { display: grid; grid-template-columns: minmax(0, 1fr) 150px 76px; gap: 16px; align-items: baseline; padding: 11px 0; text-decoration: none; } .rows li + li, .stop li + li { border-top: 1px solid var(--soft); } .rows a:hover b { text-decoration: underline; text-underline-offset: 3px; } .who { color: var(--muted); } .d { text-align: right; font-weight: 600; white-space: nowrap; } small.err { color: var(--err); } .more { margin-top: 12px; }
.stop { margin-top: 8px; } .stop li { display: flex; justify-content: space-between; gap: 14px; padding: 11px 0; } .n { font-size: 24px; line-height: 1.1; text-align: right; } .n small { font-weight: 400; }
@media (max-width: 900px) { .cols { grid-template-columns: 1fr; } } @media (max-width: 640px) { .t { width: 100%; } .legend { grid-template-columns: 1fr 1fr; } .rows a { grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; } .who { grid-row: 2; font-size: 13px; } .d { grid-row: 1; grid-column: 2; } }
</style>
