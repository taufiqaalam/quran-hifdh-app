'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Mic, Moon, Sun, X } from 'lucide-react'
import FloatingNoor from '@/components/teacher/FloatingNoor'

const PRIMARY_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/tajweed', label: 'Tajweed' },
  { href: '/how-it-works', label: 'How it works' },
]

const MY_SPACE_LINKS = [
  { href: '/family', label: 'Family' },
  { href: '/madrasah', label: 'Madrasah' },
  { href: '/account', label: 'Account' },
  { href: '/billing', label: 'Plans & billing' },
]

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('quran-theme') as 'light' | 'dark' | null
    if (!saved) return

    const frame = requestAnimationFrame(() => setTheme(saved))
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('quran-theme', theme)
  }, [theme])

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  return (
    <>
      <header className="app-header">
        <nav className="app-nav" aria-label="Main navigation">
          <Link href="/" className="brand" aria-label="AyahNest home">
            <span className="brand-mark" aria-hidden="true">
              <span>آ</span>
            </span>
            <span className="brand-copy">
              <strong>AyahNest</strong>
              <small>Listen. Recite. Remember.</small>
            </span>
          </Link>

          <div className="desktop-nav">
            <div className="primary-links">
              {PRIMARY_LINKS.map(link => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`nav-link ${isActive(link.href) ? 'active' : ''}`}
                >
                  {link.label}
                </Link>
              ))}
              <details className="more-menu">
                <summary className="nav-link">My space</summary>
                <div className="more-menu-panel">
                  {MY_SPACE_LINKS.map(link => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={isActive(link.href) ? 'active' : ''}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </details>
            </div>

            <div className="nav-actions">
              <button
                type="button"
                className="icon-button"
                onClick={() => setTheme(current => current === 'light' ? 'dark' : 'light')}
                aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                title={theme === 'light' ? 'Dark mode' : 'Light mode'}
              >
                {theme === 'light'
                  ? <Moon size={18} aria-hidden="true" />
                  : <Sun size={18} aria-hidden="true" />}
              </button>
              <Link href="/recite" className="recite-button">
                <Mic size={16} aria-hidden="true" />
                Start Hifdh
              </Link>
            </div>
          </div>

          <div className="mobile-actions">
            <button
              type="button"
              className="icon-button"
              onClick={() => setTheme(current => current === 'light' ? 'dark' : 'light')}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light'
                ? <Moon size={18} aria-hidden="true" />
                : <Sun size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="menu-button"
              onClick={() => setMenuOpen(open => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
            >
              {menuOpen
                ? <X size={17} aria-hidden="true" />
                : <Menu size={17} aria-hidden="true" />}
              <span>{menuOpen ? 'Close' : 'Menu'}</span>
            </button>
          </div>
        </nav>

        {menuOpen && (
          <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">
            {PRIMARY_LINKS.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className={isActive(link.href) ? 'active' : ''}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <span className="mobile-nav-heading">My space</span>
            {MY_SPACE_LINKS.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className={isActive(link.href) ? 'active' : ''}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link href="/recite" className="mobile-recite-button" onClick={() => setMenuOpen(false)}>
              <Mic size={16} aria-hidden="true" />
              Start Hifdh
            </Link>
          </nav>
        )}
      </header>

      <main className={`app-main ${pathname === '/' ? 'dashboard-main' : 'feature-main'}`}>
        {children}
      </main>
      <FloatingNoor />
    </>
  )
}
