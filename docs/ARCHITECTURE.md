# Architecture

## Overview

AyahNest is a Next.js App Router application. Pages are rendered from `app/`,
shared experiences live in `components/`, and product logic is separated into
feature folders under `lib/`.

## Main application areas

| Area | Location | Responsibility |
| --- | --- | --- |
| Home | `app/page.tsx` | Core three-step flow and sūrah library |
| Recitation | `app/recite/` | Selection, recording, automatic checking and concise results |
| Qur’an reader | `app/surah/[id]/` | Arabic, transliteration, meaning and reciter audio |
| Advanced reader | `app/read/` | Sūrah, juz, page, hizb and rub navigation, search, scripts and visual Tajweed mode |
| Qur’an provider layer | `lib/quran/` | Quran Foundation server integration, local fallback, validation and rate limiting |
| Noor | `components/teacher/`, `lib/teacher/` | Contextual companion state and guidance |
| Accounts | `app/auth/`, `app/account/`, `lib/supabase/` | Anonymous and cloud account flows |
| Family/madrasah | `app/family/`, `app/madrasah/` | Multi-profile and institutional prototypes |
| Future features | `lib/product-features.ts` | Release flags for preserved advanced modules |

## Recitation data flow

1. The user selects one or more verified āyāt.
2. The browser records audio with `MediaRecorder`.
3. `/api/transcribe` sends audio to the configured transcription service.
4. `/api/verify` normalises Arabic orthography and aligns the transcript with
   canonical text.
5. The endpoint returns textual accuracy, the first relevant mismatches and the
   affected āyah numbers.
6. The page shows one compact review focus and saves progress locally or through
   the configured account layer.

The comparison intentionally caps visible mismatches. A long or incomplete
whole-sūrah attempt must never produce thousands of result cards.

The transcription request includes only the numeric sūrah and āyah-range
reference as listening context. Canonical Qur’an text is never sent as a model
prompt, so the transcription service is not instructed to replace what it heard
with the expected answer. The deterministic comparison tolerates display marks,
an optional opening Bismillah and common ASR word-boundary differences.

## Reciter audio

The audio player requests the full-sūrah recitation and word timestamps from the
server-side timing route. Playback is bounded to the currently selected āyah and
then advances through a selected range. If the timed source fails, the component
switches to a per-āyah source; approximate word progress remains available
without claiming exact timing.

## Qur’an integrity

- Qur’an Arabic comes from Quran Foundation when configured and from the
  integrity-checked `public/quran` corpus in fallback mode.
- When Quran Foundation credentials are configured, browser requests are proxied
  through `app/api/quran/`; credentials and tokens never reach client code.
- Quran Foundation is the preferred online provider. The bundled local corpus
  remains the fallback for reading and recitation.
- Optional Quran MCP morphology, paradigm, concordance and metadata calls are
  isolated in an allow-listed server adapter. The adapter first retrieves the
  required grounding rules and remains disabled unless production use and
  returned-content rights are approved.
- Quran Foundation Content calls use a `content`-scope token; Search calls use a
  separately cached `search`-scope token as required by the official APIs.
- The reader offers QPC Hafs/Uthmani and Indo-Pak display scripts.
- Canonical Uthmani text is used for deterministic textual comparison.
- Official QCF V4 Tajweed rendering is a visual aid only; it is not an
  assessment of the user’s recitation.
- Language models may phrase guidance but must not create or alter Qur’anic text.
- Tajwīd and pronunciation are outside the current text-only comparison scope.

## Persistence

Anonymous usage stores learning state in the browser. Supabase is optional and
provides authenticated cloud persistence when configured. Server credentials
must never be exposed through `NEXT_PUBLIC_` variables.

## Release surface

The current public experience focuses on browsing, reciter audio and recitation
feedback. Guided lessons, smart review, teacher tests, detailed progress,
weakness insights and similar-āyāt training remain compiled and preserved behind
the flags in `lib/product-features.ts`. Disabled routes show a release notice
instead of their unfinished interface.

## Design system

The shared design tokens are defined in `app/globals.css`. The primary visual
language uses black, warm gold and white, with red reserved for corrective
states. Product icons use Lucide React rather than emoji or inconsistent
hand-drawn controls.

## Adding a feature

1. Put route-level UI in `app/<feature>`.
2. Put reusable UI in `components/<feature>`.
3. Put deterministic business logic in `lib/<feature>`.
4. Keep Qur’an references as `{ surahId, ayahNumber }`.
5. Add accessible labels to interactive controls.
6. Run lint and the production build before committing.
