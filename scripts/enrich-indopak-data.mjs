import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const API_URL = 'https://api.quran.com/api/v4/quran/verses/indopak'
const SURAH_DIRECTORY = resolve('public/quran/surahs')

const response = await fetch(API_URL, {
  headers: {
    Accept: 'application/json',
    'User-Agent': 'Quran-Hifdh-App/1.0',
  },
})

if (!response.ok) {
  throw new Error(`Unable to fetch Indo-Pak Quran text (${response.status})`)
}

const payload = await response.json()
if (!Array.isArray(payload.verses) || payload.verses.length !== 6236) {
  throw new Error(`Expected 6236 Indo-Pak verses, received ${payload.verses?.length ?? 0}`)
}

const versesByKey = new Map(
  payload.verses.map((verse) => [verse.verse_key, verse.text_indopak]),
)

for (let surahId = 1; surahId <= 114; surahId += 1) {
  const filePath = resolve(SURAH_DIRECTORY, `${surahId}.json`)
  const surah = JSON.parse(await readFile(filePath, 'utf8'))

  surah.ayat = surah.ayat.map((ayah) => {
    const key = `${surahId}:${ayah.ayahNumber}`
    const textIndopak = versesByKey.get(key)
    if (!textIndopak) throw new Error(`Missing Indo-Pak text for ${key}`)
    return { ...ayah, textIndopak }
  })

  await writeFile(filePath, `${JSON.stringify(surah)}\n`)
}

console.log('Added verified Indo-Pak text to all 6,236 ayat.')
