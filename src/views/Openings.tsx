import { useMemo, useState } from 'preact/hooks'
import { Board } from '../components/Board'
import { Icon } from '../components/Icon'
import { MoveList } from '../components/MoveList'
import { OpeningLabel } from '../components/OpeningLabel'
import { Trainer, type TrainerResult } from '../components/Trainer'
import { REPERTOIRE, type Line } from '../data/repertoire'
import { Chess, frSan, parsePgnMoves, START, uci } from '../lib/chess'
import { translate } from '../lib/openings'
import { rate, recordLine, useProgress } from '../lib/progress'
import { dueLabel, isDue } from '../lib/srs'

function lineData(line: Line) {
  const chess = new Chess()
  const ucis: string[] = []
  const fens = [chess.fen()]
  for (const san of parsePgnMoves(line.pgn)) {
    ucis.push(uci(chess.move(san)))
    fens.push(chess.fen())
  }
  return { ucis, fens, sans: parsePgnMoves(line.pgn) }
}

export default function Openings({ params }: { params: string[] }) {
  if (params[0] === 'revision') return <Review />
  const line = REPERTOIRE.find((l) => l.id === params[0])
  if (line) return <LineView line={line} mode={params[1] === 'entrainement' ? 'drill' : 'learn'} />
  return <List />
}

function List() {
  const p = useProgress()
  const [color, setColor] = useState<'w' | 'b'>('w')
  const lines = REPERTOIRE.filter((l) => l.color === color)
  const groups = [...new Set(lines.map((l) => l.group))]
  const due = REPERTOIRE.filter((l) => p.cards[l.id] && isDue(p.cards[l.id])).length
  return (
    <div class="page">
      <header class="page-head">
        <h1>Répertoire d’ouvertures</h1>
        <p class="lead">Apprends une ligne, puis rejoue-la de mémoire. Celles que tu rates reviennent plus souvent.</p>
      </header>
      {due > 0 && (
        <a class="card due-banner" href="#/ouvertures/revision">
          <strong>{due} ligne{due > 1 ? 's' : ''} à revoir</strong>
          <span class="btn primary">Réviser <Icon name="arrow" /></span>
        </a>
      )}
      <div class="seg wide" role="tablist" aria-label="Couleur">
        <button role="tab" type="button" aria-selected={color === 'w'} class={color === 'w' ? 'on' : ''} onClick={() => setColor('w')}>
          Avec les Blancs
        </button>
        <button role="tab" type="button" aria-selected={color === 'b'} class={color === 'b' ? 'on' : ''} onClick={() => setColor('b')}>
          Avec les Noirs
        </button>
      </div>
      {groups.map((g) => (
        <section key={g} class="group">
          <h2 class="h3">{g}</h2>
          <div class="list">
            {lines
              .filter((l) => l.group === g)
              .map((l) => {
                const card = p.cards[l.id]
                const r = rate(p.lines[l.id])
                const status = dueLabel(card)
                return (
                  <a key={l.id} class="line-card card" href={`#/ouvertures/${l.id}`}>
                    <div>
                      <h3>{translate(l.name)}</h3>
                      <p class="pgn">{parsePgnMoves(l.pgn).slice(0, 8).map(frSan).join(' ')}…</p>
                    </div>
                    <div class="meta">
                      <span class={`chip ${status === 'À revoir' ? 'warn' : status === 'Nouvelle' ? '' : 'ok'}`}>{status}</span>
                      {r !== null && <span class="muted small">{r} % réussi</span>}
                    </div>
                  </a>
                )
              })}
          </div>
        </section>
      ))}
      <p class="muted small source">Lignes et noms tirés de la base libre Lichess chess-openings (CC0).</p>
    </div>
  )
}

