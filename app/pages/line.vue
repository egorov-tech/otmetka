<script setup lang="ts">
import { daysSince, inspect, JOINT, jointsOf, lineStatus, MIN_HOLD, testLine, waitsFor, weld } from '~/utils/domain'
import { TODAY } from '~/utils/seed'
const route = useRoute()
const { state, run, can, user, now } = useSite()
const line = computed(() => state.value.lines.find(l => l.id === route.query.i))
const joints = computed(() => line.value ? jointsOf(state.value, line.value.id) : [])
const picked = ref(Number(route.query.j) || 0)
const j = computed(() => joints.value.find(x => x.no === picked.value) ?? joints.value.find(x => x.status === 'repair') ?? joints.value.find(x => x.status === 'welded') ?? joints.value.find(x => x.status === 'open') ?? joints.value[0])
const wait = computed(() => j.value ? waitsFor(state.value, j.value) : [])
const status = computed(() => line.value ? lineStatus(state.value, line.value) : 'work')
const stamp = ref('7К'), remark = ref(''), refusing = ref(false), pressure = ref<number | ''>(''), minutes = ref<number | ''>('')
watch(() => j.value?.id, () => { refusing.value = false; remark.value = '' })
const hold = () => { picked.value = j.value!.no }
function doWeld() { const x = j.value!; hold(); run(s => weld(s, x.id, `Клеймо ${stamp.value}`, now()), `Стык ${x.no} ушёл в лабораторию`) }
function doInspect(ok: boolean) { const x = j.value!; hold(); if (run(s => inspect(s, x.id, ok, remark.value, user.value, now()), ok ? `Стык ${x.no} принят` : `Стык ${x.no} вернулся сварщикам`)) { refusing.value = false; remark.value = '' } }
</script>
<template>
  <section v-if="line && j" class="stack">
    <div><p class="small"><NuxtLink to="/lines" class="link">Все линии</NuxtLink></p><h1>{{ line.id }}</h1><p class="muted">{{ line.name }}, труба {{ line.pipe }}, титул {{ line.title }}</p></div>
    <div class="cols"><div class="sheet draw"><IsoLine :line="line" :picked="j.no" @pick="picked = $event" /><ul class="key small muted"><li><i class="a" />принят</li><li><i class="w" />ждёт контроля</li><li><i class="r" />ремонт</li><li><i class="o" />не сварен</li><li><i class="x" />закрыт соседним стыком</li></ul></div>
      <div class="stack"><section class="sheet stack"><div class="head"><h2>Стык {{ j.no }}, {{ j.place === 'shop' ? 'заводской' : 'монтажный' }}</h2></div><p class="now" :class="{ err: j.status === 'repair' }">{{ wait.length ? 'Пока закрыт' : JOINT[j.status] }}<small>{{ wait.length ? `Сначала надо принять стык ${wait.map(w => w.no).join(' и ')}` : j.status === 'accepted' ? day(j.since) : daysSince(j.since, TODAY) ? `${plural(daysSince(j.since, TODAY), 'день', 'дня', 'дней')} без движения` : 'отметка сегодня' }}</small></p>
        <p v-if="j.remark" class="err">{{ j.remark }}</p><p v-if="j.welder || j.repairs" class="small muted"><template v-if="j.welder">{{ j.welder.startsWith('Клеймо') ? j.welder : `Клеймо ${j.welder}` }}</template><template v-if="j.repairs">, ремонтов {{ j.repairs }}</template></p>
        <template v-if="(j.status === 'open' || j.status === 'repair') && !wait.length"><form v-if="can('welder', 'manager')" class="stack" @submit.prevent="doWeld"><label class="field">Клеймо сварщика<select v-model="stamp"><option>7К</option><option>12М</option><option>4Л</option></select></label><button class="btn">{{ j.status === 'repair' ? 'Ремонт выполнен' : 'Стык сварен' }}</button></form><p v-else class="muted">Отметку ставит сварка.</p></template>
        <template v-if="j.status === 'welded'"><template v-if="can('lab', 'manager')"><label v-if="refusing" class="field">Что нашли<input v-model="remark" placeholder="Например, поры, 6 мм" @keydown.enter="doInspect(false)"></label><div class="two"><template v-if="refusing"><button class="btn" type="button" @click="doInspect(false)">Вернуть в ремонт</button><button class="btn ghost" type="button" @click="refusing = false">Назад</button></template><template v-else><button class="btn" type="button" @click="doInspect(true)">Принять</button><button class="btn ghost" type="button" @click="refusing = true">Есть замечание</button></template></div></template><p v-else class="muted">Решение принимает лаборатория.</p></template></section>
        <section class="sheet stack"><h2>Испытание давлением</h2><p v-if="line.test"><b class="done">Испытана {{ day(line.test.at) }}</b><small>{{ line.test.pressure.toLocaleString('ru-RU') }} МПа, выдержка {{ line.test.minutes }} мин</small></p><p v-else-if="status === 'work'" class="muted">Откроется, когда примут все стыки. Осталось {{ joints.filter(x => x.status !== 'accepted').length }}.</p>
          <form v-else-if="can('installer', 'manager')" class="stack" @submit.prevent="run(s => testLine(s, line!.id, Number(pressure), Number(minutes), user, now()), `Линия ${line!.id} испытана`)"><div class="two"><label class="field">Давление, МПа<input v-model="pressure" type="number" step="0.01" inputmode="decimal" required :placeholder="`от ${line.pressure.toLocaleString('ru-RU')}`"></label><label class="field">Выдержка, мин<input v-model="minutes" type="number" inputmode="numeric" required :placeholder="`от ${MIN_HOLD}`"></label></div><button class="btn">Закрыть испытание</button></form><p v-else class="muted">Все стыки приняты. Испытание проводит монтаж.</p></section></div></div>
  </section>
  <section v-else class="sheet stack"><h1>Такой линии нет</h1><p>Проверьте номер или выберите линию в списке.</p><NuxtLink to="/lines" class="btn">Все линии</NuxtLink></section>
</template>
<style scoped>
.cols { display: grid; grid-template-columns: minmax(0, 1.9fr) minmax(300px, 1fr); gap: 16px; align-items: start; } .draw { display: grid; gap: 14px; background-image: linear-gradient(var(--soft) 1px, transparent 1px), linear-gradient(90deg, var(--soft) 1px, transparent 1px); background-size: 32px 32px; background-color: #fff; } .key { display: flex; flex-wrap: wrap; gap: 6px 18px; } .key li { display: flex; align-items: center; gap: 7px; background: #fff; padding: 0 4px; } .key i { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--ink); } .key .a { background: var(--done); border-color: var(--done); } .key .w { background: var(--mark); } .key .r { border: 3px solid var(--err); } .key .x { border: 2px dashed var(--idle); }
.now { font-size: 22px; line-height: 1.3; font-weight: 650; color: var(--ink); } .now.err { color: var(--err); } .now small { font-weight: 400; margin-top: 2px; } .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: end; } .two .btn { padding: 0 10px; } .done { color: var(--done); }
@media (max-width: 900px) { .cols { grid-template-columns: 1fr; } .draw { padding: 10px; } }
</style>
