import { redirect } from 'next/navigation'

export default async function LegacySurahPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const surah = Number(id)
  redirect(
    Number.isInteger(surah) && surah >= 1 && surah <= 114
      ? `/recite?surah=${surah}&ayah=1`
      : '/recite',
  )
}
