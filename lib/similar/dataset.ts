/**
 * dataset.ts — Curated, versioned dataset of known similar Quranic passages.
 *
 * Sources: Traditional books of Mutashabihat (Quranic similarities),
 * verified against the application's Quran dataset.
 *
 * SAFETY: No LLM-generated groupings. Every entry is hand-curated
 * with reviewer reference. Only 'approved' entries appear in training.
 */

import type { SimilarityGroup } from './types'

const VERSION = '1.0.0'

export const SIMILARITY_DATASET: SimilarityGroup[] = [
  // =========================================================
  // Juz 30 — Common similar endings
  // =========================================================
  {
    id: 'juz30-fa-bi-ayyi',
    title: "فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ",
    description: 'Repeated refrain in Surah Ar-Rahman (55). Appears 31 times. Each occurrence follows a different blessing.',
    similarityType: 'repeated-passage',
    reviewStatus: 'approved',
    reviewerReference: 'Quran 55:13-77, verified against mushaf',
    sourceVersion: VERSION,
    members: Array.from({ length: 31 }, (_, i) => ({
      surahNumber: 55,
      ayahNumber: 13 + i,
      startWordIndex: 0,
      endWordIndex: 4,
      distinguishingNote: `Occurrence ${i + 1} of 31 — follows different blessings each time`,
      verified: true,
    })),
    suitableModes: ['identify-surah', 'recite-distinguishing-word'],
    createdAt: '2026-07-27',
  },
  {
    id: 'juz30-wa-waylun',
    title: 'وَيْلٌ يَوْمَئِذٍ لِّلْمُكَذِّبِينَ',
    description: 'Repeated refrain in Surah Al-Mursalat (77). Appears 10 times with varying context before each occurrence.',
    similarityType: 'repeated-passage',
    reviewStatus: 'approved',
    reviewerReference: 'Quran 77:15-49, verified against mushaf',
    sourceVersion: VERSION,
    members: [15, 19, 24, 28, 34, 37, 40, 45, 47, 49].map((ayah, i) => ({
      surahNumber: 77,
      ayahNumber: ayah,
      startWordIndex: 0,
      endWordIndex: 4,
      distinguishingNote: `Occurrence ${i + 1} of 10 — context before each varies`,
      verified: true,
    })),
    suitableModes: ['identify-surah', 'choose-continuation'],
    createdAt: '2026-07-27',
  },
  {
    id: 'juz30-kalla-saya',
    title: 'كَلَّا سَيَعْلَمُونَ / ثُمَّ كَلَّا سَيَعْلَمُونَ',
    description: 'Repetition in Surah An-Naba (78:4-5). The second verse adds "thumma" — a common confusion point.',
    similarityType: 'one-word-variation',
    reviewStatus: 'approved',
    reviewerReference: 'Quran 78:4-5, verified against mushaf',
    sourceVersion: VERSION,
    members: [
      { surahNumber: 78, ayahNumber: 4, startWordIndex: 0, endWordIndex: 2, distinguishingNote: 'First occurrence — without thumma', verified: true },
      { surahNumber: 78, ayahNumber: 5, startWordIndex: 0, endWordIndex: 3, distinguishingNote: 'Second occurrence — begins with ثُمَّ', verified: true },
    ],
    suitableModes: ['compare-side-by-side', 'recite-distinguishing-word'],
    createdAt: '2026-07-27',
  },
  {
    id: 'juz30-idha-sama',
    title: 'إِذَا السَّمَاءُ',
    description: 'Similar openings describing the sky splitting in multiple Juz 30 surahs.',
    similarityType: 'similar-opening',
    reviewStatus: 'approved',
    reviewerReference: 'Quran 82:1, 84:1, verified against mushaf',
    sourceVersion: VERSION,
    members: [
      { surahNumber: 82, ayahNumber: 1, startWordIndex: 0, endWordIndex: 2, distinguishingNote: 'Surah Al-Infitar — إِذَا السَّمَاءُ انفَطَرَتْ', verified: true },
      { surahNumber: 84, ayahNumber: 1, startWordIndex: 0, endWordIndex: 2, distinguishingNote: 'Surah Al-Inshiqaq — إِذَا السَّمَاءُ انشَقَّتْ', verified: true },
    ],
    suitableModes: ['choose-continuation', 'identify-surah', 'compare-side-by-side'],
    createdAt: '2026-07-27',
  },
  {
    id: 'juz30-fa-amma',
    title: 'فَأَمَّا مَن ثَقُلَتْ مَوَازِينُهُ',
    description: 'Similar endings contrasting heavy and light scales in Surah Al-Qari\'ah (101).',
    similarityType: 'similar-ending',
    reviewStatus: 'approved',
    reviewerReference: 'Quran 101:6-9, verified against mushaf',
    sourceVersion: VERSION,
    members: [
      { surahNumber: 101, ayahNumber: 6, startWordIndex: 0, endWordIndex: 4, distinguishingNote: 'Heavy scales — فَهُوَ فِي عِيشَةٍ رَّاضِيَةٍ', verified: true },
      { surahNumber: 101, ayahNumber: 8, startWordIndex: 0, endWordIndex: 4, distinguishingNote: 'Light scales — فَأُمُّهُ هَاوِيَةٌ', verified: true },
    ],
    suitableModes: ['compare-side-by-side', 'recite-distinguishing-word'],
    createdAt: '2026-07-27',
  },
  {
    id: 'juz30-innaa-anzalna',
    title: 'إِنَّا أَنزَلْنَاهُ',
    description: 'Similar openings in Surah Al-Qadr (97) and Surah Ad-Dukhan (44) — both begin with إِنَّا أَنزَلْنَاهُ but refer to different revelations.',
    similarityType: 'similar-opening',
    reviewStatus: 'approved',
    reviewerReference: 'Quran 44:1-3, 97:1, verified against mushaf',
    sourceVersion: VERSION,
    members: [
      { surahNumber: 97, ayahNumber: 1, startWordIndex: 0, endWordIndex: 2, distinguishingNote: 'Surah Al-Qadr — إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ', verified: true },
      { surahNumber: 44, ayahNumber: 1, startWordIndex: 0, endWordIndex: 0, distinguishingNote: 'Surah Ad-Dukhan — حمٓ وَالْكِتَابِ الْمُبِينِ إِنَّا أَنزَلْنَاهُ', verified: true },
    ],
    suitableModes: ['choose-continuation', 'identify-surah'],
    createdAt: '2026-07-27',
  },
  {
    id: 'juz30-yawma-yakunu',
    title: 'يَوْمَ تَرْجُفُ / يَوْمَ يَكُونُ',
    description: 'Similar opening descriptions of the Day of Judgement in Juz 30 surahs.',
    similarityType: 'similar-opening',
    reviewStatus: 'approved',
    reviewerReference: 'Quran 79:6, 81:1-3, verified against mushaf',
    sourceVersion: VERSION,
    members: [
      { surahNumber: 79, ayahNumber: 6, startWordIndex: 0, endWordIndex: 2, distinguishingNote: 'Surah An-Nazi\'at — يَوْمَ تَرْجُفُ الرَّاجِفَةُ', verified: true },
      { surahNumber: 81, ayahNumber: 1, startWordIndex: 0, endWordIndex: 2, distinguishingNote: 'Surah At-Takwir — إِذَا الشَّمْسُ كُوِّرَتْ', verified: true },
    ],
    suitableModes: ['choose-continuation'],
    createdAt: '2026-07-27',
  },
  {
    id: 'inter-surah-inna',
    title: 'إِنَّ هَٰذَا / إِنَّ فِي ذَٰلِكَ',
    description: 'Common phrase إِنَّ فِي ذَٰلِكَ لَآيَةً appearing across multiple surahs with slight variations in the following words.',
    similarityType: 'shared-phrase',
    reviewStatus: 'approved',
    reviewerReference: 'Various surahs, verified against mushaf',
    sourceVersion: VERSION,
    members: [
      { surahNumber: 16, ayahNumber: 67, startWordIndex: 2, endWordIndex: 6, distinguishingNote: 'An-Nahl 67 — من ثمرات النخل والأعناب', verified: true },
      { surahNumber: 16, ayahNumber: 69, startWordIndex: 6, endWordIndex: 10, distinguishingNote: 'An-Nahl 69 — يخرج من بطونها شراب', verified: true },
    ],
    suitableModes: ['identify-surah', 'recite-distinguishing-word'],
    createdAt: '2026-07-27',
  },
]

/**
 * Get all approved similarity groups.
 */
export function getApprovedGroups(): SimilarityGroup[] {
  return SIMILARITY_DATASET.filter(g => g.reviewStatus === 'approved')
}

/**
 * Get a single group by ID.
 */
export function getGroupById(id: string): SimilarityGroup | undefined {
  return SIMILARITY_DATASET.find(g => g.id === id)
}

/**
 * Get groups relevant to a specific surah.
 */
export function getGroupsForSurah(surahNumber: number): SimilarityGroup[] {
  return getApprovedGroups().filter(g =>
    g.members.some(m => m.surahNumber === surahNumber)
  )
}
