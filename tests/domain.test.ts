import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as d from '../app/utils/domain.ts'
import { createSeed, TODAY } from '../app/utils/seed.ts'
const at = `${TODAY}T12:00`
const st = (s: d.State, id: string) => s.joints.find(j => j.id === id)!.status

test('монтажный стык закрыт, пока не принят соседний заводской', () => {
  let s = createSeed()
  assert.throws(() => d.weld(s, 'Т1-104/6', '7К', at), /стык 5/)
  s = d.weld(s, 'Т1-104/5', '7К', at)
  s = d.inspect(s, 'Т1-104/5', true, '', 'Л', at)
  s = d.weld(s, 'Т1-104/6', '7К', at)
  assert.equal(st(s, 'Т1-104/6'), 'welded')
})
test('ремонт требует замечания и увеличивает счётчик', () => {
  let s = createSeed()
  assert.throws(() => d.inspect(s, 'Т1-104/8', false, ' ', 'Л', at), /что нашли/)
  s = d.inspect(s, 'Т1-104/8', false, 'Пора', 'Л', at)
  assert.equal(st(s, 'Т1-104/8'), 'repair')
  assert.equal(s.joints.find(j => j.id === 'Т1-104/8')!.repairs, 1)
  assert.throws(() => d.inspect(s, 'Т1-104/8', true, '', 'Л', at))
})
test('испытание: все стыки, давление и выдержка', () => {
  const s = createSeed()
  assert.throws(() => d.testLine(s, 'Т1-104', 3, 20, 'М', at), /Не все стыки/)
  assert.throws(() => d.testLine(s, 'Т2-087', 1.59, 10, 'М', at), /Давление/)
  assert.throws(() => d.testLine(s, 'Т2-087', 1.6, 9, 'М', at), /Выдержка/)
  assert.throws(() => d.testLine(s, 'Т2-087', Number.NaN, 10, 'М', at))
  const done = d.testLine(s, 'Т2-087', 1.6, 10, 'М', at)
  assert.equal(d.lineStatus(done, done.lines[1]!), 'tested')
  assert.throws(() => d.testLine(done, 'Т2-087', 1.6, 10, 'М', at), /уже испытана/)
})
test('конструкция проходит цепочку до приёмки и дальше не идёт', () => {
  let s = createSeed()
  for (let i = 0; i < 4; i++) s = d.advance(s, 'СВ-08', 'Х', at)
  assert.equal(s.structures.find(x => x.id === 'СВ-08')!.stage, 'accepted')
  assert.throws(() => d.advance(s, 'СВ-08', 'Х', at))
})
test('во фронте нет закрытых и принятых стыков, ремонт первым', () => {
  const s = createSeed(), f = d.front(s, TODAY)
  assert.equal(f[0]!.id, 'Т1-104/5')
  assert.ok(!f.some(r => r.id === 'Т1-104/6'))
  assert.ok(!f.some(r => s.joints.find(j => j.id === r.id)?.status === 'accepted'))
  assert.ok(f.some(r => r.id === 'Т2-087'))
})
test('каждое действие попадает в журнал, номера событий не повторяются', () => {
  const s = createSeed(), n = d.advance(d.weld(s, 'Т1-104/5', '7К', at), 'КМ-16', 'Е', at)
  assert.equal(n.events.length, s.events.length + 2)
  assert.equal(new Set(n.events.map(e => e.id)).size, n.events.length)
})
test('точка на трассе: начало, конец и вершина', () => {
  const p: d.Point[] = [[0, 0, 0], [4, 0, 0], [4, 4, 0]]
  assert.deepEqual(d.along(p, 0), [0, 0, 0]); assert.deepEqual(d.along(p, .5), [4, 0, 0]); assert.deepEqual(d.along(p, 1), [4, 4, 0]); assert.deepEqual(d.along(p, 9), [4, 4, 0])
})
test('стартовые данные: у монтажных принятых и сваренных стыков соседи приняты', () => {
  const s = createSeed()
  for (const j of s.joints.filter(x => x.place === 'field' && x.status !== 'open')) assert.equal(d.waitsFor(s, { ...j, status: 'open' }).length, 0, j.id)
  for (const l of s.lines.filter(x => x.test)) assert.ok(d.jointsOf(s, l.id).every(j => j.status === 'accepted'))
})
test('контроль и испытание пишут в журнал, отказ не пишет ничего', () => {
  const s = createSeed(), n = s.events.length
  assert.match(d.inspect(s, 'Т1-104/8', true, '', 'Л', at).events[0]!.text, /принят/)
  assert.match(d.inspect(s, 'Т1-104/8', false, 'Поры', 'Л', at).events[0]!.text, /ремонт: Поры/)
  assert.match(d.testLine(s, 'Т2-087', 1.6, 10, 'М', at).events[0]!.text, /испытана/)
  assert.throws(() => d.testLine(s, 'Т2-087', 1, 10, 'М', at))
  assert.throws(() => d.inspect(s, 'Т1-104/8', false, '', 'Л', at))
  assert.equal(s.events.length, n)
})
test('ремонты стоят выше остальных, среди ремонтов первым самый давний', () => {
  const s = d.inspect(createSeed(), 'Т1-104/8', false, 'Поры', 'Л', at), f = d.front(s, TODAY)
  assert.deepEqual(f.slice(0, 2).map(r => r.id), ['Т1-104/5', 'Т1-104/8'])
})
