'use client'

import { useState, useEffect } from 'react'
import Link from "next/link";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    const saved = localStorage.getItem('quran-theme') as 'light' | 'dark' | null
    if (saved) setTheme(saved)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('quran-theme', theme)
  }, [theme])

  return (
    <>
      <nav style={{
        background: 'var(--nav-bg)',
        borderBottom: '1px solid var(--border)',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        transition: 'background 0.3s',
      }}>
        <Link href="/" style={{ fontWeight: 800, fontSize: 18, color: 'var(--primary)', textDecoration: 'none' }}>
          🕋 Quran Hifdh
        </Link>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <Link href="/" style={{ color: 'var(--foreground)', textDecoration: 'none', fontSize: 14 }}>Dashboard</Link>
          <Link href="/lesson" style={{ color: 'var(--foreground)', textDecoration: 'none', fontSize: 14 }}>Lesson</Link>
          <Link href="/recite" style={{ color: 'var(--foreground)', textDecoration: 'none', fontSize: 14 }}>Recite</Link>
          <Link href="/progress" style={{ color: 'var(--foreground)', textDecoration: 'none', fontSize: 14 }}>Progress</Link>
          <Link href="/account" style={{ color: 'var(--foreground)', textDecoration: 'none', fontSize: 14 }}>Account</Link>
          <button onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')} style={{
            background: 'var(--card-bg)', border: '1px solid var(--border)',
            borderRadius: 6, padding: '4px 10px', cursor: 'pointer',
            fontSize: 16, color: 'var(--foreground)',
          }}>
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </nav>
      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 16px' }}>
        {children}
      </main>
    </>
  )
}
