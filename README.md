# Sitecheck

URL-inhoud controleren met Claude AI — standalone Next.js app, Vercel-ready.

## Lokaal draaien

1. **Installeer dependencies**
   ```bash
   npm install
   ```

2. **Stel je API-sleutel in**

   Kopieer `.env.local` en vul je sleutel in:
   ```bash
   cp .env.local .env.local
   ```
   Bewerk `.env.local`:
   ```
   ANTHROPIC_API_KEY=sk-ant-jouw-sleutel-hier
   ```
   Haal een sleutel op via: https://console.anthropic.com/settings/keys

3. **Start de dev-server**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000

## Deployen op Vercel

1. Push het project naar een GitHub-repository
2. Ga naar https://vercel.com/new en importeer de repo
3. Voeg de environment variable toe:
   - **Key:** `ANTHROPIC_API_KEY`
   - **Value:** jouw Anthropic API-sleutel
4. Klik Deploy

De API-sleutel blijft altijd server-side — nooit zichtbaar in de browser.

## Projectstructuur

```
sitecheck/
├── pages/
│   ├── api/
│   │   └── check.js      # Server-side proxy naar Anthropic API
│   ├── _app.js           # Next.js app wrapper
│   └── index.js          # Frontend UI
├── styles/
│   └── globals.css
├── .env.local            # API-sleutel (nooit in git!)
├── .gitignore
├── next.config.js
└── package.json
```

## Hoe het werkt

```
Browser → POST /api/check → server (Node.js) → Anthropic API → JSON terug → UI
```

De backend (`pages/api/check.js`) gebruikt de Anthropic SDK met de `web_search` tool:
Claude haalt de URL op, analyseert de inhoud en geeft een gestructureerd JSON-rapport terug.
