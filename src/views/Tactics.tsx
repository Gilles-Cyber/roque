import { useEffect, useMemo, useState } from 'preact/hooks'
import { Icon } from '../components/Icon'
import { Trainer, type TrainerResult } from '../components/Trainer'
import { LEVELS, THEMES, themeLabel } from '../data/themes'
import { rate, recordPuzzle, useProgress } from '../lib/progress'
import { sound } from '../lib/sound'

type Puzzle = [id: string, fen: string, moves: string, rating: number, themes: string]

let cache: Puzzle[] | null = null
async function loadPuzzles(): Promise<Puzzle[]> {
  cache ??= (await import('../data/gen/puzzles.json')).default as unknown as Puzzle[]
  return cache
}

export default function Tactics() {
  const p = useProgress()
  const [all, setAll] = useState<Puzzle[] | null>(cache)
  const [failed, setFailed] = useState(false)
  const [theme, setTheme] = useState<string>('')
  const [level, setLevel] = useState<number>(0) // 0 : adapté à ton classement
  const [current, setCurrent] = useState<Puzzle | null>(null)
  const [result, setResult] = useState<TrainerResult | null>(null)

  useEffect(() => {
    if (!all) loadPuzzles().then(setAll).catch(() => setFailed(true))
  }, [])

  const pool = useMemo(() => {
    if (!all) return []
    const band = LEVELS.find((l) => l.id === level)
    const lo = band ? band.min : p.puzzleRating - 250
    const hi = band ? band.max : p.puzzleRating + 250
    return all.filter((z) => z[3] >= lo && z[3] < hi && (!theme || z[4].split(' ').includes(theme)))
  }, [all, theme, level, p.puzzleRating])

  function pick() {
    if (pool.length === 0) return setCurrent(null)
    const fresh = pool.filter((z) => !p.puzzlesSolved.includes(z[0]) && z[0] !== current?.[0])
    const from = fresh.length ? fresh : pool
    setResult(null)
    setCurrent(from[Math.floor(Math.random() * from.length)])
  }

  useEffect(() => {
    if (all) pick()
  }, [all, theme, level])

  const line = current ? current[2].split(' ') : []
  const side = current ? (current[1].split(' ')[1] === 'w' ? 'b' : 'w') : 'w'

  return (
    <div class="page">
      <header class="page-head">
        <h1>Tactiques</h1>
        <p class="lead">Exercices tirés de la base libre de Lichess. Ton classement : <b>{p.puzzleRating}</b></p>
      </header>
      <div class="filters">
        <label>
          <span>Thème</span>
          <select value={theme} onChange={(e) => setTheme((e.target as HTMLSelectElement).value)}>
            <option value="">Tous les thèmes</option>
            {THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
                {rate(p.themes[t.id]) !== null ? ` (${rate(p.themes[t.id])} %)` : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Niveau</span>
          <select value={level} onChange={(e) => setLevel(Number((e.target as HTMLSelectElement).value))}>
            <option value={0}>Adapté à mon classement</option>
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label} ({l.min || '< '}{l.min ? '–' : ''}{l.max < 4000 ? l.max : '+'})
              </option>
            ))}
          </select>
        </label>
      </div>
      {failed && <p class="error" role="alert">Les exercices n’ont pas pu être chargés (connexion ?).</p>}
      {!all && !failed && <div class="loading" role="status">Chargement des exercices (≈ 80 Ko)…</div>}
      {all && !current && <div class="empty card"><p>Aucun exercice pour ce filtre. Essaie un autre niveau.</p></div>}
      {current && (
        <div class="play-grid">
          <div class="board-col">
            <Trainer
              key={current[0]}
              startFen={current[1]}
              line={line}
              side={side}
              skip={1}
              prompt={`Les ${side === 'w' ? 'Blancs' : 'Noirs'} jouent et gagnent.`}
              alsoAccept={(after, i) => i === line.length - 1 && after.isCheckmate()}
              onDone={(r) => {
                setResult(r)
                recordPuzzle(current[0], current[3], current[4].split(' ').filter(Boolean), r.errors === 0)
                if (r.errors === 0) sound.good()
              }}
              label="Exercice tactique"
            />
          </div>
          <aside class="panel">
            <div class="card-inner">
              <p class="eyebrow">Exercice {current[0]} · difficulté {current[3]}</p>
              <p class="chips">
                {result
                  ? current[4].split(' ').filter(Boolean).map((t) => <span key={t} class="chip">{themeLabel(t)}</span>)
                  : <span class="muted small">Thèmes cachés jusqu’à la fin.</span>}
              </p>
            </div>
            {result && (
              <div class={`result ${result.errors === 0 ? 'r-win' : 'r-draw'}`} role="status">
                <strong>{result.errors === 0 ? 'Réussi du premier coup !' : 'Résolu avec aide.'}</strong>
                <p>Classement : {p.puzzleRating}</p>
              </div>
            )}
            <div class="row">
              <button class="btn primary" type="button" onClick={pick}>
                {result ? 'Exercice suivant' : 'Passer'} <Icon name="arrow" />
              </button>
              <a class="btn ghost" href={`https://lichess.org/training/${current[0]}`} target="_blank" rel="noopener noreferrer">
                Voir sur Lichess
              </a>
            </div>
            <p class="muted small">{pool.length} exercices dans ce filtre.</p>
          </aside>
        </div>
      )}
    </div>
  )
}
