import { Chess, type Move, type Square } from 'chess.js'

export type { Square, Move }
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export const parsePgnMoves = (pgn: string) =>
  pgn.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/).filter(Boolean)

/** Cases de destination légales par case de départ, pour l'échiquier. */
export function dests(chess: Chess): Map<Square, Square[]> {
  const map = new Map<Square, Square[]>()
  for (const m of chess.moves({ verbose: true })) {
    const list = map.get(m.from) ?? []
    if (!list.includes(m.to)) list.push(m.to)
    map.set(m.from, list)
  }
  return map
}

export const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '')

export function fromUci(text: string) {
  return { from: text.slice(0, 2) as Square, to: text.slice(2, 4) as Square, promotion: text[4] || undefined }
}

/** Joue un coup UCI et renvoie le coup chess.js, ou null s'il est illégal. */
export function playUci(chess: Chess, text: string): Move | null {
  try {
    return chess.move(fromUci(text))
  } catch {
    return null
  }
}

/** Case du roi en échec, pour la surbrillance. */
export function checkSquare(chess: Chess): Square | undefined {
  if (!chess.inCheck()) return undefined
  const turn = chess.turn()
  for (const row of chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === turn) return p.square
  return undefined
}

const FR: Record<string, string> = { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' }
/** Notation française (R, D, T, F, C) pour l'affichage. */
export const frSan = (san: string) => san.replace(/[KQRBN]/g, (c) => FR[c])

/** Numérotation « 12. » ou « 12… » d'un demi-coup (0 = premier coup blanc). */
export const moveNumber = (ply: number) => `${Math.floor(ply / 2) + 1}${ply % 2 === 0 ? '.' : '…'}`

const VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
/** Bilan matériel du point de vue d'un camp. */
export function material(chess: Chess, side: 'w' | 'b') {
  let total = 0
  for (const row of chess.board()) for (const p of row) if (p) total += (p.color === side ? 1 : -1) * VALUES[p.type]
  return total
}

export { Chess }
