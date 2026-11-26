import { useRef, useState } from 'react'
import { generateStudyPack, type StudyPack } from './lib/ai'
import { SAMPLE_SERMON, SAMPLE_SERMON_TITLE } from './lib/sample'

function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6c453" />
          <stop offset="1" stopColor="#e07b39" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="#0b1026" />
      <path
        d="M32 20c-4.5-3.4-10-4.6-16-3.4v26c6-1.2 11.5 0 16 3.4 4.5-3.4 10-4.6 16-3.4v-26C42 15.4 36.5 16.6 32 20z"
        fill="url(#lg)"
      />
      <path d="M32 20v26" stroke="#0b1026" strokeWidth="2.4" />
      <path
        d="M21 25.5c2.6-.4 5.2 0 7.5 1.2M21 31c2.6-.4 5.2 0 7.5 1.2M35.5 26.7c2.3-1.2 4.9-1.6 7.5-1.2M35.5 32.2c2.3-1.2 4.9-1.6 7.5-1.2"
        stroke="#0b1026"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M32 6c1.8 2.6 3.4 4.3 3.4 6.6a3.4 3.4 0 1 1-6.8 0C28.6 10.3 30.2 8.6 32 6z" fill="#ffd98a" />
    </svg>
  )
}

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      className="copy-btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1600)
        } catch {
          setDone(false)
        }
      }}
    >
      {done ? 'Copied ✓' : label}
    </button>
  )
}

