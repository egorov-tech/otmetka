import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allowed, assertAllowed } from '../app/utils/access.ts'

test('каждый отмечает свою работу, руководитель любую', () => {
  const all = ['manager', 'welder', 'lab', 'installer'] as const
  for (const role of all) for (const party of all) assert.equal(allowed(role, party), role === 'manager' || role === party)
  assert.throws(() => assertAllowed('welder', 'lab'), /лаборатория/)
})
