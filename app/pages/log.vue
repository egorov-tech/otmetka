<script setup lang="ts">
const { state } = useSite()
const q = ref(''), limit = ref(20)
const rows = computed(() => state.value.events.filter(e => !q.value || `${e.object} ${e.who} ${e.text}`.toLowerCase().includes(q.value.trim().toLowerCase())))
</script>
<template><section class="stack"><div class="head"><div><h1>Журнал</h1><p class="muted">Кто, что и когда отметил. Записи не удаляются.</p></div><label class="field">Найти<input v-model="q" type="search" placeholder="Стык, марка, фамилия"></label></div><div class="sheet"><ol v-if="rows.length"><li v-for="e in rows.slice(0, limit)" :key="e.id"><time class="muted">{{ time(e.at) }}</time><span><NuxtLink class="link" :to="e.to">{{ e.object }}</NuxtLink> {{ e.text }}</span><span class="muted">{{ e.who }}</span></li></ol><p v-else class="empty">Ничего не нашлось.</p><button v-if="rows.length > limit" class="btn ghost sm" type="button" @click="limit += 20">Показать ещё</button></div></section></template>
<style scoped>.field { width: 280px; } li { display: grid; grid-template-columns: 160px 1fr 140px; gap: 16px; padding: 11px 0; } li + li { border-top: 1px solid var(--soft); } .btn { margin-top: 12px; } @media (max-width: 640px) { .field { width: 100%; } li { grid-template-columns: 1fr auto; gap: 2px 12px; } li span:nth-child(2) { grid-column: 1 / -1; grid-row: 1; } }</style>
