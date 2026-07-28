import Link from 'next/link'
import styles from './how-it-works.module.css'

const QUICK_START = [
  {
    number: '01',
    title: 'Meet Noor',
    copy: 'Noor reads your saved progress and brings the most useful next step to your dashboard.',
  },
  {
    number: '02',
    title: 'Follow today’s plan',
    copy: 'Open a balanced lesson containing revision, new memorisation and a final recall check.',
  },
  {
    number: '03',
    title: 'Listen and learn',
    copy: 'Read the Indo-Pak Qur’an script, transliteration and meaning, then listen to a trusted reciter.',
  },
  {
    number: '04',
    title: 'Recite and check',
    copy: 'Practise one āyah, a selected range or a whole sūrah and receive word-level text feedback.',
  },
  {
    number: '05',
    title: 'Review before you forget',
    copy: 'Your review queue brings weaker and overdue āyāt back at helpful intervals.',
  },
]

const GUIDES = [
  {
    id: 'noor-dashboard',
    number: '01',
    eyebrow: 'Your starting point',
    title: 'Noor and the dashboard',
    summary:
      'Noor is your personal Hifdh companion. The dashboard combines Noor’s guidance, today’s plan, review needs, progress and the complete sūrah library.',
    steps: [
      'Open the Dashboard. Noor welcomes you and uses your saved activity to suggest the next useful action.',
      'Select “Begin today’s lesson” to follow the guided plan, or open “How Noor guides you” to revisit this guide.',
      'Check “Your next best steps” for today’s lesson and anything due for smart revision.',
      'Use the progress cards to see your streak, memorised āyāt, review needs and average textual accuracy.',
      'Search or browse the Qur’an library when you want to practise a specific sūrah manually.',
    ],
    action: { href: '/', label: 'Open dashboard' },
  },
  {
    id: 'daily-lesson',
    number: '02',
    eyebrow: 'A clear plan each day',
    title: 'Guided daily lessons',
    summary:
      'Daily lessons remove the guesswork by combining warm-up, due revision and new memorisation in one focused session.',
    steps: [
      'Select “Lesson” from the navigation or begin from Noor’s dashboard card.',
      'Review the lesson overview, including the number of review and new items and the estimated time.',
      'Complete each item in order: warm-up, due review, new memorisation and final check.',
      'Repeat an āyah when the result needs reinforcement, or continue when you are comfortable with it.',
      'Finish the session to save the completed items and update your progress and future review plan.',
    ],
    action: { href: '/lesson', label: 'View today’s lesson' },
  },
  {
    id: 'read-listen',
    number: '03',
    eyebrow: 'See and hear clearly',
    title: 'Qur’an reading and reciter audio',
    summary:
      'Each sūrah includes clear Indo-Pak Arabic, English transliteration and meaning, with reciter audio for listening and repetition.',
    steps: [
      'Choose a sūrah from the dashboard library.',
      'Read the Arabic in the Indo-Pak script. Use the transliteration when you need help following the Arabic letters.',
      'Read the English meaning to understand the passage you are memorising.',
      'Choose an available reciter in the audio player and select the passage you want to hear.',
      'Play, pause and repeat the recitation as often as needed before practising from memory.',
    ],
    action: { href: '/surah/78', label: 'Explore a sūrah' },
  },
  {
    id: 'recitation-studio',
    number: '04',
    eyebrow: 'The core practice flow',
    title: 'Recitation Studio',
    summary:
      'The studio lets you practise at the level you need: one āyah, a continuous range, or an entire sūrah.',
    steps: [
      'Open “Recite”, then choose the sūrah you want to practise.',
      'Select Single Āyah, Range or Whole Sūrah. For a range, choose both the starting and ending āyah.',
      'Review the selected Arabic, transliteration and meaning. Listen to the reciter first if helpful.',
      'Press the microphone and allow microphone access when your browser asks. Recite clearly, then stop the recording.',
      'When you stop, the app automatically creates the Arabic transcript and compares it with the selected Qur’an passage.',
      'Your accuracy and feedback appear as soon as processing finishes. You can still listen back to the saved attempt.',
      'Review the highlighted words and Noor’s suggestion, then retry the passage or continue to the next selection.',
    ],
    action: { href: '/recite', label: 'Start reciting' },
  },
  {
    id: 'smart-review',
    number: '05',
    eyebrow: 'Long-term retention',
    title: 'Smart review',
    summary:
      'The review queue strengthens memorisation over time by returning weaker, failed and overdue āyāt more frequently.',
    steps: [
      'Open “Review” to see what is due, overdue or currently weak.',
      'Choose a normal or blind recall session. Blind mode hides the text until you are ready to check.',
      'Recite the selected āyah from memory and reveal the text when needed.',
      'Grade how well you recalled it. The app uses the result to choose a future review date.',
      'Complete the queue regularly; stronger āyāt gradually receive longer intervals.',
    ],
    action: { href: '/review', label: 'Open review queue' },
  },
  {
    id: 'testing',
    number: '06',
    eyebrow: 'Practise independent recall',
    title: 'Teacher-style testing',
    summary:
      'Test mode challenges memory without relying on always beginning from the first āyah of a sūrah.',
    steps: [
      'Open “Test” and choose the memorised area you want to assess.',
      'Select a mode such as random start, continuation, ending completion or mixed review.',
      'Choose the difficulty. Easier settings provide more context; stricter settings provide fewer hints.',
      'Recite from memory and use a hint only when necessary.',
      'Review the result and send difficult questions into your future practice and review work.',
    ],
    action: { href: '/test', label: 'Test your memory' },
  },
  {
    id: 'insights-similar',
    number: '07',
    eyebrow: 'Understand your weak points',
    title: 'Insights and similar āyāt',
    summary:
      'These tools help you see repeated patterns and practise verified passages that may be easy to confuse.',
    steps: [
      'Open “Insights” after completing several recitations so the app has enough attempts to compare.',
      'Review evidence-based strengths, weak āyāt, frequently missed words and recommended practice.',
      'Open “Similar ayat” to practise approved groups with closely related wording, openings or endings.',
      'Compare the passages side by side and focus on the exact distinguishing words.',
      'Repeat the drill until you can identify and continue each passage confidently.',
    ],
    actions: [
      { href: '/insights', label: 'View insights' },
      { href: '/similar', label: 'Practise similar āyāt' },
    ],
  },
  {
    id: 'progress',
    number: '08',
    eyebrow: 'See your journey',
    title: 'Progress and history',
    summary:
      'Progress records show what you have practised, the current status of each āyah and where further attention is needed.',
    steps: [
      'Open “Progress” to see your streak, status totals and average textual accuracy.',
      'Check “Needs review” for āyāt with low scores or missing recent reinforcement.',
      'Use the full history to review the date, status and latest accuracy for each practised āyah.',
      'Return directly to recitation when you find a weak passage.',
      'Use “Export CSV” when you want a spreadsheet copy of your saved progress.',
    ],
    action: { href: '/progress', label: 'View progress' },
  },
  {
    id: 'family',
    number: '09',
    eyebrow: 'Support learning at home',
    title: 'Family profiles',
    summary:
      'Family tools let a parent support more than one learner while keeping each child’s Hifdh journey separate.',
    steps: [
      'Open “Family” and create or choose a learner profile.',
      'Review today’s completion, recent practice, due reviews and current weak areas.',
      'Create an assignment for a specific passage, revision session or test.',
      'Use the weekly summary to discuss consistency and where a child may need human support.',
      'Control recording and profile settings for managed child accounts.',
    ],
    action: { href: '/family', label: 'Open family area' },
  },
  {
    id: 'madrasah',
    number: '10',
    eyebrow: 'For teachers and classes',
    title: 'Madrasah portal',
    summary:
      'The madrasah area helps teachers organise classes, assignments and recitation submissions without replacing teacher judgement.',
    steps: [
      'Open “Madrasah” and select the organisation or class you manage.',
      'Create assignments for new memorisation, revision, recordings or assessments.',
      'Use the submission queue to find unreviewed, overdue or lower-scoring work.',
      'Listen to student recordings and add the teacher’s own feedback and decision.',
      'Use class and student reports to plan the next lesson and follow up with learners who need attention.',
    ],
    action: { href: '/madrasah', label: 'Open madrasah portal' },
  },
  {
    id: 'account',
    number: '11',
    eyebrow: 'Your preferences and data',
    title: 'Account, theme and privacy',
    summary:
      'Account controls protect your learning history and let you manage preferences, synchronisation and data.',
    steps: [
      'Use the moon or sun button in the header to switch between light and dark mode.',
      'Open “Account” to manage your profile and review the available data controls.',
      'Sign in when cloud synchronisation is configured so progress can be available across devices.',
      'Choose whether recordings should be retained when recording storage is available.',
      'Export or remove your data from the account controls when required.',
    ],
    action: { href: '/account', label: 'Open account settings' },
  },
]

