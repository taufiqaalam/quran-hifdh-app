import Link from 'next/link'
import styles from './how-it-works.module.css'

const QUICK_START = [
  {
    number: '01',
    title: 'Choose',
    copy: 'Open any sūrah and select one āyah, a range, or the whole sūrah.',
  },
  {
    number: '02',
    title: 'Listen',
    copy: 'Hear a trusted reciter while following the Arabic, transliteration and meaning.',
  },
  {
    number: '03',
    title: 'Recite',
    copy: 'Record your recitation and receive automatic text-based feedback when you stop.',
  },
]

const GUIDES = [
  {
    id: 'browse',
    number: '01',
    eyebrow: 'Find your passage',
    title: 'Browse the Qur’an',
    summary:
      'The home page gives you direct access to every sūrah without asking you to set up a lesson or learning plan.',
    steps: [
      'Go to Home and scroll to the Qur’an library.',
      'Search by sūrah name or number, or browse the complete list.',
      'Open a sūrah to see clear Indo-Pak Arabic, English transliteration and meaning.',
      'Use transliteration only as a reading aid and continue learning pronunciation with a qualified teacher.',
    ],
    action: { href: '/', label: 'Browse all sūrahs' },
  },
  {
    id: 'listen',
    number: '02',
    eyebrow: 'Listen and follow',
    title: 'Hear a trusted reciter',
    summary:
      'Listening first helps you become familiar with the flow of the passage before recording yourself.',
    steps: [
      'Open a sūrah and find the Listen section.',
      'Choose an available reciter.',
      'Press Play and follow the current passage on screen.',
      'Pause, go back or repeat the recitation as often as you need.',
    ],
    action: { href: '/surah/78', label: 'Try the audio player' },
  },
  {
    id: 'recite',
    number: '03',
    eyebrow: 'Practise your way',
    title: 'Record your recitation',
    summary:
      'Recitation Studio supports a single āyah, a continuous range, or a complete sūrah.',
    steps: [
      'Open Recite and choose your sūrah.',
      'Select Single Āyah, Range or Whole Sūrah.',
      'For a range, choose both the first and last āyah.',
      'Press the microphone, allow microphone access, and recite clearly.',
      'Press Stop when you finish. Checking begins automatically—there is no separate transcribe button.',
    ],
    action: { href: '/recite', label: 'Open Recitation Studio' },
  },
  {
    id: 'results',
    number: '04',
    eyebrow: 'Clear feedback',
    title: 'Understand your result',
    summary:
      'The app compares the Arabic transcript of your recording with the selected Qur’an passage.',
    steps: [
      'Wait briefly after stopping while the recording is transcribed and checked.',
      'See the overall textual match and the specific āyah that needs attention.',
      'Review only the words that were missed, added or heard differently.',
      'Listen once more, then choose Try again when you are ready.',
    ],
    action: { href: '/recite', label: 'Practise a passage' },
  },
  {
    id: 'noor',
    number: '05',
    eyebrow: 'Help when you need it',
    title: 'Let Noor guide you',
    summary:
      'Noor stays with you across the app, explains the next action and reacts to your recitation result.',
    steps: [
      'Select Noor at the edge of the page whenever you want guidance.',
      'Read the short suggestion for the page you are currently using.',
      'Use Noor’s action button to move to the most useful next step.',
      'Minimise Noor at any time, or hide the companion from Noor’s controls.',
    ],
    action: { href: '/', label: 'Meet Noor' },
  },
  {
    id: 'my-space',
    number: '06',
    eyebrow: 'One organised place',
    title: 'Family, Madrasah and your account',
    summary:
      'The header keeps supporting areas together under My space, so the core Qur’an experience remains uncluttered.',
    steps: [
      'Open My space in the header.',
      'Choose Family for parent and learner profiles.',
      'Choose Madrasah for teacher and class tools.',
      'Choose Account for your profile and preferences.',
      'Choose Plans & billing for subscription information.',
    ],
    action: { href: '/account', label: 'Open My space' },
  },
]

export default function HowItWorksPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroPattern} aria-hidden="true" />
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>How AyahNest works</p>
          <h1>Listen. Recite. Remember.</h1>
          <p>
            AyahNest keeps Qur’an practice simple: choose a passage, hear it
            clearly, recite it, and understand what to practise next.
          </p>
          <div className={styles.heroActions}>
            <Link href="/recite">Start reciting</Link>
            <Link href="/" className={styles.secondaryAction}>Browse the Qur’an</Link>
          </div>
        </div>
        <div className={styles.noorSeal} aria-label="Noor, your Qur’an companion">
          <span className={styles.noorMark} aria-hidden="true">ن</span>
          <small>Your Qur’an companion</small>
          <strong>Noor</strong>
        </div>
      </section>

      <section className={styles.quickStart} aria-labelledby="quick-start-heading">
        <div className={styles.sectionTitle}>
          <p className={styles.eyebrow}>Quick start</p>
          <h2 id="quick-start-heading">Only three steps</h2>
        </div>
        <div className={styles.quickGrid}>
          {QUICK_START.map(item => (
            <article key={item.number} className={styles.quickCard}>
              <span>{item.number}</span>
              <strong>{item.title}</strong>
              <p>{item.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <div className={styles.guideLayout}>
        <aside className={styles.directory}>
          <span>Jump to</span>
          <nav aria-label="How it works sections">
            {GUIDES.map(guide => (
              <a key={guide.id} href={`#${guide.id}`}>
                <small>{guide.number}</small>
                {guide.title}
              </a>
            ))}
          </nav>
        </aside>

        <main className={styles.guides}>
          <div className={styles.guideIntro}>
            <p className={styles.eyebrow}>Simple guidance</p>
            <h2>Use only what you need</h2>
            <p>
              Each section is short and practical. Start with the first three
              if you simply want to listen and practise.
            </p>
          </div>

          {GUIDES.map(guide => (
            <section id={guide.id} key={guide.id} className={styles.guideCard}>
              <div className={styles.guideNumber}>{guide.number}</div>
              <div className={styles.guideContent}>
                <p className={styles.eyebrow}>{guide.eyebrow}</p>
                <h3>{guide.title}</h3>
                <p className={styles.guideSummary}>{guide.summary}</p>
                <ol>
                  {guide.steps.map(step => <li key={step}>{step}</li>)}
                </ol>
                <div className={styles.guideActions}>
                  <Link href={guide.action.href}>
                    {guide.action.label}<span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </section>
          ))}
        </main>
      </div>

      <section className={styles.accuracyNote}>
        <span aria-hidden="true">!</span>
        <div>
          <strong>Textual feedback is a supporting tool</strong>
          <p>
            AyahNest compares a speech transcript with trusted Qur’an text. It
            does not confirm tajwīd, makhārij or pronunciation and does not
            replace a qualified Qur’an teacher.
          </p>
        </div>
      </section>

      <section className={styles.finalCta}>
        <p className={styles.eyebrow}>Ready when you are</p>
        <h2>Begin with one passage.</h2>
        <p>Choose the amount that feels comfortable and let Noor guide the next step.</p>
        <div>
          <Link href="/recite">Start reciting</Link>
          <Link href="/">Browse the Qur’an</Link>
        </div>
      </section>
    </div>
  )
}
