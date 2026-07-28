import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

const projectRoot = process.cwd()
const sourcePath = path.join(projectRoot, 'public', 'quran.json')
const outputRoot = path.join(projectRoot, 'public', 'quran')
const surahOutputRoot = path.join(outputRoot, 'surahs')

const editions = {
  arabic: {
    identifier: 'quran-uthmani',
    label: 'Uthmani Arabic',
    provider: 'Al Quran Cloud',
    url: 'https://api.alquran.cloud/v1/quran/quran-uthmani',
  },
  transliteration: {
    identifier: 'en.transliteration',
    label: 'English Transliteration',
    provider: 'Al Quran Cloud',
    url: 'https://api.alquran.cloud/v1/quran/en.transliteration',
  },
  translation: {
    identifier: 'en.sahih',
    label: 'Saheeh International',
    provider: 'Al Quran Cloud',
    url: 'https://api.alquran.cloud/v1/quran/en.sahih',
  },
}

async function fetchEdition(url) {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`)
  }

  const payload = await response.json()
  if (payload.code !== 200 || !payload.data?.surahs) {
    throw new Error(`Unexpected Quran API response from ${url}`)
  }

  return payload.data
}

function assertAligned(arabicSurahs, supplementalSurahs, label) {
  if (arabicSurahs.length !== 114 || supplementalSurahs.length !== 114) {
    throw new Error(`${label} does not contain exactly 114 surahs`)
  }

  for (let index = 0; index < arabicSurahs.length; index += 1) {
    const arabic = arabicSurahs[index]
    const supplemental = supplementalSurahs[index]

    if (
      arabic.number !== supplemental.number ||
      arabic.ayahs.length !== supplemental.ayahs.length
    ) {
      throw new Error(`${label} is not aligned at Surah ${arabic.number}`)
    }

    arabic.ayahs.forEach((ayah, ayahIndex) => {
      if (ayah.numberInSurah !== supplemental.ayahs[ayahIndex]?.numberInSurah) {
        throw new Error(
          `${label} is not aligned at ${arabic.number}:${ayah.numberInSurah}`,
        )
      }
    })
  }
}

const sourcePayload = JSON.parse(await readFile(sourcePath, 'utf8'))
const arabicSurahs = sourcePayload.data?.surahs

if (!Array.isArray(arabicSurahs)) {
  throw new Error('public/quran.json does not contain data.surahs')
}

const [transliterationData, translationData] = await Promise.all([
  fetchEdition(editions.transliteration.url),
  fetchEdition(editions.translation.url),
])

assertAligned(arabicSurahs, transliterationData.surahs, 'English transliteration')
assertAligned(arabicSurahs, translationData.surahs, 'Saheeh International translation')

await mkdir(surahOutputRoot, { recursive: true })

const metadata = []

for (let index = 0; index < arabicSurahs.length; index += 1) {
  const arabic = arabicSurahs[index]
  const transliteration = transliterationData.surahs[index]
  const translation = translationData.surahs[index]

  const enrichedSurah = {
    id: arabic.number,
    nameAr: arabic.name,
    nameEn: arabic.englishName,
    nameTrans: arabic.englishNameTranslation,
    revelationType: arabic.revelationType === 'Meccan' ? 'Meccan' : 'Medinan',
    ayahCount: arabic.ayahs.length,
    pageStart: arabic.ayahs[0]?.page ?? 1,
    pageEnd: arabic.ayahs.at(-1)?.page ?? 1,
    ayat: arabic.ayahs.map((ayah, ayahIndex) => ({
      id: ayah.number,
      surahId: arabic.number,
      ayahNumber: ayah.numberInSurah,
      textAr: ayah.text,
      textEn: translation.ayahs[ayahIndex].text,
      textTransliteration: transliteration.ayahs[ayahIndex].text,
      juz: ayah.juz,
      page: ayah.page,
    })),
  }

  metadata.push({
    id: enrichedSurah.id,
    nameAr: enrichedSurah.nameAr,
    nameEn: enrichedSurah.nameEn,
    nameTrans: enrichedSurah.nameTrans,
    revelationType: enrichedSurah.revelationType,
    ayahCount: enrichedSurah.ayahCount,
    pageStart: enrichedSurah.pageStart,
    pageEnd: enrichedSurah.pageEnd,
  })

  const targetPath = path.join(surahOutputRoot, `${arabic.number}.json`)
  const temporaryPath = `${targetPath}.tmp`
  await writeFile(temporaryPath, `${JSON.stringify(enrichedSurah)}\n`, 'utf8')
  await rename(temporaryPath, targetPath)
}

await writeFile(
  path.join(outputRoot, 'meta.json'),
  `${JSON.stringify({ surahs: metadata })}\n`,
  'utf8',
)

await writeFile(
  path.join(outputRoot, 'sources.json'),
  `${JSON.stringify({
    generatedAt: new Date().toISOString(),
    provider: 'Al Quran Cloud',
    providerUrl: 'https://alquran.cloud/api',
    editions,
    notice:
      'Transliteration is a reading aid and is not a substitute for learning Quranic Arabic or studying with a qualified teacher.',
  }, null, 2)}\n`,
  'utf8',
)

console.log('Generated metadata and 114 validated, enriched surah files.')
