# Testing and release checks

## Automated checks

Run these before every release:

```bash
npm test
npm run build
```

The automated suite verifies:

- all 114 sūrah files and all 6,236 āyāt are present;
- Uthmani comparison text, Indo-Pak display text, transliteration and English
  meaning remain aligned;
- hidden Bismillah prefixes are handled without removing the first āyah;
- plain Arabic transcripts match Qur’anic dagger-alif orthography;
- substitutions, omissions, insertions and repeated words do not cause cascading
  false errors;
- range errors are attributed to the correct āyah;
- the complete longest sūrah can be compared as one selection;
- local-calendar lesson and revision dates work across month and daylight-saving
  boundaries;
- madrasah class permissions do not expose an unassigned class.

## Core recitation acceptance test

Use a current Chrome, Safari or Edge browser on HTTPS or localhost.

1. Open `/recite?surah=2&ayah=2`.
2. Confirm Al-Baqarah āyah 2 appears in Indo-Pak Arabic with transliteration and
   English meaning.
3. Play the reference recitation and confirm the currently spoken word is
   highlighted. If the timing provider is unavailable, audio should still play
   without word highlighting.
4. Change between all three reciters. Confirm the play/pause icon stays in sync,
   playback does not jump back to the start, and the per-āyah fallback starts if
   the timed full-sūrah source is unavailable.
5. Record the selected āyah and stop.
6. Confirm transcription and textual comparison start automatically.
7. Confirm a matching recitation does not report false errors for
   `ٱلْكِتَٰبُ`/`الكتاب`.
8. Confirm a spoken Bismillah before a selected non-Bismillah āyah does not
   reduce the result, and common ASR splits such as `عما`/`عن ما` do not create
   false mismatches.
9. Deliberately omit one word and confirm only the relevant word and āyah are
   shown as the review focus.
10. Repeat with a multi-āyah range and confirm the result identifies the affected
   āyah.
11. Select **Whole sūrah**, record a practical short sūrah, and confirm progress is
   saved separately for each āyah.

Microphone and live transcription require a configured `OPENAI_API_KEY` and
cannot be fully exercised by a build-only CI environment.

## Page smoke test

Confirm each route loads without a blank screen:

```text
/
/surah/1
/recite
/lesson
/review
/test
/progress
/insights
/similar
/family
/madrasah
/how-it-works
/auth
/account
/billing
/admin/metrics
```

Account and billing behavior additionally requires its Supabase or Stripe
environment variables. Those integrations should stay visibly unavailable or
in prototype mode when their services are not configured.

## Safety boundaries

- Results are textual comparisons, not tajwīd or pronunciation assessments.
- Qur’anic Arabic must come from `public/quran`; never generate it with an LLM.
- Do not put recordings, transcripts, Qur’an text, email addresses or child
  names into analytics.
- Do not store audio unless the user has explicitly enabled recording retention.
