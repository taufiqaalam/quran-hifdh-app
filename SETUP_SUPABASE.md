# Supabase Setup Guide — Quran Hifdh App

## 1. Create a Supabase project

1. Go to https://supabase.com and sign up (free tier is sufficient)
2. Create a new project
3. Copy the **Project URL** and **anon public key** from Settings → API

## 2. Run the migration

1. Go to **SQL Editor** in your Supabase dashboard
2. Open `supabase/001_schema.sql`
3. Paste and run the entire script
4. Verify: all 8 tables should appear in **Table Editor**

## 3. Configure Authentication

1. Go to **Authentication → Providers**
2. **Email**: Enable, keep "Confirm email" ON
3. **Google**: Enable, enter your Google OAuth credentials
   - Go to https://console.cloud.google.com/apis/credentials
   - Create OAuth 2.0 Client ID (Web application)
   - Authorized redirect URI: `https://YOUR_PROJECT.supabase.co/auth/v1/callback`
4. Under **Authentication → Settings**: Set `SITE_URL` to your app URL

## 4. Configure Storage (for audio recordings)

1. Go to **Storage**
2. Create a bucket called `recitation-audio`
3. Make it private
4. Add policy: "Users can CRUD their own recordings"

```sql
-- Storage policy (run in SQL Editor)
create policy "Users can CRUD own recordings"
on storage.objects for all
using (auth.role() = 'authenticated' and (storage.foldername(name))[1] = auth.uid()::text);
```

## 5. Environment Variables

Create `.env.local`:

```env
# Supabase (from Settings → API)
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...

# OpenAI (existing)
OPENAI_API_KEY=sk-proj-...
```

## 6. Run locally

```bash
npm run dev
# Open http://localhost:3000
# You can still use the app anonymously
# Click "Sign In" to create an account and sync data
```

## 7. Deployment (Vercel)

1. Set environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENAI_API_KEY`
2. Deploy

## 8. Backup guidance

```bash
# Backup Supabase data (via CLI)
supabase db dump --db-url "$DB_URL" > backup_$(date +%Y%m%d).sql
```

## File structure

```
supabase/
  001_schema.sql     # Run this first
lib/supabase/
  client.ts          # Browser client (anon key)
  server-client.ts   # Server client (service role - NEVER in browser)
  auth-context.tsx   # React context provider
app/
  auth/
    page.tsx         # Login page (magic link + Google)
    callback/
      page.tsx       # Auth redirect handler
    migrate/
      page.tsx       # Anonymous data migration
  account/
    page.tsx         # Account settings, export, delete
```
