# Deployment

## Vercel

1. Import `taufiqaalam/quran-hifdh-app` into Vercel.
2. Keep the framework preset as Next.js.
3. Add the required environment variables.
4. Deploy.

Minimum configuration for recitation feedback:

```env
OPENAI_API_KEY=...
```

Quran Foundation prelive/production integration:

```text
QF_CLIENT_ID=...
QF_CLIENT_SECRET=...
QF_ENV=prelive
QURAN_PRIMARY_PROVIDER=quran-foundation
QURAN_FALLBACK_PROVIDER=local
QURAN_CACHE_TTL_SECONDS=3600
```

`QF_CLIENT_SECRET` is server-only and must never use a `NEXT_PUBLIC_` prefix.
Confirm the commercial licence, allowed resources, rate limits, attribution and
cache retention with Quran Foundation before enabling production credentials.
Without credentials, the application intentionally enters integrity-checked local
fallback mode.

Optional Quran MCP study adapter:

```text
QURAN_STUDY_PROVIDER=disabled
QURAN_MCP_URL=https://mcp.quran.ai/
```

Keep this disabled unless Quran MCP production use and the rights for every
returned translation, tafsir or morphology dataset have been confirmed for the
deployment. The application restricts calls to the official HTTPS host and to
four read-only study tools.

Optional cloud-account configuration:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

Optional billing prototype configuration:

```env
STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...
```

Billing is intentionally demo-only in this release. The checkout and webhook
routes reject live payment processing until the Stripe SDK, signature
verification and a persistent server-side subscription store are implemented.

## Supabase

Run `supabase/001_schema.sql` in the Supabase SQL editor and follow
`SETUP_SUPABASE.md`. Confirm row-level security before enabling accounts for
external users.

## Pre-deployment checks

```bash
npm install
npm test
npm run lint
npm run build
```

Manually confirm:

- microphone permission works on HTTPS;
- stopping a recording automatically produces a result;
- single, range and whole-sūrah selections remain bounded and responsive;
- Qur’an text, transliteration and audio load correctly;
- no API key appears in browser source or analytics;
- the result is labelled as textual comparison, not tajwīd assessment.

## Security notes

- Do not commit `.env.local`.
- Keep Supabase service-role and Stripe keys server-only.
- Verify Stripe webhook signatures before enabling production billing.
- Review audio retention and deletion policies before storing recordings.
- Configure rate limits for transcription and verification endpoints.

## Rollback

Vercel keeps previous deployments. If a release introduces a regression, promote
the last known-good deployment while the issue is corrected on a new branch.
