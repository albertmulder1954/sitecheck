# SiteCheck — Claude Code Instructions

## Project
Next.js 14 (Page Router) app die willekeurige URLs analyseert op inhoudskwaliteit via Claude AI.
Gebouwd door Albert Mulder / WorldEmp India. Stack: Next.js, React 18, Anthropic SDK.

## Architectuur
```
pages/index.js        — Frontend UI (dark theme, groen accent #5ec46a)
pages/_app.js         — App wrapper + Google Fonts (DM Mono, Fraunces)
pages/api/check.js    — Server-side proxy naar Anthropic API
styles/globals.css    — Globale stijlen (dark background #0d0f0e)
```

## Hoe het werkt
1. Browser POST naar `/api/check` met `{ url, checks[] }`
2. Server haalt de URL op via `fetch()` en strippet de HTML naar platte tekst
3. Tekst (max 12.000 tekens) wordt als user message naar Claude gestuurd
4. Claude retourneert gestructureerde JSON (titel, items, conclusie)
5. Frontend rendert de bevindingen gesorteerd op ernst

## Checktypen
| Key | Beschrijving |
|---|---|
| `spelling` | Spelling, grammatica, taalfouten |
| `feiten` | Feitelijke juistheid |
| `ui` | UI-teksten, labels, knoppen |
| `volledigheid` | Ontbrekende informatie |
| `consistentie` | Terminologie, toon, stijl |

## Ernstniveaus
`fout` (rood) → `waarschuwing` (geel) → `info` (blauw) → `ok` (groen)

## Environment
- `ANTHROPIC_API_KEY` — vereist, server-side only (nooit in de browser)
- Lokaal: `.env.local` (staat in `.gitignore`)
- Productie: Vercel Environment Variable

## Model & Caching
- Model: `claude-sonnet-4-6`
- Prompt caching: `cache_control: { type: 'ephemeral' }` op system prompt
- Max tokens: 4096

## Lokaal draaien
```powershell
cd "C:\Users\alber\Work\Active\site cheker\sitecheck"
npm install
# Zet ANTHROPIC_API_KEY in .env.local
npm run dev   # → http://localhost:3000
```

## Deployen
```bash
vercel --prod
# Of via GitHub + Vercel auto-deploy
```

## Stijlconventies
- Geen TypeScript — gewone JS
- Inline styles in React (geen CSS modules)
- Geen Tailwind
- Fonts: DM Mono (monospace), Fraunces (serif headers)