export default function App() {
  const [sermon, setSermon] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pack, setPack] = useState<StudyPack | null>(null)
  const [activeDay, setActiveDay] = useState(0)
  const resultsRef = useRef<HTMLDivElement>(null)

  const canGenerate = sermon.trim().length >= 120 && !loading

  async function onGenerate() {
    setError('')
    setPack(null)
    setLoading(true)
    try {
      const result = await generateStudyPack(sermon, setStatus)
      setPack(result)
      setActiveDay(0)
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    } catch {
      setError(
        'The AI service is busy right now. Your sermon text is safe above — please press Generate again in a moment.',
      )
    } finally {
      setLoading(false)
      setStatus('')
    }
  }

  const day = pack?.devotional[activeDay]

  return (
    <div className="page">
      <header className="nav">
        <div className="nav-inner">
          <a className="brand" href="#top">
            <Logo size={38} />
            <span>
              Sermon <em>to</em> Study
            </span>
          </a>
          <nav className="nav-links">
            <a href="#tool">Create a study pack</a>
            <a href="#how">How it works</a>
            <a href="#responsible">Responsible AI</a>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-badge">Built for the AI for Church Hackathon 2026</div>
          <h1>
            Turn Sunday&rsquo;s sermon into
            <span className="grad"> a week of discipleship</span>
          </h1>
          <p className="hero-sub">
            Paste a sermon transcript or your preaching notes. In under a minute you get a
            plain-language summary, key Bible verses, small-group discussion questions, a 5-day
            devotional plan and a shareable social post — ready for your congregation.
          </p>
          <div className="hero-cta">
            <a className="btn-primary" href="#tool">
              Create my study pack
            </a>
            <button
              className="btn-ghost"
              onClick={() => {
                setSermon(SAMPLE_SERMON)
                document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              Try the sample sermon
            </button>
          </div>
          <div className="hero-stats">
            <span>✓ Free to use</span>
            <span>✓ No account needed</span>
            <span>✓ Works on phone or laptop</span>
            <span>✓ Print-ready study sheet</span>
          </div>
        </section>

        <section id="tool" className="tool">
          <h2>1 · Paste the sermon</h2>
          <p className="tool-hint">
            A full transcript works best, but detailed preaching notes are fine too. Your text is
            used only to generate the study pack.
          </p>
          <textarea
            value={sermon}
            onChange={(e) => setSermon(e.target.value)}
            placeholder="Paste the sermon transcript or notes here…"
            rows={10}
            aria-label="Sermon text"
          />
          <div className="tool-row">
            <span className="char-count">{sermon.trim().length.toLocaleString()} characters</span>
            <div className="tool-actions">
              <button className="btn-ghost small" onClick={() => setSermon(SAMPLE_SERMON)}>
                Load sample: “{SAMPLE_SERMON_TITLE}”
              </button>
              <button className="btn-primary" disabled={!canGenerate} onClick={onGenerate}>
                {loading ? 'Generating…' : 'Generate study pack'}
              </button>
            </div>
          </div>
          {sermon.trim().length > 0 && sermon.trim().length < 120 && (
            <p className="warn">Please add a little more sermon text (at least 120 characters).</p>
          )}
          {loading && (
            <div className="status" role="status">
              <span className="spinner" /> {status || 'Working…'}
            </div>
          )}
          {error && <div className="error-box">{error}</div>}

          {pack && (
            <div className="results" ref={resultsRef}>
              <div className="results-head">
                <h2>2 · Your study pack</h2>
                <button className="btn-ghost small no-print" onClick={() => window.print()}>
                  Print study sheet
                </button>
              </div>
              <h3 className="pack-title">{pack.title}</h3>

              {pack.keyTakeaway && (
                <div className="takeaway">
                  <span className="takeaway-label">Carry this into the week</span>
                  <p>{pack.keyTakeaway}</p>
                </div>
              )}

              <article className="card">
                <div className="card-head">
                  <h4>Summary</h4>
                  <CopyButton text={pack.summary} />
                </div>
                <p>{pack.summary}</p>
              </article>

              <article className="card">
                <div className="card-head">
                  <h4>Key verses</h4>
                  <CopyButton
                    text={pack.verses.map((v) => `${v.ref} — ${v.text}`).join('\n')}
                  />
                </div>
                <div className="verse-grid">
                  {pack.verses.map((v, i) => (
                    <div className="verse" key={i}>
                      <div className="verse-ref">{v.ref}</div>
                      <p className="verse-text">“{v.text}”</p>
                      <p className="verse-why">{v.why}</p>
                    </div>
                  ))}
                </div>
                <p className="fine-print">
                  Always read each verse in its full context in your own Bible before teaching it.
                </p>
              </article>

              <article className="card">
                <div className="card-head">
                  <h4>Small-group discussion questions</h4>
                  <CopyButton text={pack.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')} />
                </div>
                <ol className="questions">
                  {pack.questions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ol>
              </article>

              <article className="card">
                <div className="card-head">
                  <h4>5-day devotional plan</h4>
                  {day && (
                    <CopyButton
                      text={`${day.day}: ${day.title}\n${day.verse}\n${day.reflection}\nPrayer: ${day.prayer}`}
                    />
                  )}
                </div>
                <div className="day-tabs no-print">
                  {pack.devotional.map((d, i) => (
                    <button
                      key={i}
                      className={i === activeDay ? 'day-tab active' : 'day-tab'}
                      onClick={() => setActiveDay(i)}
                    >
                      {d.day}
                    </button>
                  ))}
                </div>
                {day && (
                  <div className="day-body">
                    <div className="day-title">
                      {day.day} — {day.title}
                    </div>
                    <div className="day-verse">{day.verse}</div>
                    <p>{day.reflection}</p>
                    <p className="day-prayer">
                      <strong>Prayer:</strong> {day.prayer}
                    </p>
                  </div>
                )}
                <div className="print-only">
                  {pack.devotional.map((d, i) => (
                    <div className="day-body" key={i}>
                      <div className="day-title">
                        {d.day} — {d.title}
                      </div>
                      <div className="day-verse">{d.verse}</div>
                      <p>{d.reflection}</p>
                      <p className="day-prayer">
                        <strong>Prayer:</strong> {d.prayer}
                      </p>
                    </div>
                  ))}
                </div>
              </article>

              {pack.socialPost && (
                <article className="card">
                  <div className="card-head">
                    <h4>Shareable social post</h4>
                    <CopyButton text={pack.socialPost} />
                  </div>
                  <p className="social-post">{pack.socialPost}</p>
                </article>
              )}
            </div>
          )}
        </section>

        <section id="how" className="how">
          <h2>How it works</h2>
          <div className="steps">
            <div className="step">
              <div className="step-num">1</div>
              <h3>Paste the sermon</h3>
              <p>Transcript, preaching notes, or even a detailed outline — whatever you have.</p>
            </div>
            <div className="step">
              <div className="step-num">2</div>
              <h3>AI drafts the pack</h3>
              <p>
                A multi-model AI chain reads the sermon and drafts the summary, verses,
                questions, devotional and post. If one model is busy, the next takes over.
              </p>
            </div>
            <div className="step">
              <div className="step-num">3</div>
              <h3>You review and share</h3>
              <p>
                Copy any section, print the study sheet for your group, and post the social
                snippet. The pastor stays in charge — AI only assists.
              </p>
            </div>
          </div>
        </section>

        <section id="responsible" className="responsible">
          <h2>Responsible AI, by design</h2>
          <ul>
            <li>
              <strong>Scripture first:</strong> verses are quoted briefly with references so you
              can verify every word in your own Bible. AI can make mistakes — always check before
              you teach.
            </li>
            <li>
              <strong>Humans in the loop:</strong> the tool drafts; pastors and group leaders
              decide what is shared. Nothing is published automatically.
            </li>
            <li>
              <strong>Private by default:</strong> sermon text is sent only to generate your pack
              and is not stored by this app.
            </li>
            <li>
              <strong>Honest about AI:</strong> this page tells you plainly that AI wrote the
              draft. We recommend telling your group the same.
            </li>
          </ul>
        </section>
      </main>

      <footer className="footer">
        <Logo size={28} />
        <p>
          Sermon to Study — built for the AI for Church Hackathon 2026 · Discipleship &amp;
          Spiritual Growth track
        </p>
        <p className="footer-sub">“Your word is a lamp for my feet, a light on my path.” — Psalm 119:105</p>
      </footer>
    </div>
  )
}
