// pages/api/check.js
// Server-side proxy: API-sleutel blijft veilig op de server.
// Vercel Environment Variable: ANTHROPIC_API_KEY

import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `Je bent een nauwkeurige inhoudsreviewer voor webapplicaties.
Je krijgt de paginatekst aangeleverd — analyseer die op de gevraagde aspecten.

Reageer UITSLUITEND met geldige JSON — geen uitleg, geen markdown, geen backticks.

Formaat:
{
  "titel": "paginatitel of domeinnaam",
  "samenvatting": "1-2 zinnen over de pagina",
  "oordeel": "goed" of "aandacht_nodig" of "problemen_gevonden",
  "items": [
    {
      "ernst": "fout" of "waarschuwing" of "info" of "ok",
      "categorie": "spelling" of "feiten" of "ui" of "volledigheid" of "consistentie",
      "beschrijving": "duidelijke omschrijving",
      "citaat": "exacte tekst uit pagina, max 80 tekens (of lege string)",
      "suggestie": "verbeteringsuggestie (of lege string)"
    }
  ],
  "conclusie": "2-3 zinnen overall conclusie"
}
Max 15 items. Geef ook positieve bevindingen (ernst: "ok").`

const CHECK_DESCRIPTIONS = {
  spelling:     'spelling, grammatica en taalfouten',
  feiten:       'feitelijke onjuistheden of misleidende beweringen',
  ui:           'verwarrende UI-teksten, labels, knoppen of placeholders',
  volledigheid: 'ontbrekende informatie of lege secties',
  consistentie: 'inconsistenties in terminologie, toon of stijl',
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { url, checks } = req.body

  if (!url || !checks?.length) {
    return res.status(400).json({ error: 'url en checks zijn verplicht' })
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY niet ingesteld op de server' })
  }

  // Haal de pagina server-side op (geen CORS-probleem, API-sleutel veilig)
  let pageText
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    const pageRes = await fetch(url, {
      headers: { 'User-Agent': 'SiteCheck/1.0 (content review bot)' },
      signal: controller.signal,
    })
    clearTimeout(timeout)

    if (!pageRes.ok) {
      return res.status(502).json({ error: `Pagina niet bereikbaar: HTTP ${pageRes.status}` })
    }

    const html = await pageRes.text()
    pageText = stripHtml(html).slice(0, 12000)

    if (!pageText || pageText.length < 50) {
      return res.status(502).json({ error: 'Pagina bevat geen leesbare tekst' })
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      return res.status(504).json({ error: 'Pagina reageerde niet binnen 10 seconden' })
    }
    return res.status(502).json({ error: `Pagina ophalen mislukt: ${err.message}` })
  }

  const activeDescs = checks.map(c => '- ' + (CHECK_DESCRIPTIONS[c] || c)).join('\n')
  const userMsg = `URL: ${url}\n\nControles:\n${activeDescs}\n\nPaginatekst:\n${pageText}`

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: userMsg }],
    })

    const finalText = (response.content || [])
      .filter(b => b.type === 'text')
      .map(b => b.text)
      .join('')

    if (!finalText) {
      return res.status(502).json({ error: 'Geen tekstrespons van Claude ontvangen' })
    }

    // Robuust JSON parsen — verwijder eventuele markdown-wrappers
    const clean = finalText.replace(/```[\w]*\n?/g, '').replace(/```/g, '').trim()
    const start = clean.indexOf('{')
    const end = clean.lastIndexOf('}')
    if (start < 0 || end < start) {
      return res.status(502).json({ error: 'Geen geldig JSON-object in Claude-respons', raw: finalText.slice(0, 500) })
    }

    const result = JSON.parse(clean.slice(start, end + 1))
    return res.status(200).json(result)

  } catch (err) {
    console.error('Claude API fout:', err)
    return res.status(500).json({ error: err.message || 'Onbekende serverfout' })
  }
}
