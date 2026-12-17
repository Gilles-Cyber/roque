// Échiquier maison : clic, glisser-déposer (souris et doigt), clavier, flèches, animations.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Square } from 'chess.js'
import { PIECES } from './pieces'

export type Tone = 'good' | 'bad' | 'hint' | 'info'
export interface Arrow {
  from: Square
  to: Square
  tone: Tone
}

interface Props {
  fen: string
  orientation: 'w' | 'b'
  /** Camp que l'utilisateur peut déplacer (null : échiquier figé). */
  movable?: 'w' | 'b' | null
  dests?: Map<Square, Square[]>
  lastMove?: [Square, Square] | null
  check?: Square
  arrows?: Arrow[]
  marks?: Partial<Record<Square, Tone>>
  onMove?: (from: Square, to: Square, promotion?: string) => void
  label?: string
}

const FILES = 'abcdefgh'
const NAMES: Record<string, string> = { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' }

interface Piece {
  key: string
  sq: Square
  code: string // ex. « wN »
}

function parse(fen: string): Map<Square, string> {
  const map = new Map<Square, string>()
  const rows = fen.split(' ')[0].split('/')
  rows.forEach((row, r) => {
    let f = 0
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch)
      else {
        const color = ch === ch.toUpperCase() ? 'w' : 'b'
        map.set(`${FILES[f]}${8 - r}` as Square, color + ch.toLowerCase())
        f++
      }
    }
  })
  return map
}

const coords = (sq: Square) => [FILES.indexOf(sq[0]), Number(sq[1]) - 1] as const
const dist = (a: Square, b: Square) => {
  const [af, ar] = coords(a)
  const [bf, br] = coords(b)
  return Math.abs(af - bf) + Math.abs(ar - br)
}

let keySeq = 0
/** Garde l'identité des pièces d'une position à l'autre pour animer leurs déplacements. */
function track(prev: Piece[], next: Map<Square, string>): Piece[] {
  const out: Piece[] = []
  const left = [...prev]
  const pending: [Square, string][] = []
  for (const [sq, code] of next) {
    const i = left.findIndex((p) => p.sq === sq && p.code === code)
    if (i >= 0) out.push(left.splice(i, 1)[0])
    else pending.push([sq, code])
  }
  for (const [sq, code] of pending) {
    let best = -1
    for (let i = 0; i < left.length; i++) {
      if (left[i].code === code && (best < 0 || dist(left[i].sq, sq) < dist(left[best].sq, sq))) best = i
    }
    const reuse = best >= 0 ? left.splice(best, 1)[0] : null
    out.push({ key: reuse?.key ?? `p${keySeq++}`, sq, code })
  }
  return out
}

