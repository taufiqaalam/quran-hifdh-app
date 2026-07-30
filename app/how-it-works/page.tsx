import Link from 'next/link'
import styles from './how-it-works.module.css'

const QUICK_START = [
  {
    number: '01',
    title: 'Choose once',
    copy: 'Select your sūrah, āyah and preferred Arabic style in the Hifdh workspace.',
  },
  {
    number: '02',
    title: 'Listen and follow',
    copy: 'Hear your chosen reciter with optional transliteration and translation on the same screen.',
  },
  {
    number: '03',
    title: 'Record and improve',
    copy: 'Record on the same screen and receive automatic text-based feedback when you stop.',
  },
]

const GUIDES = [
  {
    id: 'workspace',
    number: '01',
    eyebrow: 'Everything together',
    title: 'Open the Hifdh workspace',
    summary:
      'AyahNest no longer separates reading and recording. The complete practice flow stays on one screen.',
    steps: [
      'Select Start Hifdh from the header or choose a sūrah from Home.',
      'Choose one āyah, a range, or the complete sūrah.',
      'Change the sūrah or āyah at any time using the controls at the top.',
      'Your Arabic text, audio, reading support and microphone remain together.',
    ],
    action: { href: '/recite', label: 'Open the Hifdh workspace' },
  },
  {
    id: 'reading-view',
    number: '02',
    eyebrow: 'A view that suits you',
    title: 'Choose the Arabic and reading support',
    summary:
      'Keep the interface calm by choosing the display you need from two clear dropdowns.',
    steps: [
      'Open Arabic style and choose Uthmani, Madani QPC or Indo-Pak.',
      'These are script and Mushaf styles for the Hafs transmission—not separate dialects.',
      'Open Reading support to show both transliteration and translation, either one, or Arabic only.',
      'Use the clear Previous āyah and Next āyah buttons to continue without returning to the dropdown.',
      'Your choices are remembered for the next visit.',
    ],
    action: { href: '/recite?surah=78&ayah=1', label: 'Choose a reading view' },
  },
  {
    id: 'tajweed',
    number: '03',
    eyebrow: 'Colours with purpose',
    title: 'Use Tajweed and word pronunciation',
    summary:
      'Tajweed now has a focused learning page instead of being mixed into the Hifdh display dropdown.',
    steps: [
      'Choose Tajweed from the main navigation or select Learn Tajweed from the Hifdh workspace.',
      'Choose a sūrah and āyah; the page always stays in colour-coded Tajweed mode.',
      'Supported rules such as madd, ghunnah, qalqalah, ikhfa and idgham appear in colour.',
      'Tap any Arabic word to hear it with the reciter selected in the audio player.',
      'Use Previous āyah and Next āyah to move through the Qur’an.',
      'Open What do the colours mean? for a short explanation.',
      'The colours and word audio support learning; they do not assess your own makhārij.',
    ],
    action: { href: '/tajweed?surah=1&ayah=1', label: 'Open Tajweed learning' },
  },
  {
    id: 'record',
    number: '04',
    eyebrow: 'Practise without navigating away',
    title: 'Listen, record and check',
    summary:
      'The selected reciter and microphone are directly below the same Qur’an passage.',
    steps: [
      'Choose a reciter and press Play if you want to listen first.',
      'Press the microphone once, allow access and recite from memory.',
      'Press again to stop; transcription and checking begin automatically.',
      'Review the textual match, retry, or continue to the next āyah.',
    ],
    action: { href: '/recite', label: 'Begin a Hifdh session' },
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
            One calm Hifdh workspace keeps reading, listening and recording
            together, with a focused Tajweed area for colour rules and word
            pronunciation.
          </p>
          <div className={styles.heroActions}>
            <Link href="/recite">Start Hifdh</Link>
            <Link href="/" className={styles.secondaryAction}>Choose a sūrah</Link>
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
        <p>Listen, follow, record and improve without leaving your Hifdh workspace.</p>
        <div>
          <Link href="/recite">Start Hifdh</Link>
          <Link href="/">Choose a sūrah</Link>
        </div>
      </section>
    </div>
  )
}
