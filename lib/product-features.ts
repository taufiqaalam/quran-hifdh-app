/**
 * Public release surface.
 *
 * Advanced learning modules remain in the repository so they can be restored
 * and improved later, but they are intentionally not exposed in this focused
 * release.
 */
export const PRODUCT_FEATURES = {
  browseQuran: true,
  reciterAudio: true,
  recitationStudio: true,
  noorCompanion: true,
  guidedLessons: false,
  smartReview: false,
  teacherTests: false,
  detailedProgress: false,
  weaknessInsights: false,
  similarAyat: false,
} as const

export const ADVANCED_FEATURES = [
  { route: '/lesson', name: 'Guided lessons' },
  { route: '/review', name: 'Smart review' },
  { route: '/test', name: 'Teacher-style tests' },
  { route: '/progress', name: 'Detailed progress' },
  { route: '/insights', name: 'Weakness insights' },
  { route: '/similar', name: 'Similar āyāt trainer' },
] as const
