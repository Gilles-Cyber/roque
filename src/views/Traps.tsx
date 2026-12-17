import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { Board } from '../components/Board'
import { Icon } from '../components/Icon'
import { OpeningLabel } from '../components/OpeningLabel'
import { Trainer, type TrainerResult } from '../components/Trainer'
import { TRAPS, type Trap } from '../data/traps'
import { Chess, checkSquare, dests, frSan, START, uci, type Move, type Square } from '../lib/chess'
import { rate, recordTrap, useProgress } from '../lib/progress'
import { sound } from '../lib/sound'

const LEVEL = ['', 'Facile', 'Moyen', 'Difficile']

function trapData(trap: Trap) {
  const chess = new Chess()
  const fens = [chess.fen()]
  const played: Move[] = []
  for (const san of trap.moves) {
    played.push(chess.move(san))
    fens.push(chess.fen())
  }
  return { fens, played, ucis: played.map(uci) }
}

export default function Traps({ params }: { params: string[] }) {
  const trap = TRAPS.find((t) => t.id === params[0])
  if (trap) return params[1] === 'evite' ? <Avoid trap={trap} /> : <Find trap={trap} />
  return <List />
}

function List() {
  const p = useProgress()
  return (
    <div class="page">
      <header class="page-head">
        <h1>Pièges d’ouverture</h1>
        <p class="lead">Deux exercices par piège : <b>tendre le piège</b> en trouvant les coups gagnants, et <b>l’éviter</b> quand c’est toi la cible.</p>
      </header>
      <div class="list traps">
        {TRAPS.map((t) => {
          const r = rate(p.traps[t.id])
          return (
            <article key={t.id} class="card trap-card">
              <div class="trap-head">
                <span class={`side-badge ${t.side}`} title={t.side === 'w' ? 'Piège des Blancs' : 'Piège des Noirs'} />
                <div>
                  <h2 class="h3">{t.name}</h2>
                  <p class="muted small">
                    {t.side === 'w' ? 'Les Blancs piègent' : 'Les Noirs piègent'} · {LEVEL[t.level]} · {t.result.type === 'mate' ? 'mat' : 'gain de matériel'}
                    {r !== null && ` · ${r} % réussi`}
                  </p>
                </div>
              </div>
              <div class="row">
                <a class="btn primary" href={`#/pieges/${t.id}/trouve`}>
                  Trouve le coup qui piège
                </a>
                <a class="btn" href={`#/pieges/${t.id}/evite`}>
                  Évite le piège
                </a>
              </div>
            </article>
          )
        })}
      </div>
      <p class="muted small source">Chaque ligne est rejouée et vérifiée automatiquement (coups légaux, mat ou gain réel à la fin). Noms d’ouverture : base Lichess (CC0).</p>
    </div>
  )
}

function Header({ trap, mode }: { trap: Trap; mode: 'trouve' | 'evite' }) {
  return (
    <>
      <a class="back" href="#/pieges"><Icon name="back" /> Pièges</a>
      <header class="page-head">
        <p class="eyebrow">{mode === 'trouve' ? 'Tends le piège' : 'Évite le piège'} · {LEVEL[trap.level]}</p>
        <h1>{trap.name}</h1>
      </header>
      <div class="seg" role="tablist">
        <a role="tab" aria-selected={mode === 'trouve'} class={mode === 'trouve' ? 'on' : ''} href={`#/pieges/${trap.id}/trouve`}>Trouve le coup</a>
        <a role="tab" aria-selected={mode === 'evite'} class={mode === 'evite' ? 'on' : ''} href={`#/pieges/${trap.id}/evite`}>Évite le piège</a>
      </div>
    </>
  )
}

function Next({ trap }: { trap: Trap }) {
  const i = TRAPS.indexOf(trap)
  const next = TRAPS[(i + 1) % TRAPS.length]
  return (
    <a class="btn" href={`#/pieges/${next.id}/trouve`}>
      Piège suivant <Icon name="arrow" />
    </a>
  )
}

