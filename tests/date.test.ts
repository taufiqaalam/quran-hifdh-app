import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addLocalDays,
  calendarDaysBetween,
  localDateString,
} from '../lib/date.ts'

test('formats the device-local calendar date without converting it to UTC', () => {
  const localTime = new Date(2026, 6, 28, 0, 15, 0)
  assert.equal(localDateString(localTime), '2026-07-28')
})

test('adds calendar days safely across month boundaries', () => {
  assert.equal(addLocalDays('2026-07-31', 1), '2026-08-01')
  assert.equal(addLocalDays('2026-03-01', -1), '2026-02-28')
})

test('counts calendar days independently of daylight-saving hour changes', () => {
  assert.equal(calendarDaysBetween('2026-10-03', '2026-10-05'), 2)
  assert.equal(calendarDaysBetween('2026-10-05', '2026-10-03'), -2)
})
