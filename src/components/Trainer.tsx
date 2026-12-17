// Exercice générique : l'utilisateur doit retrouver les coups d'un camp, l'autre camp répond seul.
// Sert aux lignes d'ouverture, aux pièges (« trouve le coup ») et aux tactiques.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { Board, type Arrow, type Tone } from './Board'
import { Icon } from './Icon'
import { Chess, checkSquare, dests, frSan, fromUci, uci, type Move, type Square } from '../lib/chess'
import { sound } from '../lib/sound'

export interface TrainerResult {
  errors: number
  hinted: boolean
}

interface Props {
  startFen: string
  /** Coups attendus (UCI), depuis startFen. */
  line: string[]
  side: 'w' | 'b'
  /** Nombre de coups joués automatiquement avant que l'exercice commence. */
  skip?: number
  /** Accepte d'autres coups que celui attendu (ex. un autre mat). */
  alsoAccept?: (chessAfter: Chess, index: number) => boolean
  onDone: (r: TrainerResult) => void
  onPly?: (sans: string[], fens: string[]) => void
  prompt?: string
  /** Laisse l'utilisateur continuer à cliquer « coup suivant » même après la fin. */
  label?: string
}

export function Trainer({ startFen, line, side, skip = 0, alsoAccept, onDone, onPly, prompt, label }: Props) {
  const [index, setIndex] = useState(0)
  const errors = useRef(0)
  const hinted = useRef(false)
  const [misses, setMisses] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [flash, setFlash] = useState<{ sq: Square; tone: Tone } | null>(null)
  const [message, setMessage] = useState<{ tone: 'good' | 'bad' | 'info'; text: string } | null>(null)
  const [done, setDone] = useState(false)
  const timers = useRef<number[]>([])

  const states = useMemo(() => {
    const chess = new Chess(startFen)
    const fens = [chess.fen()]
    const played: Move[] = []
    for (const m of line) {
      played.push(chess.move(fromUci(m)))
      fens.push(chess.fen())
    }
    return { fens, played }
  }, [startFen, line.join(' ')])

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Démarrage : on place la position juste avant le dernier coup automatique, puis on l'anime.
  useEffect(() => {
    timers.current.forEach(clearTimeout)
    errors.current = 0
    hinted.current = false
    setMisses(0)
    setShowHint(false)
    setDone(false)
    setMessage(null)
    setFlash(null)
    setIndex(Math.max(0, skip - 1))
    if (skip > 0) later(() => advance(skip - 1), 600)
    else if (new Chess(startFen).turn() !== side && line.length > 0) later(() => advance(0), 600)
  }, [startFen, line.join(' '), skip])

  const chess = useMemo(() => new Chess(states.fens[index]), [index, states])
  const toMove = chess.turn()
  const userTurn = !done && index >= skip && index < line.length && toMove === side

  useEffect(() => {
    onPly?.(states.played.slice(0, index).map((m) => m.san), states.fens.slice(0, index + 1))
  }, [index, states])

  function advance(from: number) {
    const next = from + 1
    const mv = states.played[from]
    ;(mv?.captured ? sound.capture : sound.move)()
    setIndex(next)
    if (next >= line.length) {
      finish()
      return
    }
    // Réponse automatique de l'adversaire.
    if (new Chess(states.fens[next]).turn() !== side) later(() => advance(next), 550)
  }

  function finish() {
    setDone(true)
    setShowHint(false)
    onDone({ errors: errors.current, hinted: hinted.current })
  }

  function onMove(from: Square, to: Square, promotion?: string) {
    const expected = fromUci(line[index])
    const probe = new Chess(states.fens[index])
    let mv: Move
    try {
      mv = probe.move({ from, to, promotion: promotion ?? 'q' })
    } catch {
      return
    }
    const ok = uci(mv) === line[index] || (from === expected.from && to === expected.to && !expected.promotion) || alsoAccept?.(probe, index)
    if (ok) {
      setFlash({ sq: to, tone: 'good' })
      setShowHint(false)
      setMisses(0)
      setMessage({ tone: 'good', text: `${frSan(mv.san)} : bien joué !` })
      advance(index)
    } else {
      sound.bad()
      errors.current++
      setMisses((m) => m + 1)
      setFlash({ sq: to, tone: 'bad' })
      setMessage({ tone: 'bad', text: `${frSan(mv.san)} n’est pas le coup attendu. Réessaie.` })
      if (misses + 1 >= 2) setShowHint(true)
    }
  }

  function hint() {
    hinted.current = true
    if (!showHint) errors.current++
    setShowHint(true)
  }

  function solution() {
    hinted.current = true
    errors.current++
    setShowHint(false)
    setMessage({ tone: 'info', text: `La réponse était ${frSan(states.played[index].san)}.` })
    advance(index)
  }

  const arrows: Arrow[] = []
  if (showHint && userTurn) {
    const e = fromUci(line[index])
    arrows.push({ from: e.from, to: e.to, tone: 'hint' })
  }
  const lastMv = index > 0 ? states.played[index - 1] : null

  return (
    <div class="trainer">
      <Board
        fen={states.fens[index]}
        orientation={side}
        movable={userTurn ? side : null}
        dests={userTurn ? dests(chess) : undefined}
        lastMove={lastMv ? [lastMv.from, lastMv.to] : null}
        check={checkSquare(chess)}
        arrows={arrows}
        marks={flash ? { [flash.sq]: flash.tone } : {}}
        onMove={onMove}
        label={label}
      />
      <div class="trainer-bar">
        <p class={`feedback ${message?.tone ?? ''}`} role="status" aria-live="polite">
          {message?.text ?? (userTurn ? (prompt ?? `À toi : trouve le coup des ${side === 'w' ? 'Blancs' : 'Noirs'}.`) : done ? '' : 'L’adversaire joue…')}
        </p>
        {userTurn && (
          <div class="row">
            <button class="btn" type="button" onClick={hint}>
              <Icon name="hint" /> Indice
            </button>
            <button class="btn ghost" type="button" onClick={solution}>
              <Icon name="eye" /> Solution
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
