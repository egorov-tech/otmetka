/** Правила хода стройки. Функция берёт состояние и возвращает новое либо объясняет отказ. */
export type JointStatus = 'open' | 'welded' | 'repair' | 'accepted'
export interface Joint { id: string; lineId: string; no: number; place: 'shop' | 'field'; status: JointStatus; since: string; welder?: string; remark?: string; repairs: number }
export type Point = [number, number, number]
export interface Line { id: string; title: string; name: string; pipe: string; pressure: number; points: Point[]; test?: { at: string; pressure: number; minutes: number } }
export type Stage = 'made' | 'painted' | 'site' | 'installed' | 'accepted'
export interface Structure { id: string; name: string; title: string; mass: number; stage: Stage; since: string }
export interface Event { id: number; at: string; who: string; object: string; text: string; to: string }
export interface State { seq: number; lines: Line[]; joints: Joint[]; structures: Structure[]; events: Event[] }
export type Party = 'manager' | 'welder' | 'lab' | 'installer'

export const JOINT: Record<JointStatus, string> = { open: 'Не сварен', welded: 'Ждёт контроля', repair: 'Ремонт', accepted: 'Принят' }
export const STAGES: Record<Stage, string> = { made: 'Изготовлено', painted: 'Окрашено', site: 'На площадке', installed: 'Смонтировано', accepted: 'Монтаж принят' }
export const CHAIN: Stage[] = ['made', 'painted', 'site', 'installed', 'accepted']
/** Что нужно сделать на каждой стадии и кто держит изделие. */
export const NEXT: Record<Exclude<Stage, 'accepted'>, { action: string; done: string; holder: string; party: Party }> = {
  made: { action: 'Принять окраску', done: 'окраска принята', holder: 'Участок окраски', party: 'manager' },
  painted: { action: 'Принять на площадке', done: 'приехало на площадку', holder: 'Перевозчик', party: 'installer' },
  site: { action: 'Отметить монтаж', done: 'смонтировано', holder: 'Монтажники', party: 'installer' },
  installed: { action: 'Принять монтаж', done: 'монтаж принят', holder: 'Инженер ГП', party: 'manager' },
}
export const MIN_HOLD = 10

const patch = <T extends { id: string }>(list: T[], id: string, change: Partial<T>) => list.map(x => (x.id === id ? { ...x, ...change } : x))
const log = (s: State, e: Omit<Event, 'id'>): State => ({ ...s, seq: s.seq + 1, events: [{ ...e, id: s.seq }, ...s.events] })
const lineUrl = (id: string) => `/line?i=${id}`
function joint(s: State, id: string): Joint { const j = s.joints.find(x => x.id === id); if (!j) throw new Error('Такого стыка нет'); return j }
export const jointsOf = (s: State, lineId: string) => s.joints.filter(j => j.lineId === lineId).sort((a, b) => a.no - b.no)

/** Монтажный стык открыт, только когда приняты соседние заводские: иначе нечего стыковать. */
export function waitsFor(s: State, j: Joint): Joint[] {
  if (j.place === 'shop' || j.status !== 'open') return []
  return jointsOf(s, j.lineId).filter(n => Math.abs(n.no - j.no) === 1 && n.place === 'shop' && n.status !== 'accepted')
}
export function weld(s: State, id: string, welder: string, at: string): State {
  const j = joint(s, id)
  if (j.status !== 'open' && j.status !== 'repair') throw new Error('Стык уже сварен')
  const wait = waitsFor(s, j)
  if (wait.length) throw new Error(`Сначала примите стык ${wait.map(w => w.no).join(' и ')}`)
  if (!welder.trim()) throw new Error('Укажите клеймо сварщика')
  const fixed = j.status === 'repair'
  return log({ ...s, joints: patch(s.joints, id, { status: 'welded', since: at, welder: welder.trim(), remark: undefined }) }, { at, who: welder.trim(), object: `${j.lineId}, стык ${j.no}`, text: fixed ? 'ремонт выполнен' : 'сварен', to: lineUrl(j.lineId) })
}
export function inspect(s: State, id: string, ok: boolean, remark: string, who: string, at: string): State {
  const j = joint(s, id)
  if (j.status !== 'welded') throw new Error('Этот стык сейчас не на контроле')
  if (!ok && !remark.trim()) throw new Error('Напишите, что нашли, чтобы сварщик знал, что исправить')
  return log({ ...s, joints: patch(s.joints, id, ok ? { status: 'accepted', since: at, remark: undefined } : { status: 'repair', since: at, remark: remark.trim(), repairs: j.repairs + 1 }) }, { at, who, object: `${j.lineId}, стык ${j.no}`, text: ok ? 'принят' : `ремонт: ${remark.trim()}`, to: lineUrl(j.lineId) })
}
export type LineStatus = 'work' | 'ready' | 'tested'
export function lineStatus(s: State, l: Line): LineStatus {
  if (l.test) return 'tested'
  return jointsOf(s, l.id).every(j => j.status === 'accepted') ? 'ready' : 'work'
}
/** Испытание закрывается, если приняты все стыки, а давление и выдержка не ниже нормы. */
export function testLine(s: State, id: string, pressure: number, minutes: number, who: string, at: string): State {
  const l = s.lines.find(x => x.id === id)
  if (!l) throw new Error('Такой линии нет')
  const st = lineStatus(s, l)
  if (st === 'tested') throw new Error('Линия уже испытана')
  if (st === 'work') throw new Error('Не все стыки приняты')
  if (!(pressure >= l.pressure)) throw new Error(`Давление ниже проектного: нужно ${l.pressure.toLocaleString('ru-RU')} МПа`)
  if (!(minutes >= MIN_HOLD)) throw new Error(`Выдержка меньше ${MIN_HOLD} минут`)
  return log({ ...s, lines: patch(s.lines, id, { test: { at, pressure, minutes } }) }, { at, who, object: id, text: `испытана, ${pressure.toLocaleString('ru-RU')} МПа, ${minutes} мин`, to: lineUrl(id) })
}
export function advance(s: State, id: string, who: string, at: string): State {
  const x = s.structures.find(i => i.id === id)
  if (!x) throw new Error('Такой конструкции нет')
  if (x.stage === 'accepted') throw new Error('Монтаж уже принят')
  return log({ ...s, structures: patch(s.structures, id, { stage: CHAIN[CHAIN.indexOf(x.stage) + 1]!, since: at }) }, { at, who, object: `${x.name} ${x.id}`, text: NEXT[x.stage].done, to: `/structures?q=${id}` })
}

