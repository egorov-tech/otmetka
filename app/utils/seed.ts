import type { Event, Joint, JointStatus, Line, Party, Point, Stage, State, Structure } from './domain.ts'
/** Объект, компании, люди и клейма вымышлены. Дата закреплена, чтобы демо не старело. */
export const TODAY = '2026-12-29'
export const PEOPLE: Record<Party, string> = { manager: 'Ершов Д.', welder: 'Клеймо 7К', lab: 'Зимина А.', installer: 'Бажов П.' }
const clock = (n: number) => `${String(8 + (n * 7) % 9).padStart(2, '0')}:${String((n * 23) % 60).padStart(2, '0')}`
const ago = (d: number, t = '16:40') => `${new Date(Date.parse(`${TODAY}T00:00:00Z`) - d * 864e5).toISOString().slice(0, 10)}T${t}`
const A: JointStatus = 'accepted', W: JointStatus = 'welded', R: JointStatus = 'repair', O: JointStatus = 'open'

const LINES: { id: string; title: string; name: string; pipe: string; pressure: number; points: Point[]; joints: [JointStatus, number][]; field: number[]; remark?: string; tested?: number }[] = [
  { id: 'Т1-104', title: '211', name: 'Подача пара к теплообменнику', pipe: '159×6', pressure: 2.4, points: [[0, 0, 0], [4, 0, 0], [4, 0, 2.6], [4, -5, 2.6], [8, -5, 2.6], [8, -5, .6]], joints: [[A, 12], [A, 11], [A, 9], [A, 8], [R, 3], [O, 6], [A, 7], [W, 5], [O, 4]], field: [3, 6, 9], remark: 'Непровар корня, 14 мм' },
  { id: 'Т2-087', title: '211', name: 'Возврат конденсата', pipe: '89×5', pressure: 1.6, points: [[0, 0, 2], [5, 0, 2], [5, -4, 2], [5, -4, 0], [9, -4, 0]], joints: [[A, 14], [A, 13], [A, 12], [A, 6], [A, 5], [A, 2]], field: [3, 6] },
  { id: 'В1-032', title: '305', name: 'Оборотная вода, подающая', pipe: '219×8', pressure: 1.0, points: [[0, 0, 0], [0, -5, 0], [0, -5, 2.4], [6, -5, 2.4], [6, -9, 2.4]], joints: [[A, 10], [W, 1], [O, 8], [W, 2], [O, 7], [O, 7], [O, 7]], field: [3, 6] },
  { id: 'К3-011', title: '305', name: 'Сжатый воздух, гребёнка', pipe: '57×4', pressure: 1.2, points: [[0, 0, 1], [7, 0, 1], [7, -3, 1], [7, -3, 3]], joints: [[A, 20], [A, 20], [A, 19], [A, 18], [A, 17]], field: [2, 4], tested: 9 },
]
const STEEL: [string, string, string, number, Stage, number][] = [
  ['КМ-14', 'Колонна', '211', 3.2, 'accepted', 11], ['КМ-15', 'Колонна', '211', 3.2, 'accepted', 10], ['КМ-16', 'Колонна', '211', 3.2, 'installed', 6], ['БМ-41', 'Балка', '211', 1.8, 'installed', 4], ['БМ-42', 'Балка', '211', 1.8, 'site', 8], ['БМ-43', 'Балка', '211', 1.8, 'site', 3], ['СВ-07', 'Связь', '211', 0.6, 'painted', 2], ['СВ-08', 'Связь', '211', 0.6, 'made', 5],
  ['ОП-21', 'Опора эстакады', '305', 2.4, 'accepted', 9], ['ОП-22', 'Опора эстакады', '305', 2.4, 'site', 2], ['ОП-23', 'Опора эстакады', '305', 2.4, 'painted', 1], ['ФМ-02', 'Ферма', '305', 4.7, 'made', 9], ['ФМ-03', 'Ферма', '305', 4.7, 'made', 3], ['ПЛ-11', 'Площадка', '305', 1.1, 'made', 1],
]
export function createSeed(): State {
  const joints: Joint[] = LINES.flatMap((l, k) => l.joints.map(([status, d], i): Joint => ({ id: `${l.id}/${i + 1}`, lineId: l.id, no: i + 1, place: l.field.includes(i + 1) ? 'field' : 'shop', status, since: ago(d, clock(k * 5 + i + 1)), repairs: status === R ? 1 : 0, ...(status !== O ? { welder: ['7К', '12М', '4Л'][(i + l.joints.length) % 3] } : {}), ...(status === R ? { remark: l.remark } : {}) })))
  const lines: Line[] = LINES.map(({ id, title, name, pipe, pressure, points, tested }) => ({ id, title, name, pipe, pressure, points, ...(tested ? { test: { at: ago(tested), pressure: pressure + .1, minutes: 12 } } : {}) }))
  const structures: Structure[] = STEEL.map(([id, name, title, mass, stage, d], i) => ({ id, name, title, mass, stage, since: ago(d, clock(i + 3)) }))
  const text: Record<Stage, string> = { made: 'изготовлено', painted: 'окраска принята', site: 'приехало на площадку', installed: 'смонтировано', accepted: 'монтаж принят' }
  const raw: Omit<Event, 'id'>[] = [
    ...joints.filter(j => j.status !== O).map(j => ({ at: j.since, who: j.status === W ? `Клеймо ${j.welder}` : PEOPLE.lab, object: `${j.lineId}, стык ${j.no}`, text: j.status === W ? 'сварен' : j.status === R ? `ремонт: ${j.remark}` : 'принят', to: `/line?i=${j.lineId}` })),
    ...structures.map(x => ({ at: x.since, who: x.stage === 'made' ? 'Завод' : x.stage === 'site' || x.stage === 'installed' ? PEOPLE.installer : PEOPLE.manager, object: `${x.name} ${x.id}`, text: text[x.stage], to: `/structures?q=${x.id}` })),
    ...lines.filter(l => l.test).map(l => ({ at: l.test!.at, who: PEOPLE.installer, object: l.id, text: `испытана, ${l.test!.pressure.toLocaleString('ru-RU')} МПа, ${l.test!.minutes} мин`, to: `/line?i=${l.id}` })),
  ]
  const events = raw.sort((a, b) => a.at.localeCompare(b.at)).map((e, i) => ({ ...e, id: i + 1 })).reverse()
  return { seq: 500, lines, joints, structures, events }
}