export function Board(props: Props) {
  const { fen, orientation, movable = null, dests, lastMove, check, arrows = [], marks = {}, onMove } = props
  const position = useMemo(() => parse(fen), [fen])
  const piecesRef = useRef<Piece[]>([])
  const pieces = useMemo(() => (piecesRef.current = track(piecesRef.current, position)), [position])
  const [selected, setSelected] = useState<Square | null>(null)
  const [drag, setDrag] = useState<{ sq: Square; x: number; y: number; active: boolean } | null>(null)
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null)
  const [cursor, setCursor] = useState<Square>(orientation === 'w' ? 'e2' : 'e7')
  const boardRef = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number; sq: Square; wasSelected: boolean } | null>(null)

  useEffect(() => {
    setSelected(null)
    setPromo(null)
  }, [fen])

  const flip = orientation === 'b'
  const pos = (sq: Square) => {
    const [f, r] = coords(sq)
    return flip ? [7 - f, r] : [f, 7 - r]
  }
  const targets = selected ? (dests?.get(selected) ?? []) : []

  const canPick = (sq: Square) => {
    const code = position.get(sq)
    return !!movable && !!code && code[0] === movable && (dests?.get(sq)?.length ?? 0) > 0
  }

  function attempt(from: Square, to: Square) {
    if (!(dests?.get(from) ?? []).includes(to)) return false
    const code = position.get(from)
    if (code?.[1] === 'p' && (to[1] === '8' || to[1] === '1')) {
      setPromo({ from, to })
      return true
    }
    setSelected(null)
    onMove?.(from, to)
    return true
  }

  function squareAt(clientX: number, clientY: number): Square | null {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect) return null
    const x = Math.floor(((clientX - rect.left) / rect.width) * 8)
    const y = Math.floor(((clientY - rect.top) / rect.height) * 8)
    if (x < 0 || x > 7 || y < 0 || y > 7) return null
    const f = flip ? 7 - x : x
    const r = flip ? y : 7 - y
    return `${FILES[f]}${r + 1}` as Square
  }

  function onPointerDown(e: PointerEvent) {
    if (promo || e.button > 0) return
    const sq = squareAt(e.clientX, e.clientY)
    if (!sq) return
    if (selected && sq !== selected && attempt(selected, sq)) return
    if (canPick(sq)) {
      e.preventDefault()
      boardRef.current?.setPointerCapture?.(e.pointerId)
      start.current = { x: e.clientX, y: e.clientY, sq, wasSelected: selected === sq }
      setSelected(sq)
      setCursor(sq)
      setDrag({ sq, x: e.clientX, y: e.clientY, active: false })
    } else setSelected(null)
  }

  function onPointerMove(e: PointerEvent) {
    if (!start.current || !drag) return
    const moved = Math.abs(e.clientX - start.current.x) + Math.abs(e.clientY - start.current.y) > 6
    if (moved || drag.active) setDrag({ ...drag, x: e.clientX, y: e.clientY, active: true })
  }

  function onPointerUp(e: PointerEvent) {
    const s = start.current
    start.current = null
    if (!s) return
    const wasDragging = drag?.active
    setDrag(null)
    const sq = squareAt(e.clientX, e.clientY)
    if (wasDragging) {
      if (!sq || sq === s.sq || !attempt(s.sq, sq)) setSelected(sq === s.sq ? s.sq : null)
    } else if (s.wasSelected) setSelected(null)
  }

  function onKeyDown(e: KeyboardEvent) {
    const [f, r] = coords(cursor)
    const step: Record<string, [number, number]> = {
      ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    }
    if (step[e.key]) {
      e.preventDefault()
      let [df, dr] = step[e.key]
      if (flip) [df, dr] = [-df, -dr]
      const nf = Math.max(0, Math.min(7, f + df))
      const nr = Math.max(0, Math.min(7, r + dr))
      setCursor(`${FILES[nf]}${nr + 1}` as Square)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (selected && attempt(selected, cursor)) return
      setSelected(canPick(cursor) ? cursor : null)
    } else if (e.key === 'Escape') setSelected(null)
  }

  const describe = (sq: Square) => {
    const code = position.get(sq)
    return code ? `${sq}, ${NAMES[code[1]]} ${code[0] === 'w' ? 'blanc' : 'noir'}` : `${sq}, vide`
  }

  const rect = boardRef.current?.getBoundingClientRect()
  const squares: preact.JSX.Element[] = []
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const f = flip ? 7 - x : x
      const r = flip ? y : 7 - y
      const sq = `${FILES[f]}${r + 1}` as Square
      const cls = ['sq', (f + r) % 2 === 0 ? 'dark' : 'light']
      if (lastMove && (lastMove[0] === sq || lastMove[1] === sq)) cls.push('last')
      if (selected === sq) cls.push('sel')
      if (check === sq) cls.push('check')
      if (marks[sq]) cls.push(`mark-${marks[sq]}`)
      if (targets.includes(sq)) cls.push(position.has(sq) ? 'capture' : 'dest')
      squares.push(
        <div key={sq} class={cls.join(' ')} style={{ left: `${x * 12.5}%`, top: `${y * 12.5}%` }}>
          {x === 0 && <span class="coord rank">{r + 1}</span>}
          {y === 7 && <span class="coord file">{FILES[f]}</span>}
        </div>,
      )
    }
  }

  return (
    <div class="board-wrap">
      <div
        ref={boardRef}
        class={`board${movable ? ' interactive' : ''}`}
        role="application"
        tabIndex={0}
        aria-label={`${props.label ?? 'Échiquier'}. Case ${describe(cursor)}${selected ? `, pièce choisie en ${selected}` : ''}. Flèches pour se déplacer, Entrée pour choisir.`}
        data-fen={fen}
        data-orientation={orientation}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          start.current = null
          setDrag(null)
        }}
        onKeyDown={onKeyDown}
      >
        {squares}
        <div class="cursor" style={{ left: `${pos(cursor)[0] * 12.5}%`, top: `${pos(cursor)[1] * 12.5}%` }} />
        {pieces.map((p) => {
          const [x, y] = pos(p.sq)
          const dragging = drag?.active && drag.sq === p.sq && rect
          const style = dragging
            ? {
                transform: `translate(${drag.x - rect.left - rect.width / 16}px, ${drag.y - rect.top - rect.height / 16}px) scale(1.15)`,
                transition: 'none',
                zIndex: 30,
              }
            : { transform: `translate(${x * 100}%, ${y * 100}%)` }
          return (
            <div
              key={p.key}
              class="piece"
              data-square={p.sq}
              data-piece={p.code}
              style={{ ...style, backgroundImage: `url("${PIECES[p.code]}")` }}
            />
          )
        })}
        <svg class="arrows" viewBox="0 0 8 8" aria-hidden="true">
          <defs>
            {(['good', 'bad', 'hint', 'info'] as Tone[]).map((t) => (
              <marker id={`head-${t}`} key={t} markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto">
                <path d="M0,0 L4,2 L0,4 z" class={`head-${t}`} />
              </marker>
            ))}
          </defs>
          {arrows.map((a, i) => {
            const [x1, y1] = pos(a.from)
            const [x2, y2] = pos(a.to)
            const dx = x2 - x1
            const dy = y2 - y1
            const len = Math.hypot(dx, dy) || 1
            const shorten = 0.35
            return (
              <line
                key={i}
                class={`arrow arrow-${a.tone}`}
                x1={x1 + 0.5}
                y1={y1 + 0.5}
                x2={x2 + 0.5 - (dx / len) * shorten}
                y2={y2 + 0.5 - (dy / len) * shorten}
                marker-end={`url(#head-${a.tone})`}
              />
            )
          })}
        </svg>
        {promo && (
          <div class="promo" role="dialog" aria-label="Choisis la pièce de promotion">
            {['q', 'r', 'b', 'n'].map((t) => (
              <button
                key={t}
                type="button"
                aria-label={NAMES[t]}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  const { from, to } = promo
                  setPromo(null)
                  setSelected(null)
                  onMove?.(from, to, t)
                }}
              >
                <img src={PIECES[(movable ?? 'w') + t]} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
