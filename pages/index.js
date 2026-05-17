import { useState } from 'react'

const CHECKS = [
  { value: 'spelling',     label: 'Spelling & grammatica' },
  { value: 'feiten',       label: 'Feitelijke juistheid' },
  { value: 'ui',           label: 'UI-teksten & labels' },
  { value: 'volledigheid', label: 'Volledigheid' },
  { value: 'consistentie', label: 'Consistentie' },
]

const CLASS_MAP = { fout: 'e', waarschuwing: 'w', info: 'i', ok: 'k' }
const BADGE_MAP = { fout: 'Fout', waarschuwing: 'Waarschuwing', info: 'Info', ok: 'Goed' }
const CAT_MAP   = { spelling: 'Spelling', feiten: 'Feiten', ui: 'UI', volledigheid: 'Volledigheid', consistentie: 'Consistentie' }

function esc(s) {
  return String(s ?? '')
}

export default function Home() {
  const [url, setUrl] = useState('https://pa-copilot-assist.vercel.app/')
  const [activeChecks, setActiveChecks] = useState(CHECKS.map(c => c.value))
  const [loading, setLoading] = useState(false)
  const [logLines, setLogLines] = useState([])
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  function toggleCheck(value) {
    setActiveChecks(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    )
  }

  function addLog(msg, type = '') {
    setLogLines(prev => [...prev, { msg, type }])
  }

  async function startCheck() {
    if (!url.trim()) return
    if (!activeChecks.length) { alert('Selecteer minimaal één controletype.'); return }

    setLoading(true)
    setLogLines([])
    setResult(null)
    setError(null)

    addLog('Verzoek versturen naar server...')

    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), checks: activeChecks }),
      })

      addLog('Server analyseert pagina via Claude...')

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`)
      }

      const count = data.items?.length ?? 0
      addLog(`Klaar — ${count} bevinding${count === 1 ? '' : 'en'} gevonden.`, 'done')
      setResult(data)
    } catch (err) {
      addLog('Fout: ' + err.message, 'err')
      setError(err.message)
    }

    setLoading(false)
  }

  const counts = result ? {
    fout:       (result.items || []).filter(i => i.ernst === 'fout').length,
    waarschuwing:(result.items || []).filter(i => i.ernst === 'waarschuwing').length,
    info:       (result.items || []).filter(i => i.ernst === 'info').length,
    ok:         (result.items || []).filter(i => i.ernst === 'ok').length,
  } : null

  const sortedItems = result
    ? [...(result.items || [])].sort((a, b) => {
        const order = { fout: 0, waarschuwing: 1, info: 2, ok: 3 }
        return (order[a.ernst] ?? 9) - (order[b.ernst] ?? 9)
      })
    : []

  return (
    <div style={{ width: '100%', maxWidth: 760 }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontFamily: "'Fraunces', Georgia, serif", fontSize: 28, fontWeight: 600, letterSpacing: '-0.5px', marginBottom: 4 }}>
          site<span style={{ color: '#5ec46a' }}>check</span>
        </div>
        <div style={{ color: '#5a635c', fontSize: 11, letterSpacing: '.5px', textTransform: 'uppercase' }}>
          URL-inhoud controleren met Claude AI
        </div>
      </div>

      {/* Input card */}
      <div style={styles.card}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="url"
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !loading && startCheck()}
            placeholder="https://jouw-app.vercel.app/"
            style={styles.input}
          />
          <button
            onClick={startCheck}
            disabled={loading}
            style={{ ...styles.btn, opacity: loading ? 0.4 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Bezig…' : 'Controleer'}
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 12 }}>
          {CHECKS.map(c => {
            const on = activeChecks.includes(c.value)
            return (
              <button
                key={c.value}
                onClick={() => toggleCheck(c.value)}
                style={{
                  ...styles.chip,
                  borderColor: on ? '#5ec46a' : '#2a2e2b',
                  color: on ? '#5ec46a' : '#5a635c',
                  background: on ? 'rgba(94,196,106,0.1)' : '#1c1f1d',
                }}
              >
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor', flexShrink: 0, display: 'inline-block' }} />
                {c.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Log */}
      {logLines.length > 0 && (
        <div style={{ ...styles.card, marginTop: 14, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '10px 18px', borderBottom: '1px solid #2a2e2b', fontSize: 11, color: '#5a635c', textTransform: 'uppercase', letterSpacing: '.5px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: loading ? '#5ec46a' : '#3a3f3c', display: 'inline-block', animation: loading ? 'blink .8s infinite' : 'none' }} />
            {loading ? 'Analyseren…' : 'Analyse voltooid'}
          </div>
          <div style={{ padding: '14px 18px', fontSize: 12, color: '#8a9489', lineHeight: 1.9, maxHeight: 140, overflowY: 'auto' }}>
            {logLines.map((l, i) => (
              <div key={i} style={{ color: l.type === 'done' ? '#5ec46a' : l.type === 'err' ? '#d95f5f' : '#8a9489' }}>
                › {l.msg}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resultaten */}
      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>

          {/* Samenvatting */}
          <div style={{ ...styles.card, display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            {[
              { val: counts.fout,        cls: '#d95f5f', lbl: 'Fouten' },
              { val: counts.waarschuwing, cls: '#e6a817', lbl: 'Waarschuwingen' },
              { val: counts.info,         cls: '#4a9fd4', lbl: 'Opmerkingen' },
              { val: counts.ok,           cls: '#5ec46a', lbl: 'Goed' },
            ].map(s => (
              <div key={s.lbl}>
                <div style={{ fontFamily: "'Fraunces', Georgia, serif", fontSize: 26, fontWeight: 600, color: s.cls, lineHeight: 1 }}>{s.val}</div>
                <div style={{ fontSize: 10, color: '#5a635c', textTransform: 'uppercase', letterSpacing: '.4px', marginTop: 2 }}>{s.lbl}</div>
              </div>
            ))}
            <div style={{ marginLeft: 'auto', maxWidth: 280 }}>
              <div style={{ fontSize: 12, color: '#8a9489', lineHeight: 1.5 }}>{esc(result.samenvatting)}</div>
              <div style={{ fontSize: 11, color: '#5a635c', marginTop: 3 }}>{esc(result.titel)}</div>
            </div>
          </div>

          {/* Items */}
          {sortedItems.map((item, i) => {
            const cl = CLASS_MAP[item.ernst] || 'i'
            const borderColor = { e: '#d95f5f', w: '#e6a817', i: '#4a9fd4', k: '#5ec46a' }[cl]
            const bgColor     = { e: 'rgba(217,95,95,.07)', w: 'rgba(230,168,23,.07)', i: 'rgba(74,159,212,.07)', k: 'rgba(94,196,106,.07)' }[cl]
            const badgeBg     = { e: 'rgba(217,95,95,.15)', w: 'rgba(230,168,23,.15)', i: 'rgba(74,159,212,.15)', k: 'rgba(94,196,106,.15)' }[cl]

            return (
              <div key={i} style={{ borderRadius: 10, padding: '14px 16px', border: `1px solid ${borderColor}33`, borderLeft: `3px solid ${borderColor}`, background: bgColor }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginBottom: 5 }}>
                  <span style={{ fontSize: 9, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.6px', padding: '2px 7px', borderRadius: 4, background: badgeBg, color: borderColor }}>
                    {BADGE_MAP[item.ernst] || item.ernst}
                  </span>
                  <span style={{ fontSize: 10, color: '#5a635c', textTransform: 'uppercase', letterSpacing: '.3px' }}>
                    {CAT_MAP[item.categorie] || item.categorie}
                  </span>
                  <span style={{ fontSize: 13, color: '#e8ede9', flex: 1 }}>{esc(item.beschrijving)}</span>
                </div>
                {item.citaat && (
                  <div style={{ fontSize: 11, color: '#5a635c', marginTop: 5, paddingLeft: 10, borderLeft: '2px solid #3a3f3c', fontStyle: 'italic' }}>
                    "{esc(item.citaat)}"
                  </div>
                )}
                {item.suggestie && (
                  <div style={{ fontSize: 12, color: '#8a9489', marginTop: 7 }}>
                    <strong style={{ color: '#5ec46a' }}>Suggestie:</strong> {esc(item.suggestie)}
                  </div>
                )}
              </div>
            )
          })}

          {/* Conclusie */}
          {result.conclusie && (
            <div style={{ ...styles.card, fontFamily: "'Fraunces', Georgia, serif", fontSize: 15, lineHeight: 1.65, color: '#8a9489' }}>
              {result.conclusie}
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:.2} }
        input::placeholder { color: #5a635c; }
        input:focus { outline: none; border-color: #5ec46a !important; }
      `}</style>
    </div>
  )
}

const styles = {
  card: {
    background: '#151816',
    border: '1px solid #2a2e2b',
    borderRadius: 10,
    padding: '18px',
  },
  input: {
    flex: 1,
    background: '#1c1f1d',
    border: '1px solid #2a2e2b',
    borderRadius: 8,
    color: '#e8ede9',
    fontFamily: "'DM Mono', monospace",
    fontSize: 13,
    padding: '10px 14px',
    transition: 'border-color .2s',
    width: '100%',
  },
  btn: {
    background: '#5ec46a',
    border: 'none',
    borderRadius: 8,
    color: '#0d2610',
    fontFamily: "'DM Mono', monospace",
    fontSize: 13,
    fontWeight: 500,
    padding: '10px 20px',
    whiteSpace: 'nowrap',
    transition: 'opacity .15s',
  },
  chip: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    borderRadius: 20,
    padding: '4px 11px',
    fontSize: 11,
    cursor: 'pointer',
    border: '1px solid',
    transition: 'all .15s',
    fontFamily: "'DM Mono', monospace",
  },
}
