import type { Party } from './domain.ts'

export type { Party }
const HOLDER: Record<Party, string> = { manager: 'руководитель проекта', welder: 'сварка', lab: 'лаборатория', installer: 'монтаж' }
/** Каждый отмечает свою работу, руководитель может отметить любую. */
export const allowed = (role: Party, party: Party) => role === party || role === 'manager'
export function assertAllowed(role: Party, party: Party): void {
  if (!allowed(role, party)) throw new Error(`Это отмечает ${HOLDER[party]}`)
}
