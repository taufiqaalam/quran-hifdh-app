import assert from 'node:assert/strict'
import test from 'node:test'
import { bearerToken, ownerAllowed, quotaStatus, validProgress } from '../lib/security/api-policy.ts'

test('bearer tokens: missing, malformed, oversized, valid', () => {
  for (const input of [null, '', 'Basic abc', 'Bearer', 'Bearer a b', 'Bearer '+ 'x'.repeat(8193)]) assert.equal(bearerToken(input), null)
  assert.equal(bearerToken('Bearer signed-token'), 'signed-token')
  assert.equal(bearerToken('bearer abc'), 'abc')
})
test('ownership: authenticated self only; omitted identity is derived server-side', () => {
  assert.equal(ownerAllowed('alice', undefined), true)
  assert.equal(ownerAllowed('alice', 'alice'), true)
  for (const value of ['bob', '', null, 123, {}]) assert.equal(ownerAllowed('alice', value), false)
  assert.equal(ownerAllowed('', undefined), false)
})
test('quota: fail closed on errors and malformed responses', () => {
  assert.equal(quotaStatus(true, null), 200)
  assert.equal(quotaStatus(false, null), 429)
  for (const value of [null, undefined, 'true', 1, {}, []]) assert.equal(quotaStatus(value, null), 503)
  assert.equal(quotaStatus(true, new Error('database offline')), 503)
})
test('progress: valid boundaries and invalid fields', () => {
  const valid = {surahId: 1, ayahNumber: 1, status: 'learning', accuracy: 100, timesReviewed: 0}
  assert.equal(validProgress(valid), true)
  assert.equal(validProgress({surahId:114,ayahNumber:286}),true)
  for (const bad of [null, [], 'x', {}, {...valid,surahId:115}, {...valid,ayahNumber:0}, {...valid,accuracy:-1}, {...valid,accuracy:101}, {...valid,accuracy:NaN}, {...valid,status:'=malicious'}, {...valid,timesReviewed:-1}, {...valid,accuracy:'100'}]) assert.equal(validProgress(bad), false)
})
test('sessions: bounded numeric values and no malformed objects', () => {
  assert.equal(validProgress({session:{durationMinutes:30,ayatReviewed:15,avgAccuracy:100}}), true)
  for (const session of [null, [], false, 'yes', {durationMinutes:1441}, {ayatReviewed:-1}, {avgAccuracy:101}, {avgAccuracy:'95'}]) assert.equal(validProgress({session}),false)
})