export interface Row { id: string; code: string; text: string; holder: string; party: Party; days: number; to: string; bad?: boolean }
export const daysSince = (from: string, today: string) => Math.max(0, Math.round((Date.parse(today.slice(0, 10)) - Date.parse(from.slice(0, 10))) / 864e5))
/** Открытый фронт: только то, что можно делать прямо сейчас, и у кого это стоит. */
export function front(s: State, today: string): Row[] {
  const joints = s.joints.flatMap((j): Row[] => {
    if (j.status === 'accepted' || waitsFor(s, j).length) return []
    const row = { id: j.id, code: `${j.lineId}, стык ${j.no}`, days: daysSince(j.since, today), to: lineUrl(j.lineId) + `&j=${j.no}` }
    if (j.status === 'welded') return [{ ...row, text: 'Ждёт контроля', holder: 'Лаборатория', party: 'lab' }]
    if (j.status === 'repair') return [{ ...row, text: j.remark ?? 'Ремонт', holder: 'Сварщики', party: 'welder', bad: true }]
    return [{ ...row, text: j.place === 'shop' ? 'Сварить в цехе' : 'Сварить на месте', holder: 'Сварщики', party: 'welder' }]
  })
  const lines = s.lines.filter(l => lineStatus(s, l) === 'ready').map((l): Row => ({ id: l.id, code: l.id, text: 'Стыки приняты, можно испытывать', holder: 'Монтажники', party: 'installer', days: Math.min(...jointsOf(s, l.id).map(j => daysSince(j.since, today))), to: lineUrl(l.id) }))
  const steel = s.structures.flatMap((x): Row[] => (x.stage === 'accepted' ? [] : [{ id: x.id, code: `${x.name} ${x.id}`, text: NEXT[x.stage].action, holder: NEXT[x.stage].holder, party: NEXT[x.stage].party, days: daysSince(x.since, today), to: `/structures?q=${x.id}` }]))
  return [...joints, ...lines, ...steel].sort((a, b) => Number(b.bad ?? false) - Number(a.bad ?? false) || b.days - a.days)
}
export function delays(rows: Row[]) {
  const by = new Map<string, Row[]>()
  for (const r of rows) by.set(r.holder, [...(by.get(r.holder) ?? []), r])
  return [...by].map(([holder, l]) => ({ holder, n: l.length, days: Math.round(l.reduce((a, r) => a + r.days, 0) / l.length), max: Math.max(...l.map(r => r.days)) })).sort((a, b) => b.days - a.days)
}

const COS = Math.cos(Math.PI / 6), SIN = 0.5
export const iso = ([x, y, z]: Point): [number, number] => [(x - y) * COS, (x + y) * SIN - z]
/** Точка на трассе: доля длины от начала, чтобы стыки ложились на трубу при любой геометрии. */
export function along(points: Point[], share: number): Point {
  const seg = points.slice(1).map((p, i) => Math.hypot(...p.map((v, k) => v - points[i]![k]!)))
  let rest = seg.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, share))
  for (let i = 0; i < seg.length; i++) {
    if (rest <= seg[i]!) { const t = seg[i] ? rest / seg[i]! : 0; return points[i]!.map((v, k) => v + (points[i + 1]![k]! - v) * t) as Point }
    rest -= seg[i]!
  }
  return points.at(-1)!
}
