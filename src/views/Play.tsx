import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { Board, type Arrow } from '../components/Board'
import { Icon } from '../components/Icon'
import { MoveList } from '../components/MoveList'
import { EngineProgress, mo, useEngineCached, useEngineLoader } from '../components/EngineStatus'
import { Chess, checkSquare, dests, frSan, fromUci, playUci, uci, type Square } from '../lib/chess'
import { analyse, ENGINE_BYTES, newGame, type Eval } from '../lib/engine'
import { BOT_LEVELS, levelById } from '../lib/levels'
import { loadOpenings, openingOf, type OpeningName } from '../lib/openings'
import { classify, formatEval, VERDICT_LABEL, type Verdict } from '../lib/analysis'
import { getProgress, patchGame, recordGame, setSettings, useProgress } from '../lib/progress'
import { sound } from '../lib/sound'

const SAVE = 'roque:partie'

interface Saved {
  moves: string[]
  color: 'w' | 'b'
  level: number
  started: number
}

interface MoveReview {
  ply: number
  verdict: Verdict
  best: string
  bestSan: string
  before: Eval
}

type Phase = 'setup' | 'playing' | 'over'

function restore(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE) ?? 'null') as Saved | null
    return s && Array.isArray(s.moves) ? s : null
  } catch {
    return null
  }
}

function resultText(chess: Chess, color: 'w' | 'b', resigned: boolean) {
  if (resigned) return { result: 'loss' as const, text: 'Tu as abandonné.' }
  if (chess.isCheckmate()) {
    const won = chess.turn() !== color
    return { result: won ? ('win' as const) : ('loss' as const), text: won ? 'Échec et mat : tu gagnes !' : 'Échec et mat : Stockfish gagne.' }
  }
  if (chess.isStalemate()) return { result: 'draw' as const, text: 'Pat : partie nulle.' }
  if (chess.isThreefoldRepetition()) return { result: 'draw' as const, text: 'Triple répétition : partie nulle.' }
  if (chess.isInsufficientMaterial()) return { result: 'draw' as const, text: 'Matériel insuffisant : partie nulle.' }
  return { result: 'draw' as const, text: 'Règle des 50 coups : partie nulle.' }
}

