# Phase 7 security review (draft; not approved for deployment)

- Verify bearer identity with Supabase Auth; never trust a request-supplied user ID.
- Protect progress reads, exports, writes and input fields; existing progress server store is still in-memory, non-durable and subject to instance restarts. Ayah-specific bounds and resource limits require further design.
- Automatic transcription requires sign-in. Browser sends the session token; local practice should remain available. Verify browser flows in staging.
- Reserve quota atomically in PostgreSQL before every paid provider call, including fallback. Proposed fixed UTC windows: 5/user/minute, 30/user/day, 300/global/day. These count provider attempts, not exact dollar cost; configure a separate provider budget and monitoring.
- Apply `supabase/002_transcription_quota.sql` to an isolated staging Supabase project first. Verify RLS, EXECUTE privileges, simultaneous requests, rollover and failure handling. Arrange privileged expiry cleanup. No migration is executed by this script.
- Unit tests exercise policies. Local HTTP smoke tests use a fake Supabase server and fake credentials, and exercise only rejected transcription calls; successful provider/fallback behaviour and real database concurrency are not tested here.
- `vercel.json` disables automatic Git deployments for the security branch only; confirm external deployment triggers are disabled before push/PR. Do not merge until all staging checks and approval are complete.
- Review dependency scan reports; no automatic dependency upgrades or audit fixes. Other repositories, historical personal data, Hermes and all other API routes are outside this script's scope.
