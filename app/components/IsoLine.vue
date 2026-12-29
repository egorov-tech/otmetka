<script setup lang="ts">
import { along, iso, JOINT, jointsOf, waitsFor, type Line } from '~/utils/domain'
const { line, picked, mini } = defineProps<{ line: Line; picked?: number; mini?: boolean }>()
const emit = defineEmits<{ pick: [no: number] }>()
const { state } = useSite()
const S = 62
const joints = computed(() => jointsOf(state.value, line.id).map((j, i, all) => { const [x, y] = iso(along(line.points, (i + 1) / (all.length + 1))); return { ...j, x: x * S, y: y * S, wait: waitsFor(state.value, j).length > 0 } }))
const pts = computed(() => line.points.map(p => iso(p).map(v => v * S) as [number, number]))
const box = computed(() => { const xs = pts.value.map(p => p[0]), ys = pts.value.map(p => p[1]), m = mini ? 22 : 54; const x = Math.min(...xs) - m, y = Math.min(...ys) - m; return `${x} ${y} ${Math.max(...xs) - x + m} ${Math.max(...ys) - y + m}` })
/** Участок закрашен, когда приняты стыки с обеих его сторон. */
const parts = computed(() => { const n = joints.value.length + 1; return Array.from({ length: n }, (_, i) => { const a = i / n, b = (i + 1) / n; const inner: number[] = []; const seg = line.points.slice(1).map((p, k) => Math.hypot(...p.map((v, q) => v - line.points[k]![q]!))); const total = seg.reduce((s, v) => s + v, 0); let acc = 0; for (const v of seg.slice(0, -1)) { acc += v; const t = acc / total; if (t > a && t < b) inner.push(t) } const path = [a, ...inner, b].map(t => iso(along(line.points, t)).map(v => (v * S).toFixed(1)).join(' ')).join(' L'); const ok = (k: number) => k < 0 || k >= joints.value.length || joints.value[k]!.status === 'accepted'; return { d: `M${path}`, done: ok(i - 1) && ok(i) } }) })
</script>
<template>
  <svg class="iso" :class="{ mini }" :viewBox="box" role="group" :aria-label="`Схема линии ${line.id}`">
    <path v-for="(p, i) in parts" :key="`b${i}`" :d="p.d" class="edge" /><path v-for="(p, i) in parts" :key="i" :d="p.d" class="pipe" :class="{ done: p.done }" />
    <g v-for="j in joints" :key="j.id" :transform="`translate(${j.x} ${j.y})`" :class="['j', j.status, { wait: j.wait, on: picked === j.no }]" :role="mini ? undefined : 'button'" :tabindex="mini ? undefined : 0" :aria-label="mini ? undefined : `Стык ${j.no}: ${j.wait ? 'закрыт' : JOINT[j.status]}`" :aria-pressed="mini ? undefined : picked === j.no" @click="emit('pick', j.no)" @keydown.enter.prevent="emit('pick', j.no)" @keydown.space.prevent="emit('pick', j.no)">
      <circle v-if="!mini" r="26" class="hit" /><circle :r="mini ? 9 : 18" class="dot" /><text v-if="!mini" y="6.5">{{ j.no }}</text>
    </g>
  </svg>
</template>
<style scoped>
.iso { display: block; width: 100%; max-height: 470px; } .mini { height: 100%; max-height: 170px; }
path { fill: none; stroke-linejoin: round; stroke-linecap: butt; } .edge { stroke: #7f8a90; stroke-width: 17; } .pipe { stroke: #e2e5e4; stroke-width: 14; } .pipe.done { stroke: #d98c73; } .mini .edge { stroke-width: 11; } .mini .pipe { stroke-width: 8; }
.j { cursor: pointer; outline: none; } .mini .j { cursor: inherit; } .hit { fill: transparent; } .dot { fill: #fff; stroke: var(--ink); stroke-width: 2.5; } text { text-anchor: middle; font-size: 18px; font-weight: 650; fill: var(--ink); pointer-events: none; }
.accepted .dot { fill: var(--done); stroke: var(--done); } .accepted text { fill: #fff; } .welded .dot { fill: var(--mark); } .repair .dot { fill: #fff; stroke: var(--err); stroke-width: 5; } .repair text { fill: var(--err); } .wait .dot { stroke: var(--idle); stroke-dasharray: 5 4; } .wait text { fill: var(--muted); }
.on .hit, .j:focus-visible .hit { fill: none; stroke: var(--ink); stroke-width: 3; }
/* На телефоне схема мельче, а палец тот же: увеличиваем только стыки. */
@media (max-width: 640px) { .iso:not(.mini) .j > * { transform: scale(1.75); } .iso:not(.mini) { overflow: visible; } }
</style>
