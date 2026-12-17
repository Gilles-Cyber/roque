import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import puzzles from '../src/data/gen/puzzles.json'
import { THEMES } from '../src/data/themes'
import { playUci } from '../src/lib/chess'

type P = [string, string, string, number, string]
const all = puzzles as unknown as P[]

describe('exercices tactiques (base Lichess)', () => {
  it('assez d’exercices pour chaque thème proposé', () => {
    for (const t of THEMES) expect(all.filter((p) => p[4].split(' ').includes(t.id)).length, t.id).toBeGreaterThanOrEqual(20)
  })
  it('chaque solution se rejoue coup par coup avec chess.js', () => {
    for (const [id, fen, moves] of all) {
      const chess = new Chess(fen)
      for (const m of moves.split(' ')) expect(playUci(chess, m), `${id} ${m}`).not.toBeNull()
    }
  })
  it('les exercices de mat finissent bien par un mat', () => {
    for (const [id, fen, moves, , themes] of all.filter((p) => /mateIn/.test(p[4]))) {
      const chess = new Chess(fen)
      moves.split(' ').forEach((m) => playUci(chess, m))
      expect(chess.isCheckmate(), `${id} ${themes}`).toBe(true)
    }
  })
})
