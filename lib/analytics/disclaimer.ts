/**
 * disclaimer.ts — Tajweed Analysis research programme disclaimer text
 *
 * Centralised so wording can be reviewed and approved in one place.
 * Every instance of tajweed-related feedback must reference this.
 */

export const TAJWEED_RESEARCH_DISCLAIMER = {
  title: '🔬 Tajweed Analysis — Research Programme',
  body: `The Tajweed Analysis feature is part of an ongoing research programme. It currently evaluates one rule: madd (elongation) duration. It does not evaluate ghunnah, qalqalah, idgham, ikhfa, iqlab, or makharij (articulation points). All feedback is automated assistance and must be verified with a qualified Quran teacher. Do not use this as a substitute for human instruction.`,

  /** Shorter version for inline display */
  short: `This is automated assistance — not a substitute for a qualified Quran teacher.`,

  /** Used when no issue is detected */
  noIssueDetected: `The system did not detect a supported issue in this attempt.`,

  /** Per-rule wording */
  supportedRules: `This system currently checks: madd duration. It does not check: ghunnah, qalqalah, idgham, ikhfa, iqlab, or makharij.`,

  /** Link to the full research design document */
  researchDocPath: '/TAJWEED_RESEARCH_DESIGN.md',

  /** When did we last update this disclaimer */
  version: '1.0.0',
  lastUpdated: '2026-07-27',
}
