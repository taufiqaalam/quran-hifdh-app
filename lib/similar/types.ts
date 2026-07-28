/**
 * types.ts — Similar Ayat Trainer types
 *
 * Dataset is versioned and reviewed. Only approved items appear in training.
 * No LLM-generated groupings. All data from verified sources.
 */

export type SimilarityType =
  | 'similar-opening'
  | 'similar-ending'
  | 'shared-phrase'
  | 'same-words-different-order'
  | 'one-word-variation'
  | 'continuation-confusion'
  | 'repeated-passage'

export type ReviewStatus = 'draft' | 'under-review' | 'approved' | 'rejected'

export type TrainMode =
  | 'choose-continuation'
  | 'identify-surah'
  | 'recite-distinguishing-word'
  | 'compare-side-by-side'
  | 'mixed-test'

export interface GroupMember {
  surahNumber: number
  ayahNumber: number
  /** 0-indexed word position for partial highlighting */
  startWordIndex: number
  endWordIndex: number
  /** What makes this member different from others in the group */
  distinguishingNote: string
  /** Whether this specific reference has been verified */
  verified: boolean
}

export interface SimilarityGroup {
  id: string
  title: string
  description: string
  similarityType: SimilarityType
  reviewStatus: ReviewStatus
  reviewerReference: string
  sourceVersion: string
  members: GroupMember[]
  /** Training modes suitable for this group */
  suitableModes: TrainMode[]
  /** Created timestamp */
  createdAt: string
}

export interface SimilarAyahProgress {
  groupId: string
  practisedCount: number
  confusionCount: number
  correctCount: number
  lastPractised: string | null
  nextReview: string | null
  masteryLevel: 'new' | 'learning' | 'familiar' | 'mastered'
}

export const MASTERY_THRESHOLDS = {
  mastered: { minPractised: 5, accuracyThreshold: 90 },
  familiar: { minPractised: 3, accuracyThreshold: 70 },
  learning: { minPractised: 1, accuracyThreshold: 0 },
}

export function similarityTypeLabel(t: SimilarityType): string {
  switch (t) {
    case 'similar-opening': return 'Similar Opening'
    case 'similar-ending': return 'Similar Ending'
    case 'shared-phrase': return 'Shared Phrase'
    case 'same-words-different-order': return 'Same Words, Different Order'
    case 'one-word-variation': return 'One-Word Variation'
    case 'continuation-confusion': return 'Continuation Confusion'
    case 'repeated-passage': return 'Repeated Passage'
  }
}

export function modeLabel(m: TrainMode): string {
  switch (m) {
    case 'choose-continuation': return 'Choose the Correct Continuation'
    case 'identify-surah': return 'Identify the Surah'
    case 'recite-distinguishing-word': return 'Recite the Distinguishing Word'
    case 'compare-side-by-side': return 'Compare Side by Side'
    case 'mixed-test': return 'Mixed Test'
  }
}
