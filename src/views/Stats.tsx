import { Icon } from '../components/Icon'
import { REPERTOIRE } from '../data/repertoire'
import { THEMES } from '../data/themes'
import { TRAPS } from '../data/traps'
import { levelById } from '../lib/levels'
import { translate } from '../lib/openings'
import { rate, resetProgress, streak, today, useProgress, type Score } from '../lib/progress'

function Bar({ label, score, href }: { label: string; score?: Score; href?: string }) {
  const r = rate(score)
  const total = score ? score.ok + score.ko : 0
  const body = (
    <>
      <span class="bar-label">{label}</span>
      <span class="bar">
        <span style={{ width: `${r ?? 0}%` }} class={r === null ? '' : r >= 80 ? 'hi' : r >= 50 ? 'mid' : 'lo'} />
      </span>
      <span class="bar-val">{r === null ? '—' : `${r} %`}<small>{total ? ` · ${total}` : ''}</small></span>
    </>
  )
  return href ? <a class="bar-row" href={href}>{body}</a> : <div class="bar-row">{body}</div>
}

export default function Stats() {
  const p = useProgress()
  const days = streak(p.days)
  const set = new Set(p.days)
  // Calendrier des 12 dernières semaines.
  const cells: { d: string; on: boolean }[] = []
  const now = new Date()
  for (let i = 83; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    cells.push({ d: today(d), on: set.has(today(d)) })
  }
  const best = (() => {
    let run = 0
    let max = 0
    const sorted = [...p.days].sort()
    sorted.forEach((d, i) => {
      const prev = i > 0 ? new Date(sorted[i - 1]) : null
      const cur = new Date(d)
      run = prev && Math.round((cur.getTime() - prev.getTime()) / 86_400_000) === 1 ? run + 1 : 1
      max = Math.max(max, run)
    })
    return max
  })()
  const wins = p.games.filter((g) => g.result === 'win').length

  function exportData() {
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `roque-progression-${today()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div class="page">
      <header class="page-head">
        <h1>Progrès</h1>
        <p class="lead">Tout est enregistré sur cet appareil uniquement.</p>
      </header>
      <section class="kpis">
        <div class="kpi card"><Icon name="flame" /><strong>{days}</strong><span>jours de suite</span></div>
        <div class="kpi card"><strong>{best}</strong><span>meilleure série</span></div>
        <div class="kpi card"><strong>{p.puzzleRating}</strong><span>classement tactique</span></div>
        <div class="kpi card"><strong>{wins}/{p.games.length}</strong><span>parties gagnées</span></div>
      </section>

      <section class="card">
        <h2 class="h3">Activité (12 semaines)</h2>
        <div class="heat" role="img" aria-label={`${p.days.length} jours d’entraînement au total`}>
          {cells.map((c) => <span key={c.d} class={c.on ? 'on' : ''} title={c.d} />)}
        </div>
      </section>

      <div class="two">
        <section class="card">
          <h2 class="h3">Ouvertures</h2>
          {REPERTOIRE.map((l) => (
            <Bar key={l.id} label={`${l.color === 'w' ? '♔' : '♚'} ${translate(l.name)}`} score={p.lines[l.id]} href={`#/ouvertures/${l.id}`} />
          ))}
        </section>
        <section class="card">
          <h2 class="h3">Thèmes tactiques</h2>
          {THEMES.map((t) => <Bar key={t.id} label={t.label} score={p.themes[t.id]} />)}
          <h2 class="h3 mt">Pièges</h2>
          {TRAPS.map((t) => <Bar key={t.id} label={t.name} score={p.traps[t.id]} href={`#/pieges/${t.id}/trouve`} />)}
        </section>
      </div>

      <section class="card">
        <h2 class="h3">Dernières parties</h2>
        {p.games.length === 0 ? (
          <p class="muted">Aucune partie pour l’instant. <a href="#/jouer">Joue contre le bot</a>.</p>
        ) : (
          <table class="games">
            <thead>
              <tr><th>Date</th><th>Résultat</th><th>Niveau</th><th class="hide-sm">Ouverture</th><th>Fautes</th></tr>
            </thead>
            <tbody>
              {p.games.slice(0, 15).map((g) => (
                <tr key={g.date}>
                  <td>{new Date(g.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</td>
                  <td class={`r-${g.result}`}>{g.result === 'win' ? 'Victoire' : g.result === 'loss' ? 'Défaite' : 'Nulle'}</td>
                  <td>{levelById(g.level).name}</td>
                  <td class="hide-sm">{g.opening ? translate(g.opening) : '—'}</td>
                  <td>{g.blunders === undefined ? '—' : `${g.blunders} gaffe${g.blunders > 1 ? 's' : ''}, ${g.mistakes} err.`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section class="row">
        <button class="btn" type="button" onClick={exportData}><Icon name="download" /> Sauvegarder ma progression</button>
        <button
          class="btn danger"
          type="button"
          onClick={() => confirm('Effacer toute ta progression sur cet appareil ? C’est définitif.') && resetProgress()}
        >
          Tout effacer
        </button>
      </section>
    </div>
  )
}
