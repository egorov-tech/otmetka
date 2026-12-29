<script setup lang="ts">
const { role, user, toast, reset } = useSite()
const route = useRoute()
const items = [{ to: '/', label: 'Фронт' }, { to: '/lines', label: 'Трубопровод' }, { to: '/structures', label: 'Конструкции' }, { to: '/log', label: 'Журнал' }]
const active = (to: string) => route.path.replace(/\/$/, '') === to.replace(/\/$/, '') || (to === '/lines' && route.path.startsWith('/line'))
</script>
<template>
  <div>
    <header><div class="in"><NuxtLink to="/" class="brand"><BrandMark /><b>Отметка</b></NuxtLink><nav aria-label="Разделы"><NuxtLink v-for="i in items" :key="i.to" :to="i.to" :aria-current="active(i.to) ? 'page' : undefined">{{ i.label }}</NuxtLink></nav><label class="field"><select v-model="role" aria-label="Вы смотрите как"><option v-for="(n, r) in ROLES" :key="r" :value="r">{{ n }}</option></select></label></div></header>
    <main><slot /><footer class="small muted"><span>Демо. Объект, компании и люди вымышлены. Сейчас вы работаете как {{ user }}</span><button type="button" @click="reset">Вернуть к началу</button></footer></main>
    <div v-if="toast" class="toast" :class="{ bad: toast.error }" role="status">{{ toast.text }}</div>
  </div>
</template>
<style scoped>
header { position: sticky; top: 0; z-index: 10; background: var(--paper); border-bottom: 1px solid var(--rule); } .in, main { max-width: 1320px; margin: auto; padding-inline: 24px; } .in { display: flex; align-items: center; gap: 28px; min-height: 68px; } .brand { display: flex; align-items: center; gap: 10px; text-decoration: none; font-size: 19px; }
nav { display: flex; gap: 4px; align-self: stretch; margin-right: auto; } nav a { display: flex; align-items: center; padding: 0 12px; text-decoration: none; font-weight: 550; color: var(--muted); border-bottom: 3px solid transparent; border-top: 3px solid transparent; } nav a:hover { color: var(--ink); } nav [aria-current] { color: var(--ink); border-bottom-color: var(--done); } .field { width: 224px; }
main { padding-block: 26px 40px; } footer { margin-top: 28px; display: flex; gap: 8px 20px; flex-wrap: wrap; } footer button { border: 0; background: none; padding: 0; font-weight: 600; text-decoration: underline; cursor: pointer; }
.toast { position: fixed; z-index: 30; left: 50%; bottom: 28px; transform: translateX(-50%); width: max-content; max-width: calc(100vw - 32px); padding: 13px 18px; border-radius: 4px; background: var(--ink); color: #fff; font-weight: 550; } .toast.bad { background: var(--err); }
@media (max-width: 820px) { .in { display: grid; grid-template-columns: 1fr minmax(0, 200px); gap: 0 12px; padding: 10px 14px 0; } .field { width: auto; } nav { grid-row: 2; grid-column: 1 / -1; margin: 4px -4px 0; justify-content: space-between; gap: 0; } nav a { padding: 0 5px; min-height: 44px; font-size: 14px; } main { padding: 18px 14px 32px; } }
@media (max-width: 360px) { nav a { padding: 0 2px; font-size: 13px; } }
</style>
