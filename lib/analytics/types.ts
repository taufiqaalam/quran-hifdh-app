/**
 * types.ts — Recitation Weakness Intelligence types
 *
 * All insights are computed from structured stored data, not an LLM.
 * Each insight includes evidence, confidence, and recommended action.
 */

export type InsightType =
  | 'weak_ayah'              // High lapses, low ease factor
  | 'repeated_lapse'         // Multiple failures on same ayah
  | 'improving_ayah'         // Increasing accuracy trend
  | 'declining_ayah'         // Decreasing accuracy trend
  | 'blind_recall_gap'       // Significant difference between blind and sighted
  | 'inconsistent_revision'  // Irregular review schedule
  | 'high_new_content_load'  // Too many new, not enough review
  | 'strength'               // Consistently strong ayah

export interface EvidencePiece {
  /** Human-readable description of what was observed */
  description: string
  /** Specific ayah references */
  references: { surahId: number; ayahNumber: number }[]
  /** The actual values that support this evidence */
  values?: (string | number)[]
}

export interface Insight {
  id: string
  type: InsightType
  /** Human-readable title */
  title: string
  /** Detailed description with cautious language */
  description: string
  /** Supporting evidence */
  evidence: EvidencePiece[]
  /** Confidence 0-100 */
  confidence: number
  /** Affected ayat */
  affectedAyat: { surahId: number; ayahNumber: number }[]
  /** Date range this insight covers */
  dateRange: { from: string; to: string }
  /** Recommended action */
  recommendedAction: string
  /** When this insight was generated */
  generatedAt: string
}

export interface AnalyticsResult {
  generatedAt: string
  strengths: Insight[]
  weaknesses: Insight[]
  frequentlyMissedWords: { word: string; count: number; ayat: { surahId: number; ayahNumber: number }[] }[]
  weakAyat: { surahId: number; ayahNumber: number; lapses: number; easeFactor: number }[]
  recentImprovement: Insight[]
  recommendedPractice: string[]
  totalAyatAnalysed: number
  totalAttemptsAnalysed: number
}

export const INSIGHT_THRESHOLDS = {
  /** Minimum attempts before generating any insight */
  minAttempts: 3,
  /** Minimum occurrences for repeated patterns */
  minOccurrences: 2,
  /** Minimum confidence to display */
  minConfidence: 30,
  /** Lapses above this = weak */
  weakLapseThreshold: 2,
  /** Ease factor below this = needs attention */
  lowEaseThreshold: 2.0,
  /** Blind recall gap percentage */
  blindGapThreshold: 20,
  /** Days since last review before flagged as inconsistent */
  maxDaysSinceReview: 7,
}
