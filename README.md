# Sermon to Study

**Turn Sunday's sermon into a week of discipleship.**

Paste a sermon transcript or preaching notes, and Sermon to Study generates a complete study pack for the week ahead:

1. **Plain-language summary** of the sermon
2. **Key Bible verses** with references and why they fit
3. **Small-group discussion questions** that move from understanding to application
4. **A 5-day devotional plan** — one verse, reflection and prayer per day
5. **A shareable social post** to invite others in

Built for the **AI for Church Hackathon 2026** (Discipleship & Spiritual Growth track).

## Why it exists

Most sermons are heard once and forgotten by Wednesday. Small-group leaders then spend hours turning notes into study material. Sermon to Study closes that gap in under a minute, so the message keeps working all week — in groups, in families, and in personal devotion.

## Responsible AI

- Verses are quoted briefly with references so every word can be verified in a Bible. Always read in context before teaching.
- The tool drafts; pastors and leaders decide what is shared. Nothing is published automatically.
- Sermon text is used only to generate the pack and is not stored by this app.
- The app is honest that AI wrote the draft, and recommends telling your group the same.

## Tech

- Vite + React + TypeScript, static site (GitHub Pages)
- Multi-model AI fallback chain (primary proxy → free backup → retry) so generation keeps working if one model is busy
- No API keys in the client; provider keys live server-side in the proxy
- Print-ready study sheet via print CSS

## Run locally

```bash
npm install
npm run dev
```

## License

MIT
