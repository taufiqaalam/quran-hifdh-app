/**
 * HANDOFF.md — Instructions for Codex / Vibe Coding the UI
 * 
 * You: Codex handles the UI. I (Hermes) handle the backend.
 *
 * ============================================================
 * SETUP (run these commands)
 * ============================================================
 * 
 * npx create-next-app@latest quran-app --typescript --tailwind --app
 * cd quran-app
 * npm install @clerk/next-auth lucide-react
 * 
 * Then copy these files into your project:
 *   lib/quran-data.ts    → app/lib/quran-data.ts
 *   lib/whisper.ts       → app/lib/whisper.ts  
 *   lib/ai.ts            → app/lib/ai.ts
 *   lib/db.ts            → app/lib/db.ts
 *   app/api/transcribe/route.ts → app/api/transcribe/route.ts
 *   app/api/verify/route.ts     → app/api/verify/route.ts
 *   app/api/progress/route.ts   → app/api/progress/route.ts
 *
 * ============================================================
 * ENVIRONMENT VARIABLES
 * ============================================================
 * 
 * Create .env.local:
 *   HF_TOKEN=your_huggingface_token
 *   OPENAI_API_KEY=your_openai_key
 *
 * ============================================================
 * PAGES TO BUILD (Codex: build these)
 * ============================================================
 */

// ============================================================
// PAGE 1: app/page.tsx — Dashboard
// ============================================================
// 
// What it shows:
// - Welcome + Bismillah
// - Daily streak counter (fetch: GET /api/progress?userId=default)
// - Stats cards: Total Ayat / Memorised / Learning / Accuracy%
// - Quick action buttons: "Continue Learning" | "Review Today"
// - Recent surah grid (use getAllSurahs() for data)
// - "Today's Review" section showing due ayat
//
// API calls:
//   GET /api/progress?userId=default
//   import { getAllSurahs } from '@/lib/quran-data'
//
// Example:
// ```
// import { getAllSurahs } from '@/lib/quran-data'
// 
// export default function Dashboard() {
//   const surahs = getAllSurahs()
//   // ... render surah grid
// }
// ```

// ============================================================
// PAGE 2: app/surah/[id]/page.tsx — Surah Browser
// ============================================================
//
// What it shows:
// - Surah name (Arabic + English)
// - Revelation type, ayah count, Juz
// - Scrollable list of all ayat
// - Each ayah shows: number, Arabic text, progress status badge
// - Click an ayah → opens detail/recite page
// - Progress bar at top showing memorisation % for this surah
//
// API calls:
//   import { getSurah } from '@/lib/quran-data'
//   GET /api/progress?userId=default&surahId={id}
//
// Route: app/surah/[id]/page.tsx
// ```
// export default function SurahPage({ params }: { params: { id: string } }) {
//   const surah = getSurah(parseInt(params.id))
//   // ... render ayat list with progress
// }
// ```

// ============================================================
// PAGE 3: app/recite/page.tsx — Recitation + Verification
// ============================================================
//
// What it shows:
// - Select surah + ayah from dropdowns
// - The correct Arabic text displayed for reference
// - RECORD button → records from microphone
// - STOP button → sends to /api/transcribe
// - Loading state while transcribing
// - Result: shows recited text vs correct text
// - Accuracy percentage
// - Green words = correct, Red words = wrong
// - AI feedback box (from /api/verify)
// - "Mark as memorised" button → POST /api/progress
//
// API calls:
//   POST /api/transcribe (sends audio blob)
//   POST /api/verify (sends recited + correct text)
//   POST /api/progress (saves result)
//
// Key component: Recorder.tsx (see below)
//
// ```
// const [recording, setRecording] = useState(false)
// const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
// 
// async function handleTranscribe() {
//   const formData = new FormData()
//   formData.append('audio', audioBlob!)
//   const res = await fetch('/api/transcribe', { method: 'POST', body: formData })
//   const data = await res.json()
//   setRecitedText(data.text)
// }
// 
// async function handleVerify() {
//   const res = await fetch('/api/verify', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ recitedText, correctText, ayahRef: 'Surah 78:1' })
//   })
//   const data = await res.json()
//   setFeedback(data)
// }
// ```

