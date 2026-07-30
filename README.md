# AyahNest

**Listen. Recite. Remember.**

A focused Qur’an recitation companion built with Next.js. AyahNest combines
clear Indo-Pak Qur’an text, transliteration, English meaning, trusted reciter
audio, guided recording, Arabic transcription, textual comparison and a
page-aware companion called Noor.

> The automated result compares transcribed words with canonical Qur’an text.
> It does not assess tajwīd, makhārij or pronunciation and does not replace a
> qualified Qur’an teacher.

## Main features

- Browse all 114 sūrahs with Indo-Pak Arabic, transliteration and English meaning.
- Listen to trusted reciter audio by āyah.
- Practise one āyah, a selected range or a complete sūrah.
- Record once and receive the transcript and textual result automatically.
- See a concise review focus showing the affected āyah and relevant words.
- Follow Noor’s contextual guidance throughout the application.
- Use Family, Madrasah, Account and Plans & billing from one **My space** menu.
- Continue anonymously or configure a cloud account.

Advanced lesson, review, test, progress, insight and similar-āyāt modules are
preserved behind release flags for future development. See
[`docs/FUTURE_FEATURES.md`](docs/FUTURE_FEATURES.md).

## Technology

| Area | Technology |
| --- | --- |
| Application | Next.js 16, React 19, TypeScript |
| Styling | CSS Modules, shared CSS design tokens, Tailwind CSS 4 |
| Icons | Lucide React |
| Speech transcription | OpenAI audio transcription API |
| Textual comparison | Deterministic Arabic word alignment with AI guidance |
| Accounts and cloud data | Supabase |
| Deployment | Vercel-compatible Next.js deployment |

## Qur’an data

Qur’anic text is loaded from versioned files in `public/quran`.

- Display script: Quran.Foundation Indo-Pak text
- Canonical comparison fallback: Al Quran Cloud Uthmani edition
- Transliteration: Al Quran Cloud `en.transliteration`
- English meaning: Saheeh International
- Reciter audio: Quran.Foundation and QuranicAudio endpoints

The application never asks a language model to generate Qur’anic Arabic.
See `TAJWEED_RESEARCH_DESIGN.md` for the separate tajwīd research boundaries.

## Local setup

Requirements:

- Node.js 20 or later
- npm
- An OpenAI API key for transcription and textual guidance

```bash
git clone https://github.com/taufiqaalam/quran-hifdh-app.git
cd quran-hifdh-app
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

Copy `.env.example` to `.env.local` and configure the services you use.

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | For recitation feedback | Audio transcription and guidance |
| `OPENAI_TRANSCRIPTION_MODEL` | Optional | Primary transcription model; defaults to `gpt-4o-transcribe` |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Browser-safe Supabase key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional, server only | Protected server operations |
| `STRIPE_SECRET_KEY` | Optional/prototype | Billing endpoint |
| `STRIPE_WEBHOOK_SECRET` | Optional/prototype | Stripe webhook validation |
| `NEXT_PUBLIC_APP_VERSION` | Optional | Analytics release identifier |
| `QF_CLIENT_ID` | Optional, server only | Quran Foundation Content/Search client ID |
| `QF_CLIENT_SECRET` | Optional, server only | Quran Foundation client secret |
| `QF_ENV` | Optional | `prelive` or `production`; defaults to `prelive` |
| `QURAN_PRIMARY_PROVIDER` | Optional | Preferred Qur’an content provider |
| `QURAN_FALLBACK_PROVIDER` | Optional | Integrity-checked fallback provider |
| `QURAN_CACHE_TTL_SECONDS` | Optional | Provider cache TTL, capped at seven days |
| `QURAN_STUDY_PROVIDER` | Optional | Allow-listed Quran MCP study adapter; disabled by default |

Never commit `.env.local`, service-role keys, Stripe secrets or API keys.
Do not add a `NEXT_PUBLIC_` prefix to OpenAI or Quran Foundation secrets.
Quran MCP must remain disabled for commercial deployment until its production
use and the rights for returned content have been confirmed in writing.

## Core recitation flow

1. Open **Recite**.
2. Choose a sūrah and select one āyah, a range or the whole sūrah.
3. Read the Indo-Pak text and optionally listen to a reciter.
4. Press the microphone and recite.
5. Press stop. Transcription and checking begin automatically.
6. Review the score, affected āyah and a small set of words to practise.
7. Retry or continue.

For the complete, simplified product guide, open `/how-it-works` in the application.

## Audio and microphone troubleshooting

- Reference audio needs an internet connection. The player first uses the
  full-sūrah timed source for word highlighting and automatically falls back to
  per-āyah audio when that source is unavailable.
- Microphone recording works on `localhost` or HTTPS. If recording does not
  start, allow microphone access for the site and reload the page.
- A recording is checked automatically after **Stop**. Keep the browser tab open
  until the transcript and textual result appear.
- Live transcription requires a valid server-side `OPENAI_API_KEY`. Never expose
  that key through a `NEXT_PUBLIC_` environment variable.
- If a result is unexpectedly low, open **What the app heard**. Background noise
  or a partial recording can produce an incomplete transcript; retry in a quiet
  place and keep the microphone close.

## Useful commands

```bash
npm run dev
npm test
npm run lint
npm run build
npm run start
```

## Project structure

```text
app/                    Pages, release gates and server routes
components/             Reusable product components
lib/                    Qur’an data, lesson, review and account logic
public/quran/            Versioned Qur’an datasets and fonts
public/companions/       Noor visual assets
scripts/                 Dataset preparation and validation
supabase/                Database schema
docs/                    Architecture and deployment documentation
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Current release and future feature flags](docs/FUTURE_FEATURES.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Testing and release checks](docs/TESTING.md)
- [Supabase setup](SETUP_SUPABASE.md)
- [Tajwīd research design](TAJWEED_RESEARCH_DESIGN.md)

## Validation and safety

Before submitting changes:

```bash
npm test
npm run lint
npm run build
```

Recitation results must always be described as textual comparison. Do not add a
tajwīd or pronunciation score without the qualified-teacher validation process
defined in the research design.

## Licence and content

Confirm the licensing and attribution requirements of every Qur’an text, font,
translation and audio source before commercial distribution. Application code
licensing can be added by the repository owner.
