# 🕋 Quran Hifdh — Memorisation App

## One-Line Description
> An AI-powered Quran memorisation app that listens to your recitation, checks your accuracy word-by-word, tracks your progress, and keeps you consistent.

---

## 🎯 What This App Does

### Core Loop
```
1. Pick a surah + ayah → 2. Tap record & recite → 3. AI transcribes your voice to Arabic text
→ 4. AI checks accuracy against the real ayah → 5. See which words you got ✅ right / ❌ wrong
→ 6. Progress auto-saves → 7. Move to next ayah
```

### Key Features

| Feature | Description |
|---------|-------------|
| **🎤 Voice Recitation Check** | Record yourself reciting → AI writes what you said → compares to the real ayah |
| **📊 Word-by-Word Feedback** | Arabic text lights up: **green** = correct, **red** = needs work |
| **📈 Progress Tracking** | Every ayah reviewed is saved with accuracy %, status, and date |
| **🔥 Streak Counter** | Tracks consecutive days you practiced |
| **📋 Review Queue** | Auto-identifies ayat you scored <80% on — flags them for review |
| **📖 All 114 Surahs** | Full Quran text (Uthmani script) for all 6,236 ayat |
| **🌙 Dark Mode** | Toggle light/dark theme |
| **📱 Mobile-Friendly** | Works on phone screens — use it on the train |
| **⬇️ Export CSV** | Download your progress as a spreadsheet |
| **⏱️ Session Tracking** | Records how long you studied and how many ayat you reviewed |

### Who It's For
- Anyone memorising the Quran (Hifdh)
- Students who want to verify their recitation accuracy
- People who want daily consistency tracking

---

## 📖 User Manual

### Getting Started

1. **Open the app** at your deployed URL (or `http://localhost:3000`)
2. **Dashboard** shows your stats, streak, and all 114 surahs
3. Click **"An-Naba"** (Surah 78) or any surah to begin

### How to Practice an Ayah

**Step 1: Select**
- Go to **Recite** page
- Pick a surah and ayah number from the dropdowns
- The correct Arabic text displays in large font

**Step 2: Record**
- Tap the **🎤 microphone button**
- Your browser will ask for microphone permission → click **Allow**
- A **waveform** appears — green bars move when you speak
- Recite the ayah clearly into your microphone

**Step 3: Review Recording**
- Tap **⏹** to stop
- You'll see a ▶️ **playback** button — listen to yourself

**Step 4: Transcribe**
- Tap **"📝 Transcribe Recitation"**
- The AI writes your recitation as Arabic text
- Your recited text appears in a green box

**Step 5: Check Accuracy**
- Tap **"🤖 Check Accuracy"**
- The ayah text lights up: **🟢 green words** = you got them right, **🔴 red words** = needs practice
- You'll see an **accuracy percentage** and a colour-coded progress bar
- **💡 Tips** show what to improve
- **Green/Red chips** list correct and wrong words

**Step 6: Next Ayah**
- Tap **"🔄 Try Again"** to redo the same ayah
- Tap **"➡️ Next Ayah"** to move forward
- After your last ayah, a **🎉 Session Complete** screen shows your stats

### Understanding Your Dashboard

| Section | What It Shows |
|---------|---------------|
| **🔥 Streak** | Consecutive days you've practiced |
| **📊 Stats** | Total memorised, to review, accuracy % |
| **Progress Bar** | Overall memorisation across all 114 surahs |
| **📋 Need Review** | Ayat scoring <80% that need practice |
| **📖 An-Naba Tracker** | Your 9-day An-Naba memorisation plan |
| **📂 Surah Grid** | All 114 surahs — click any to browse |

### Tracking Your Progress

- Go to **Progress** page
- See your **streak, memorised count, accuracy stats**
- **Red "Need Review" section** lists weak ayat
- **Full table** shows every ayah reviewed with dates and scores
- Click **"⬇️ Export CSV"** to download all data as a spreadsheet

### Tips for Best Results

1. **Find a quiet place** — background noise affects transcription accuracy
2. **Speak clearly** — don't rush through the ayah
3. **Use headphones with a mic** for best audio quality
4. **Practice daily** — the streak counter will keep you motivated
5. **Review weak ayat** — the app flags them automatically
6. **Start with Surah An-Naba** if you're following the 9-day plan

---

## 🗺️ Next Phase — What to Build Next

### Phase 4: Social & Sharing

| Feature | Why |
|---------|-----|
| **WhatsApp/Telegram Sharing** | Share your daily progress "Today: 85% accuracy, 5 ayat reviewed" |
| **Multi-User Accounts** | Let family members each have their own progress |
| **Group Hifdh** | Track progress for a group (e.g., your WhatsApp memorisation group) |

### Phase 5: Advanced Learning Tools

| Feature | Description |
|---------|-------------|
| **Tajweed Colour Coding** | Colour the Arabic text by Tajweed rules (madd, ghunnah, etc.) |
| **Audio Library** | Listen to famous reciters (Mishary, Sudais, etc.) for each ayah |
| **Repeat Mode** | Set a loop: hear the correct recitation → you recite → compare |
| **Slow Down Mode** | Slow down the reference audio for difficult ayat |

### Phase 6: Gamification

| Feature | Description |
|---------|-------------|
| **Badges** | "7-day streak 🏅", "First Surah Complete 🎖️", "100% Accuracy ⭐" |
| **Leaderboard** | Compare progress with friends/family |
| **Daily Goals** | "Recite 3 ayat today" — with push notifications |
| **Surah Completion Certificate** | Generate a shareable image when you finish a surah |

### Phase 7: Mobile App

| Feature | Description |
|---------|-------------|
| **PWA (Progressive Web App)** | Add to phone home screen — works offline |
| **Push Notifications** | Daily reminder to practice |
| **Offline Mode** | Download surahs for practice without internet |

### Technical Improvements

| Feature | Why |
|---------|-----|
| **Persistent Database** | Replace in-memory storage with SQLite or Supabase |
| **User Authentication** | Clerk or NextAuth for multi-user support |
| **Audio File Storage** | Save recordings for later review |
| **Real-time Transcription** | See your recitation transcribed as you speak |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, React, Tailwind CSS |
| Backend | Next.js API Routes |
| Speech-to-Text | OpenAI Whisper API |
| AI Analysis | GPT-4o-mini |
| Quran Text | Uthmani script (4.5MB, 6,236 ayat) |
| Deployment | Vercel (or local `npm run dev`) |


## Quick Reference

```bash
npm run dev      # Start development server (localhost:3000)
npm run build    # Production build
npm run start    # Start production server
```

The zip for Vercel deployment is at `~/Documents/quran-app-vercel.zip`.