function Find({ trap }: { trap: Trap }) {
  const data = useMemo(() => trapData(trap), [trap])
  const [fens, setFens] = useState<string[]>([START])
  const [result, setResult] = useState<TrainerResult | null>(null)
  const [round, setRound] = useState(0)
  useEffect(() => setResult(null), [trap.id])
  return (
    <div class="page">
      <Header trap={trap} mode="trouve" />
      <div class="play-grid">
        <div class="board-col">
          <Trainer
            key={trap.id + round}
            startFen={START}
            line={data.ucis}
            side={trap.side}
            skip={trap.blunder + 1}
            prompt={`L’adversaire vient de jouer ${frSan(trap.moves[trap.blunder])}. Punis-le !`}
            onPly={(_, f) => setFens(f)}
            onDone={(r) => {
              setResult(r)
              recordTrap(trap.id, r.errors === 0)
              if (r.errors === 0) sound.good()
            }}
            label={`Exercice ${trap.name}`}
          />
        </div>
        <aside class="panel">
          <OpeningLabel fens={fens} />
          <p class="muted small">Tu joues les {trap.side === 'w' ? 'Blancs' : 'Noirs'}. Trouve chaque coup jusqu’au {trap.result.type === 'mate' ? 'mat' : 'gain de matériel'}.</p>
          {result && (
            <div class={`result ${result.errors === 0 ? 'r-win' : 'r-draw'}`} role="status">
              <strong>{result.errors === 0 ? 'Piège refermé sans faute !' : `Réussi avec ${result.errors} erreur${result.errors > 1 ? 's' : ''}.`}</strong>
              <p>{trap.idea}</p>
              <div class="row">
                <button class="btn primary" type="button" onClick={() => { setResult(null); setRound((x) => x + 1) }}>Recommencer</button>
                <Next trap={trap} />
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

function Avoid({ trap }: { trap: Trap }) {
  const data = useMemo(() => trapData(trap), [trap])
  const victim = trap.side === 'w' ? 'b' : 'w'
  // Position juste avant la faute ; on anime le dernier coup adverse.
  const [ply, setPly] = useState(trap.blunder - 1)
  const [answer, setAnswer] = useState<{ kind: 'safe' | 'blunder' | 'other'; san: string; fen: string; move: Move } | null>(null)
  const [replay, setReplay] = useState<number | null>(null)
  const timers = useRef<number[]>([])

  useEffect(() => {
    timers.current.forEach(clearTimeout)
    setAnswer(null)
    setReplay(null)
    setPly(trap.blunder - 1)
    timers.current.push(window.setTimeout(() => { setPly(trap.blunder); sound.move() }, 600))
    return () => timers.current.forEach(clearTimeout)
  }, [trap.id])

  const fen = data.fens[trap.blunder]
  const chess = useMemo(() => new Chess(fen), [fen])
  const ready = ply === trap.blunder && !answer

  function onMove(from: Square, to: Square, promotion?: string) {
    const probe = new Chess(fen)
    let mv: Move
    try {
      mv = probe.move({ from, to, promotion: promotion ?? 'q' })
    } catch {
      return
    }
    const kind = mv.san === trap.moves[trap.blunder] ? 'blunder' : trap.safe.includes(mv.san) ? 'safe' : 'other'
    setAnswer({ kind, san: mv.san, fen: probe.fen(), move: mv })
    recordTrap(trap.id, kind === 'safe')
    if (kind === 'safe') sound.good()
    else sound.bad()
    if (kind === 'blunder') {
      // Montre la punition, coup par coup.
      let i = trap.blunder + 1
      setReplay(i)
      const step = () => {
        if (i >= data.fens.length - 1) return
        i++
        setReplay(i)
        sound.move()
        timers.current.push(window.setTimeout(step, 900))
      }
      timers.current.push(window.setTimeout(step, 900))
    }
  }

  const shownFen = replay !== null ? data.fens[replay] : answer ? answer.fen : data.fens[ply]
  const lastMove: [Square, Square] | null =
    replay !== null
      ? [data.played[replay - 1].from, data.played[replay - 1].to]
      : answer
        ? [answer.move.from, answer.move.to]
        : ply > 0
          ? [data.played[ply - 1].from, data.played[ply - 1].to]
          : null
  const safeList = trap.safe.map(frSan).join(', ')

  return (
    <div class="page">
      <Header trap={trap} mode="evite" />
      <div class="play-grid">
        <div class="board-col">
          <Board
            fen={shownFen}
            orientation={victim}
            movable={ready ? victim : null}
            dests={ready ? dests(chess) : undefined}
            lastMove={lastMove}
            check={checkSquare(new Chess(shownFen))}
            onMove={onMove}
            label={`Exercice : évite ${trap.name}`}
          />
          <p class="feedback" role="status" aria-live="polite">
            {ready && `Tu as les ${victim === 'w' ? 'Blancs' : 'Noirs'}. Un piège se prépare : quel coup joues-tu ?`}
          </p>
        </div>
        <aside class="panel">
          <OpeningLabel fens={data.fens.slice(0, trap.blunder + 1)} />
          {answer?.kind === 'safe' && (
            <div class="result r-win" role="status">
              <strong>{frSan(answer.san)} : tu évites le piège !</strong>
              <p>{trap.idea}</p>
            </div>
          )}
          {answer?.kind === 'blunder' && (
            <div class="result r-loss" role="status">
              <strong>{frSan(answer.san)} : c’est exactement le piège.</strong>
              <p>Regarde la punition sur l’échiquier. {trap.idea}</p>
              <p class="small">Coups sûrs : {safeList}.</p>
            </div>
          )}
          {answer?.kind === 'other' && (
            <div class="result r-draw" role="status">
              <strong>{frSan(answer.san)} évite ce piège précis, mais ce n’est pas un des coups conseillés.</strong>
              <p>Les coups vérifiés pour cette position sont : {safeList}. {trap.idea}</p>
            </div>
          )}
          {answer && (
            <div class="row">
              <button class="btn primary" type="button" onClick={() => { setAnswer(null); setReplay(null); setPly(trap.blunder) }}>Recommencer</button>
              <Next trap={trap} />
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
