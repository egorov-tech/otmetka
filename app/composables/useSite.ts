import type * as d from '~/utils/domain'
import { allowed, assertAllowed, type Party } from '~/utils/access'
import { createSeed, PEOPLE, TODAY } from '~/utils/seed'

export type Role = Party
export const ROLES: Record<Role, string> = { manager: 'Руководитель проекта', welder: 'Сварка', lab: 'Лаборатория', installer: 'Монтаж' }
const KEY = 'otmetka-v1', ROLE_KEY = 'otmetka-role'

const store = createStore<d.State>(() => localStorage, KEY, createSeed, s => Array.isArray(s?.joints))
const data = shallowRef(store.load())
const current = ref<Role>(loadRole(ROLE_KEY, KEY, ROLES, 'manager'))
const toast = ref<{ text: string; error: boolean } | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
if (import.meta.client) window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) data.value = store.load() })

export function useSite() {
  const state = computed(() => data.value)
  const role = computed({ get: () => current.value, set: (r: Role) => { current.value = r; saveRole(ROLE_KEY, r) } })
  const user = computed(() => PEOPLE[role.value])
  function say(text: string, error = false) { toast.value = { text, error }; clearTimeout(timer); timer = setTimeout(() => { toast.value = null }, 4500) }
  /** Единственный вход для изменений: право, свежесть данных, правило. Любое из них может объяснить отказ. */
  function run(party: Party, change: (s: d.State) => d.State, done: string): boolean {
    try {
      assertAllowed(role.value, party)
      if (store.stale()) { data.value = store.load(); throw new Error('Данные изменились в другой вкладке. Мы их обновили, проверьте и повторите') }
      data.value = change(data.value); store.save(data.value); say(done); return true
    }
    catch (e) { say(e instanceof Error ? e.message : 'Не удалось сохранить', true); return false }
  }
  const can = (party: Party) => allowed(role.value, party)
  const now = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`
  function reset() { data.value = createSeed(); store.save(data.value); say('Демо возвращено к началу') }
  return { state, role, user, toast, run, say, can, now, reset }
}