function LineView({ line, mode }: { line: Line; mode: 'learn' | 'drill' }) {
  const data = useMemo(() => lineData(line), [line])
  const [ply, setPly] = useState(data.sans.length)
  const [fens, setFens] = useState<string[]>([START])
  const [result, setResult] = useState<TrainerResult | null>(null)
  const [round, setRound] = useState(0)
  const side = line.color
  const last = ply > 0 ? new Chess(data.fens[ply - 1]).move(data.sans[ply - 1]) : null

  return (
    <div class="page">
      <a class="back" href="#/ouvertures">
        <Icon name="back" /> Répertoire
      </a>
      <header class="page-head">
        <p class="eyebrow">{line.color === 'w' ? 'Blancs' : 'Noirs'} · {line.group}</p>
        <h1>{translate(line.name)}</h1>
      </header>
      <div class="seg" role="tablist">
        <a role="tab" aria-selected={mode === 'learn'} class={mode === 'learn' ? 'on' : ''} href={`#/ouvertures/${line.id}`}>
          Découvrir
        </a>
        <a role="tab" aria-selected={mode === 'drill'} class={mode === 'drill' ? 'on' : ''} href={`#/ouvertures/${line.id}/entrainement`}>
          De mémoire
        </a>
      </div>
      <div class="play-grid">
        <div class="board-col">
          {mode === 'learn' ? (
            <Board fen={data.fens[ply]} orientation={side} lastMove={last ? [last.from, last.to] : null} label={`Ligne ${line.name}`} />
          ) : (
            <Trainer
              key={round}
              startFen={START}
              line={data.ucis}
              side={side}
              onPly={(_, f) => setFens(f)}
              onDone={(r) => {
                setResult(r)
                recordLine(line.id, r.errors)
              }}
              label={`Entraînement ${line.name}`}
            />
          )}
        </div>
        <aside class="panel">
          <OpeningLabel fens={mode === 'learn' ? data.fens.slice(0, ply + 1) : fens} />
          <div class="plan card-inner">
            <h2 class="h4">Le plan</h2>
            <p>{line.plan}</p>
          </div>
          {mode === 'learn' ? (
            <>
              <MoveList sans={data.sans} current={ply - 1} onSelect={(i) => setPly(i + 1)} />
              <div class="nav-moves">
                <button class="btn icon" type="button" aria-label="Début" onClick={() => setPly(0)}>
                  <Icon name="first" />
                </button>
                <button class="btn icon" type="button" aria-label="Coup précédent" onClick={() => setPly((p) => Math.max(0, p - 1))}>
                  <Icon name="prev" />
                </button>
                <button class="btn icon" type="button" aria-label="Coup suivant" onClick={() => setPly((p) => Math.min(data.sans.length, p + 1))}>
                  <Icon name="next" />
                </button>
                <button class="btn icon" type="button" aria-label="Fin" onClick={() => setPly(data.sans.length)}>
                  <Icon name="last" />
                </button>
              </div>
              <a class="btn primary" href={`#/ouvertures/${line.id}/entrainement`}>
                Je la rejoue de mémoire <Icon name="arrow" />
              </a>
            </>
          ) : (
            <>
              <p class="muted small">
                Tu joues les {side === 'w' ? 'Blancs' : 'Noirs'} ; l’adversaire répond selon la ligne. Deux erreurs sur un coup : la flèche jaune te montre la réponse.
              </p>
              {result && (
                <div class={`result ${result.errors === 0 ? 'r-win' : 'r-draw'}`} role="status">
                  <strong>{result.errors === 0 ? 'Ligne parfaite !' : `Ligne terminée avec ${result.errors} erreur${result.errors > 1 ? 's' : ''}.`}</strong>
                  <p>{result.errors === 0 ? 'Prochaine révision espacée de quelques jours.' : 'Elle reviendra dans 10 minutes.'}</p>
                  <button class="btn primary" type="button" onClick={() => { setResult(null); setRound((r) => r + 1) }}>
                    Recommencer
                  </button>
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  )
}

function Review() {
  const p = useProgress()
  // La file est figée au début de la séance.
  const [queue] = useState(() => REPERTOIRE.filter((l) => p.cards[l.id] && isDue(p.cards[l.id])).map((l) => l.id))
  const [pos, setPos] = useState(0)
  const [fens, setFens] = useState<string[]>([START])
  const [last, setLast] = useState<TrainerResult | null>(null)
  const [score, setScore] = useState({ ok: 0, ko: 0 })
  const line = REPERTOIRE.find((l) => l.id === queue[pos])
  const data = useMemo(() => (line ? lineData(line) : null), [line])

  if (!line || !data) {
    return (
      <div class="page">
        <a class="back" href="#/ouvertures"><Icon name="back" /> Répertoire</a>
        <div class="empty card">
          <h1 class="h2">{queue.length ? 'Révision terminée' : 'Rien à revoir'}</h1>
          {queue.length > 0 && <p>{score.ok} ligne{score.ok > 1 ? 's' : ''} parfaite{score.ok > 1 ? 's' : ''}, {score.ko} à retravailler.</p>}
          <a class="btn primary" href="#/ouvertures">Retour au répertoire</a>
        </div>
      </div>
    )
  }
  return (
    <div class="page">
      <a class="back" href="#/ouvertures"><Icon name="back" /> Répertoire</a>
      <header class="page-head">
        <p class="eyebrow">Révision {pos + 1} / {queue.length} · {line.color === 'w' ? 'Blancs' : 'Noirs'}</p>
        <h1>{last ? translate(line.name) : 'Quelle est ta ligne ?'}</h1>
      </header>
      <div class="play-grid">
        <div class="board-col">
          <Trainer
            key={line.id + pos}
            startFen={START}
            line={data.ucis}
            side={line.color}
            onPly={(_, f) => setFens(f)}
            onDone={(r) => {
              recordLine(line.id, r.errors)
              setLast(r)
              setScore((s) => (r.errors === 0 ? { ...s, ok: s.ok + 1 } : { ...s, ko: s.ko + 1 }))
            }}
          />
        </div>
        <aside class="panel">
          <OpeningLabel fens={fens} />
          <p class="muted small">{line.group}</p>
          {last && (
            <div class={`result ${last.errors === 0 ? 'r-win' : 'r-draw'}`} role="status">
              <strong>{last.errors === 0 ? 'Parfait !' : `${last.errors} erreur${last.errors > 1 ? 's' : ''}`}</strong>
              <button class="btn primary" type="button" onClick={() => { setLast(null); setPos((x) => x + 1) }}>
                {pos + 1 < queue.length ? 'Ligne suivante' : 'Terminer'} <Icon name="arrow" />
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