export default function HowItWorksPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroPattern} aria-hidden="true" />
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>How Quran Hifdh works</p>
          <h1>Your Hifdh journey, guided by Noor</h1>
          <p>
            From the first listen to long-term revision, Noor gives every part of
            your memorisation a clear next step.
          </p>
          <div className={styles.heroActions}>
            <Link href="/lesson">Begin today’s lesson</Link>
            <Link href="/recite" className={styles.secondaryAction}>Open Recitation Studio</Link>
          </div>
        </div>
        <div className={styles.noorSeal} aria-label="Noor, your Quran companion">
          <span className={styles.noorMark} aria-hidden="true">ن</span>
          <small>Your Qur’an companion</small>
          <strong>Noor</strong>
        </div>
      </section>

      <section className={styles.quickStart} aria-labelledby="quick-start-heading">
        <div className={styles.sectionTitle}>
          <p className={styles.eyebrow}>The complete learning loop</p>
          <h2 id="quick-start-heading">Five steps to stronger memorisation</h2>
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
          <span>In this guide</span>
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
            <p className={styles.eyebrow}>Step-by-step manual</p>
            <h2>Everything you can do in the app</h2>
            <p>
              Start with Noor and today’s lesson, or jump directly to the feature
              you want to understand.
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
                  {'action' in guide && guide.action && (
                    <Link href={guide.action.href}>{guide.action.label}<span aria-hidden="true">→</span></Link>
                  )}
                  {'actions' in guide && guide.actions?.map(action => (
                    <Link key={action.href} href={action.href}>
                      {action.label}<span aria-hidden="true">→</span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </main>
      </div>

      <section className={styles.accuracyNote}>
        <span aria-hidden="true">!</span>
        <div>
          <strong>Important: textual feedback is a supporting tool</strong>
          <p>
            The app compares a speech transcription with trusted Qur’an text. It
            does not confirm tajwīd, makhārij or the religious correctness of a
            recitation. Continue learning with a qualified Qur’an teacher.
          </p>
        </div>
      </section>

      <section className={styles.finalCta}>
        <p className={styles.eyebrow}>Ready when you are</p>
        <h2>Let Noor guide the next small step.</h2>
        <p>Consistency begins with one focused lesson—not an overwhelming plan.</p>
        <div>
          <Link href="/lesson">Begin today’s lesson</Link>
          <Link href="/">Return to dashboard</Link>
        </div>
      </section>
    </div>
  )
}
