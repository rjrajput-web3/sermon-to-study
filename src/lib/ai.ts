// AI layer for Sermon to Study.
//
// The study pack is generated in five small parallel calls (summary, verses,
// questions, devotional part 1, devotional part 2). Small calls are far more
// reliable on free models than one giant JSON blob, which gets truncated.
//
// Per-call fallback chain so the demo never dies:
//   1) Notewise multi-model proxy (POST /api/llm {task, prompt} -> {text})
//   2) proxy retry
//   3) Pollinations free text endpoint
// The proxy holds its own provider keys server-side; no key ships in this app.

export interface Verse {
  ref: string
  text: string
  why: string
}

export interface DevotionalDay {
  day: string
  title: string
  verse: string
  reflection: string
  prayer: string
}

export interface StudyPack {
  title: string
  summary: string
  keyTakeaway: string
  verses: Verse[]
  questions: string[]
  devotional: DevotionalDay[]
  socialPost: string
}

const PROXY_URL = 'https://notewiseapp.vercel.app/api/llm'
const MAX_INPUT_CHARS = 5000

async function callProxy(prompt: string): Promise<string> {
  const res = await fetch(PROXY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task: 'sermon-to-study', prompt }),
    signal: AbortSignal.timeout(90000),
  })
  if (!res.ok) throw new Error(`proxy HTTP ${res.status}`)
  const data = await res.json()
  if (!data || typeof data.text !== 'string' || !data.text.trim()) {
    throw new Error('proxy returned empty text')
  }
  return data.text
}

async function callPollinations(prompt: string): Promise<string> {
  const url = `https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=openai`
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) })
  if (!res.ok) throw new Error(`pollinations HTTP ${res.status}`)
  const text = await res.text()
  if (!text.trim()) throw new Error('pollinations returned empty text')
  return text
}

function extractJson<T>(raw: string): T {
  const s = raw.replace(/```(?:json)?/gi, '')
  const objStart = s.indexOf('{')
  const arrStart = s.indexOf('[')
  let start: number
  let end: number
  if (arrStart !== -1 && (objStart === -1 || arrStart < objStart)) {
    start = arrStart
    end = s.lastIndexOf(']')
  } else {
    start = objStart
    end = s.lastIndexOf('}')
  }
  if (start === -1 || end === -1 || end <= start) throw new Error('no JSON found')
  return JSON.parse(s.slice(start, end + 1)) as T
}

async function callJson<T>(prompt: string): Promise<T> {
  const routes = [() => callProxy(prompt), () => callProxy(prompt), () => callPollinations(prompt)]
  let lastError: unknown = null
  for (const route of routes) {
    try {
      const raw = await route()
      return extractJson<T>(raw)
    } catch (err) {
      lastError = err
      console.warn('[sermon-to-study] route failed:', err)
    }
  }
  throw lastError instanceof Error ? lastError : new Error('all routes failed')
}

const SERMON_RULES = `Rules: stay faithful to the sermon's actual message; do not invent claims it does not make. Warm, plain language for everyday believers. Reply with ONLY valid JSON, no markdown, no commentary.`

function summaryPrompt(sermon: string): string {
  return `You are a careful ministry assistant. Read this sermon and reply with ONLY a JSON object:
{"title":"short sermon title","summary":"plain-language summary in 4-6 sentences","keyTakeaway":"one sentence the congregation should carry into the week","socialPost":"warm shareable social post under 280 characters with 2-3 fitting hashtags"}
${SERMON_RULES}

SERMON:
${sermon}`
}

function versesPrompt(sermon: string): string {
  return `You are a careful ministry assistant. Read this sermon and reply with ONLY a JSON array of exactly 4 objects:
[{"ref":"Book 1:2","text":"short accurate quotation of the verse","why":"one sentence on why it fits the sermon"}]
Verses must genuinely fit the sermon's themes. Prefer well-known verses. ${SERMON_RULES}

SERMON:
${sermon}`
}

function questionsPrompt(sermon: string): string {
  return `You are a careful ministry assistant. Read this sermon and reply with ONLY a JSON array of exactly 6 strings: small-group discussion questions that move from understanding the message to personal application. ${SERMON_RULES}

SERMON:
${sermon}`
}

function devotionalPrompt(sermon: string, days: string): string {
  return `You are a careful ministry assistant. Read this sermon and reply with ONLY a JSON array of devotional entries for ${days}:
[{"day":"Day 1","title":"short theme","verse":"Book 1:2","reflection":"reflection tying the verse to the sermon, maximum 45 words","prayer":"a prayer, maximum 30 words"}]
${SERMON_RULES}

SERMON:
${sermon}`
}

interface SummaryPart {
  title: string
  summary: string
  keyTakeaway?: string
  socialPost?: string
}

export async function generateStudyPack(
  sermon: string,
  onStatus?: (msg: string) => void,
): Promise<StudyPack> {
  const text = sermon.slice(0, MAX_INPUT_CHARS)

  // Gentle waves: free models rate-limit bursts, so never fire all five at once.
  onStatus?.('Reading the sermon and writing the summary…')
  const summaryPart = await callJson<SummaryPart>(summaryPrompt(text))

  onStatus?.('Finding key verses and discussion questions…')
  const [versesRaw, questionsRaw] = await Promise.all([
    callJson<Verse[]>(versesPrompt(text)),
    callJson<string[]>(questionsPrompt(text)),
  ])

  onStatus?.('Building your 5-day devotional plan…')
  const [dev1, dev2] = await Promise.all([
    callJson<DevotionalDay[]>(devotionalPrompt(text, 'Day 1, Day 2 and Day 3 (exactly 3 entries)')),
    callJson<DevotionalDay[]>(devotionalPrompt(text, 'Day 4 and Day 5 (exactly 2 entries)')),
  ])

  const devotional = [...dev1, ...dev2].slice(0, 5).map((d, i) => ({
    day: `Day ${i + 1}`,
    title: String(d?.title ?? ''),
    verse: String(d?.verse ?? ''),
    reflection: String(d?.reflection ?? ''),
    prayer: String(d?.prayer ?? ''),
  }))

  if (!summaryPart?.summary || !Array.isArray(versesRaw) || !Array.isArray(questionsRaw) || devotional.length < 5) {
    throw new Error('incomplete study pack')
  }

  return {
    title: String(summaryPart.title ?? 'Sermon Study Pack'),
    summary: String(summaryPart.summary),
    keyTakeaway: String(summaryPart.keyTakeaway ?? ''),
    verses: versesRaw.slice(0, 6).map((v) => ({
      ref: String(v?.ref ?? ''),
      text: String(v?.text ?? ''),
      why: String(v?.why ?? ''),
    })),
    questions: questionsRaw.slice(0, 8).map((q) => String(q)),
    devotional,
    socialPost: String(summaryPart.socialPost ?? ''),
  }
}