export default function Play() {
  const progress = useProgress()
  const saved = useMemo(restore, [])
  const [phase, setPhase] = useState<Phase>(saved ? 'playing' : 'setup')
  const [color, setColor] = useState<'w' | 'b'>(saved?.color ?? (progress.settings.color === 'b' ? 'b' : 'w'))
  const [level, setLevel] = useState(saved?.level ?? progress.settings.level)
  const [moves, setMoves] = useState<string[]>(saved?.moves ?? [])
  const [started, setStarted] = useState(saved?.started ?? 0)
  const [orientation, setOrientation] = useState<'w' | 'b'>(saved?.color ?? 'w')
  const [thinking, setThinking] = useState(false)
  const [resigned, setResigned] = useState(false)
  const [opening, setOpening] = useState<OpeningName | null>(null)
  const [error, setError] = useState('')
  const [reviews, setReviews] = useState<MoveReview[] | null>(null)
  const [analysing, setAnalysing] = useState<{ done: number; total: number } | null>(null)
  const [view, setView] = useState<number | null>(null)
  const engine = useEngineLoader()
  const cached = useEngineCached()
  const gameId = useRef(0)

  // Rejoue les coups : position courante, liste SAN et suite des positions.
  const game = useMemo(() => {
    const chess = new Chess()
    const fens = [chess.fen()]
    const sans: string[] = []
    const verbose = []
    for (const m of moves) {
      const mv = playUci(chess, m)
      if (!mv) break
      sans.push(mv.san)
      verbose.push(mv)
      fens.push(chess.fen())
    }
    return { chess, fens, sans, verbose }
  }, [moves])

  const over = game.chess.isGameOver() || resigned
  const myTurn = phase === 'playing' && !over && game.chess.turn() === color

  useEffect(() => {
    if (phase === 'playing') localStorage.setItem(SAVE, JSON.stringify({ moves, color, level, started } satisfies Saved))
  }, [moves, phase, color, level, started])

  useEffect(() => {
    loadOpenings().then(() => setOpening((o) => openingOf(game.fens.slice(0, 40)) ?? o))
  }, [game.fens])

  // Si une partie a été reprise, le moteur doit être chargé avant le coup du bot.
  useEffect(() => {
    if (phase === 'playing' && engine.status === 'idle') engine.start()
  }, [phase])

  // Coup du bot.
  useEffect(() => {
    if (phase !== 'playing' || over || game.chess.turn() === color || engine.status !== 'ready') return
    const id = gameId.current
    const fen = game.chess.fen()
    setThinking(true)
    const lv = levelById(level)
    const t0 = Date.now()
    const pick = async () => {
      if (Math.random() < lv.random) {
        const all = game.chess.moves({ verbose: true })
        return uci(all[Math.floor(Math.random() * all.length)])
      }
      return (await analyse(fen, lv.go)).best
    }
    pick()
      .then(async (best) => {
        await new Promise((r) => setTimeout(r, Math.max(0, 450 - (Date.now() - t0))))
        if (id !== gameId.current || !best || best === '(none)') return
        setMoves((ms) => [...ms, best])
        const target = game.chess.get(fromUci(best).to)
        ;(target ? sound.capture : sound.move)()
      })
      .catch((e: Error) => setError(`Le moteur s’est arrêté : ${e.message}`))
      .finally(() => setThinking(false))
  }, [moves, phase, engine.status, over])

  // Fin de partie : enregistrement puis analyse automatique.
  useEffect(() => {
    if (phase !== 'playing' || !over) return
    const { result } = resultText(game.chess, color, resigned)
    localStorage.removeItem(SAVE)
    setPhase('over')
    if (game.sans.length > 0) {
      recordGame({ date: started, level, color, result, opening: opening?.name ?? '', moves: Math.ceil(game.sans.length / 2) })
      if (result === 'win') sound.good()
      runAnalysis()
    }
  }, [over, phase])

  async function begin() {
    const ok = engine.status === 'ready' || (await engine.start())
    if (!ok) return
    const c = progress.settings.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color
    gameId.current++
    newGame()
    setColor(c)
    setOrientation(c)
    setMoves([])
    setResigned(false)
    setReviews(null)
    setView(null)
    setOpening(null)
    setError('')
    setStarted(Date.now())
    setSettings({ level })
    setPhase('playing')
  }

  function onMove(from: Square, to: Square, promotion?: string) {
    const probe = new Chess(game.chess.fen())
    let mv
    try {
      mv = probe.move({ from, to, promotion: promotion ?? 'q' })
    } catch {
      return
    }
    ;(mv.captured ? sound.capture : sound.move)()
    setMoves((ms) => [...ms, uci(mv)])
  }

  function takeBack() {
    gameId.current++
    setThinking(false)
    setMoves((ms) => {
      // Revient au dernier coup que tu as joué (ton coup + la réponse du bot).
      const back = (ms.length % 2 === 0) === (color === 'w') ? 2 : 1
      return ms.slice(0, Math.max(0, ms.length - back))
    })
  }

  async function runAnalysis() {
    const fens = game.fens
    const out: MoveReview[] = []
    const evals: Eval[] = []
    setAnalysing({ done: 0, total: fens.length })
    try {
      for (let i = 0; i < fens.length; i++) {
        const c = new Chess(fens[i])
        if (c.isCheckmate()) evals.push({ cp: -10_000, mate: 0, best: '', pv: [], depth: 0 })
        else if (c.isDraw() || c.isStalemate()) evals.push({ cp: 0, best: '', pv: [], depth: 0 })
        else evals.push(await analyse(fens[i], { depth: 12 }))
        setAnalysing({ done: i + 1, total: fens.length })
      }
      for (let ply = 0; ply < game.sans.length; ply++) {
        const mover = ply % 2 === 0 ? 'w' : 'b'
        if (mover !== color) continue
        const before = evals[ply]
        const after = -evals[ply + 1].cp
        const played = uci(game.verbose[ply])
        const verdict = classify(before.cp, after, played, before.best)
        let bestSan = before.best
        try {
          bestSan = new Chess(fens[ply]).move(fromUci(before.best)).san
        } catch {
          /* garde la notation UCI */
        }
        out.push({ ply, verdict, best: before.best, bestSan, before })
      }
      setReviews(out)
      patchGame(started, {
        blunders: out.filter((r) => r.verdict === 'blunder').length,
        mistakes: out.filter((r) => r.verdict === 'mistake').length,
      })
      const firstBad = out.find((r) => r.verdict === 'blunder' || r.verdict === 'mistake')
      setView(firstBad ? firstBad.ply : null)
    } catch (e) {
      setError(`Analyse interrompue : ${(e as Error).message}`)
    } finally {
      setAnalysing(null)
    }
  }

  // ---------- Écran de réglage ----------
  if (phase === 'setup') {
    const lv = levelById(level)
    return (
      <div class="page">
        <header class="page-head">
          <h1>Jouer contre le bot</h1>
          <p class="lead">Stockfish tourne dans ton navigateur, sans serveur. À la fin, chaque coup est analysé.</p>
        </header>
        <section class="card setup">
          <h2 class="h3">Niveau</h2>
          <div class="levels" role="radiogroup" aria-label="Niveau du bot">
            {BOT_LEVELS.map((l) => (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={level === l.id}
                class={`level${level === l.id ? ' on' : ''}`}
                onClick={() => setLevel(l.id)}
              >
                <span class="lv-n">{l.id}</span>
                <span class="lv-name">{l.name}</span>
              </button>
            ))}
          </div>
          <p class="muted small">{lv.hint}</p>
          <h2 class="h3">Tu joues</h2>
          <div class="seg" role="radiogroup" aria-label="Couleur">
            {(
              [
                ['w', 'Les Blancs'],
                ['b', 'Les Noirs'],
                ['random', 'Au hasard'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={progress.settings.color === v}
                class={progress.settings.color === v ? 'on' : ''}
                onClick={() => {
                  setSettings({ color: v })
                  if (v !== 'random') setColor(v)
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {engine.status === 'loading' ? (
            <EngineProgress loaded={engine.loaded} total={engine.total} />
          ) : (
            <button class="btn primary big" type="button" onClick={begin}>
              Commencer la partie <Icon name="arrow" />
            </button>
          )}
          {engine.status === 'error' && <p class="error" role="alert">Téléchargement impossible : {engine.error}. Vérifie ta connexion et réessaie.</p>}
          <p class="muted small">
            <Icon name="download" size={14} />{' '}
            {cached || engine.status === 'ready'
              ? 'Moteur déjà présent sur l’appareil : la partie démarre tout de suite, même hors connexion.'
              : `Premier lancement : Stockfish (${mo(ENGINE_BYTES)}) est téléchargé une seule fois, puis gardé pour jouer hors connexion.`}
          </p>
        </section>
      </div>
    )
  }

  // ---------- Partie et analyse ----------
  const reviewing = phase === 'over' && view !== null && reviews
  const shownPly = reviewing ? view! : game.sans.length - 1
  const shownFen = reviewing ? game.fens[view!] : game.chess.fen()
  const current = reviews?.find((r) => r.ply === view)
  const arrows: Arrow[] = []
  if (reviewing && current) {
    const played = game.verbose[current.ply]
    if (current.verdict !== 'best') arrows.push({ from: played.from, to: played.to, tone: current.verdict === 'good' ? 'info' : 'bad' })
    if (current.best) {
      const b = fromUci(current.best)
      arrows.push({ from: b.from, to: b.to, tone: 'good' })
    }
  }
  const last = reviewing ? (view! > 0 ? game.verbose[view! - 1] : null) : game.verbose[game.verbose.length - 1]
  const verdicts: (Verdict | undefined)[] = []
  reviews?.forEach((r) => (verdicts[r.ply] = r.verdict))
  const counts = (v: Verdict) => reviews?.filter((r) => r.verdict === v).length ?? 0
  const end = phase === 'over' ? resultText(game.chess, color, resigned) : null
  const lv = levelById(level)

  return (
    <div class="page play">
      <div class="play-grid">
        <div class="board-col">
          <div class="player top">
            <span class={`dot ${color === 'w' ? 'b' : 'w'}`} />
            Stockfish · {lv.name}
            {thinking && <span class="thinking" role="status">réfléchit…</span>}
          </div>
          <Board
            fen={shownFen}
            orientation={orientation}
            movable={myTurn && !reviewing && !thinking ? color : null}
            dests={myTurn ? dests(game.chess) : undefined}
            lastMove={last ? [last.from, last.to] : null}
            check={reviewing ? undefined : checkSquare(game.chess)}
            arrows={arrows}
            onMove={onMove}
            label={`Partie contre Stockfish, tu as les ${color === 'w' ? 'Blancs' : 'Noirs'}`}
          />
          <div class="player bottom">
            <span class={`dot ${color}`} />
            Toi
            {myTurn && !thinking && <span class="your-turn">à toi de jouer</span>}
          </div>
        </div>

        <aside class="panel">
          <div class="opening" aria-live="polite">
            <span class="eco">{opening?.eco ?? '—'}</span>
            <span>{opening ? opening.fr : 'Position de départ'}</span>
          </div>

          {error && <p class="error" role="alert">{error}</p>}
          {engine.status === 'loading' && <EngineProgress loaded={engine.loaded} total={engine.total} />}

          {end && (
            <div class={`result r-${end.result}`} role="status">
              <strong>{end.text}</strong>
              {analysing && (
                <div class="engine-progress">
                  <div class="bar">
                    <span style={{ width: `${Math.round((100 * analysing.done) / analysing.total)}%` }} />
                  </div>
                  <p>Analyse de la partie : position {analysing.done} / {analysing.total}</p>
                </div>
              )}
            </div>
          )}

          {reviews && (
            <div class="review">
              <div class="summary">
                <span class="v-blunder">{counts('blunder')} gaffe{counts('blunder') > 1 ? 's' : ''}</span>
                <span class="v-mistake">{counts('mistake')} erreur{counts('mistake') > 1 ? 's' : ''}</span>
                <span class="v-inaccuracy">{counts('inaccuracy')} imprécision{counts('inaccuracy') > 1 ? 's' : ''}</span>
                <span class="v-best">{counts('best')} meilleur{counts('best') > 1 ? 's' : ''} coup{counts('best') > 1 ? 's' : ''}</span>
              </div>
              {current ? (
                <div class={`verdict v-${current.verdict}`}>
                  <strong>
                    {Math.floor(current.ply / 2) + 1}
                    {current.ply % 2 ? '…' : '.'} {frSan(game.sans[current.ply])} : {VERDICT_LABEL[current.verdict]}
                  </strong>
                  {current.verdict !== 'best' && current.bestSan && (
                    <p>
                      Le meilleur coup était <b>{frSan(current.bestSan)}</b> (évaluation {formatEval(current.before.cp, current.before.mate)}).
                    </p>
                  )}
                  {current.verdict === 'best' && <p>C’est le coup choisi par Stockfish.</p>}
                </div>
              ) : (
                <p class="muted small">Choisis un de tes coups pour voir le commentaire. Flèche verte : meilleur coup ; rouge : ton coup.</p>
              )}
              <div class="nav-moves">
                {(() => {
                  const mine = reviews.map((r) => r.ply)
                  const idx = view === null ? -1 : mine.indexOf(view)
                  const bad = reviews.filter((r) => ['blunder', 'mistake', 'inaccuracy'].includes(r.verdict)).map((r) => r.ply)
                  const nextBad = bad.find((p) => p > (view ?? -1))
                  return (
                    <>
                      <button class="btn icon" type="button" aria-label="Coup précédent" disabled={idx <= 0} onClick={() => setView(mine[idx - 1])}>
                        <Icon name="prev" />
                      </button>
                      <button class="btn icon" type="button" aria-label="Coup suivant" disabled={idx >= mine.length - 1} onClick={() => setView(mine[idx + 1])}>
                        <Icon name="next" />
                      </button>
                      <button class="btn" type="button" disabled={nextBad === undefined} onClick={() => nextBad !== undefined && setView(nextBad)}>
                        Faute suivante
                      </button>
                    </>
                  )
                })()}
              </div>
            </div>
          )}

          <MoveList
            sans={game.sans}
            current={shownPly}
            verdicts={verdicts}
            onSelect={
              reviews
                ? (ply) => {
                    // Un coup du bot : on montre ton coup suivant (ou le précédent en fin de partie).
                    const mine = reviews.find((r) => r.ply >= ply) ?? reviews[reviews.length - 1]
                    if (mine) setView(mine.ply)
                  }
                : undefined
            }
          />

          <div class="actions">
            <button class="btn icon" type="button" aria-label="Retourner l’échiquier" title="Retourner l’échiquier" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>
              <Icon name="flip" />
            </button>
            {phase === 'playing' ? (
              <>
                <button class="btn" type="button" onClick={takeBack} disabled={game.sans.length === 0}>
                  <Icon name="undo" /> Reprendre
                </button>
                <button class="btn danger" type="button" onClick={() => setResigned(true)} disabled={game.sans.length === 0}>
                  <Icon name="flag" /> Abandonner
                </button>
              </>
            ) : (
              <>
                <button class="btn primary" type="button" onClick={begin}>
                  Rejouer
                </button>
                <button class="btn" type="button" onClick={() => setPhase('setup')}>
                  Changer de niveau
                </button>
              </>
            )}
          </div>
          {getProgress().settings.sound !== undefined && (
            <button class="link small" type="button" onClick={() => setSettings({ sound: !progress.settings.sound })}>
              <Icon name={progress.settings.sound ? 'sound' : 'mute'} size={16} /> Son {progress.settings.sound ? 'activé' : 'coupé'}
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}
