import assert from 'node:assert/strict'
import test from 'node:test'
import { ADVANCED_FEATURES, PRODUCT_FEATURES } from '../lib/product-features.ts'

test('the focused release keeps every core Quran flow enabled', () => {
  assert.equal(PRODUCT_FEATURES.browseQuran, true)
  assert.equal(PRODUCT_FEATURES.reciterAudio, true)
  assert.equal(PRODUCT_FEATURES.recitationStudio, true)
  assert.equal(PRODUCT_FEATURES.noorCompanion, true)
})

test('unfinished advanced modules remain preserved but disabled', () => {
  assert.equal(PRODUCT_FEATURES.guidedLessons, false)
  assert.equal(PRODUCT_FEATURES.smartReview, false)
  assert.equal(PRODUCT_FEATURES.teacherTests, false)
  assert.equal(PRODUCT_FEATURES.detailedProgress, false)
  assert.equal(PRODUCT_FEATURES.weaknessInsights, false)
  assert.equal(PRODUCT_FEATURES.similarAyat, false)
  assert.deepEqual(
    ADVANCED_FEATURES.map(feature => feature.route),
    ['/lesson', '/review', '/test', '/progress', '/insights', '/similar'],
  )
})