// ============================================================
// PAGE 4: app/progress/page.tsx — Progress Dashboard
// ============================================================
//
// What it shows:
// - Overall stats (total memorised, streak, accuracy)
// - Chart showing progress over time (weekly ayat memorised)
// - Surah-by-surah breakdown table
// - Session history log
// - Mistakes / weak areas list
//
// API calls:
//   GET /api/progress?userId=default

// ============================================================
// COMPONENT 1: components/Recorder.tsx
// ============================================================
//
// A microphone button component:
// - Click to start recording
// - Click again to stop
// - Returns audio Blob
// - Shows recording animation
// - Handles browser permission requests
//
// ```
// 'use client'
// import { useState, useRef } from 'react'
// 
// export default function Recorder({ onRecordingComplete }: { 
//   onRecordingComplete: (blob: Blob) => void 
// }) {
//   const [recording, setRecording] = useState(false)
//   const mediaRecorder = useRef<MediaRecorder | null>(null)
//   const chunks = useRef<Blob[]>([])
// 
//   async function startRecording() {
//     const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
//     mediaRecorder.current = new MediaRecorder(stream)
//     chunks.current = []
//     
//     mediaRecorder.current.ondataavailable = (e) => chunks.current.push(e.data)
//     mediaRecorder.current.onstop = () => {
//       const blob = new Blob(chunks.current, { type: 'audio/webm' })
//       onRecordingComplete(blob)
//     }
//     
//     mediaRecorder.current.start()
//     setRecording(true)
//   }
// 
//   function stopRecording() {
//     mediaRecorder.current?.stop()
//     setRecording(false)
//   }
// 
//   return (
//     <button onClick={recording ? stopRecording : startRecording}>
//       {recording ? '⏹ Stop' : '🎤 Record'}
//     </button>
//   )
// }
// ```

// ============================================================
// COMPONENT 2: components/AyahCard.tsx
// ============================================================
//
// Shows a single ayah with progress status:
// - Ayah number
// - Arabic text (large, beautiful font)
// - English translation
// - Status badge: 🔴 Learning / 🟡 Reviewing / ✅ Memorised
// - Quick action buttons
// - Accuracy % if reviewed

// ============================================================
// COMPONENT 3: components/ProgressBar.tsx
// ============================================================
//
// A simple progress bar for surah memorisation:
// - Shows % complete
// - Color: Red → Yellow → Green as progress increases
// - Smooth animation on change
//
// ```
// export default function ProgressBar({ value, label }: { value: number, label: string }) {
//   const color = value < 33 ? '#ef4444' : value < 66 ? '#eab308' : '#22c55e'
//   return (
//     <div>
//       <div className="flex justify-between text-sm mb-1">
//         <span>{label}</span>
//         <span>{value}%</span>
//       </div>
//       <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
//         <div className="h-full rounded-full transition-all duration-500"
//              style={{ width: `${value}%`, backgroundColor: color }} />
//       </div>
//     </div>
//   )
// }
// ```

// ============================================================
// RECOMMENDED UI LIBRARIES (Codex: use these)
// ============================================================
//
// - Tailwind CSS (already included with Next.js) — all styling
// - lucide-react — icons (Mic, Book, Check, X, etc.)
// - Font: Include 'Amiri' or 'Scheherazade New' from Google Fonts
//   Add to app/layout.tsx:
//   @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');
//
// Color palette:
//   Primary: #059669 (emerald)
//   Secondary: #1e3a5f (deep blue)  
//   Accent: #d4a574 (gold)
//   Background: #faf6f0 (warm cream)
//   Text: #1a1a2e (dark)
//   Arabic text: #1a1a2e (large, Amiri font)
