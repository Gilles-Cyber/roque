import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { TRAPS } from '../src/data/traps'
import { material } from '../src/lib/chess'
import { openingOf, loadOpenings } from '../src/lib/openings'

// Nom de la base Lichess attendu sur une position de la ligne (quand la base nomme le piège).
const DB_NAMES: Record<string, [number, string]> = {
  siberien: [16, 'Siberian Trap'],
  lasker: [10, 'Lasker Trap'],
  damiano: [11, 'Damiano Gambit'],
  stafford: [8, 'Stafford Gambit'],
  englund: [6, 'Englund Gambit'],
  'sot': [4, "Fool's Mate"],
}

describe('pièges : chaque coup vérifié par chess.js', () => {
  it('identifiants uniques', () => {
    expect(new Set(TRAPS.map((t) => t.id)).size).toBe(TRAPS.length)
  })

  for (const trap of TRAPS) {
    describe(trap.name, () => {
      it('tous les coups sont légaux', () => {
        const chess = new Chess()
        for (const san of trap.moves) expect(() => chess.move(san), `${trap.id} : ${san}`).not.toThrow()
      })

      it('la faute est jouée par la victime, pas par celui qui tend le piège', () => {
        const mover = trap.blunder % 2 === 0 ? 'w' : 'b'
        expect(mover).not.toBe(trap.side)
        expect(trap.blunder).toBeLessThan(trap.moves.length - 1)
      })

      it('le résultat annoncé est réel', () => {
        const chess = new Chess()
        trap.moves.forEach((m) => chess.move(m))
        if (trap.result.type === 'mate') {
          expect(chess.isCheckmate()).toBe(true)
          // C'est bien le camp qui tend le piège qui mate.
          expect(chess.turn()).not.toBe(trap.side)
        } else {
          expect(material(chess, trap.side)).toBeGreaterThanOrEqual(trap.result.min)
        }
      })

      it('les coups sûrs sont légaux et différents de la faute', () => {
        const chess = new Chess()
        trap.moves.slice(0, trap.blunder).forEach((m) => chess.move(m))
        expect(trap.safe.length).toBeGreaterThan(0)
        for (const s of trap.safe) {
          expect(s).not.toBe(trap.moves[trap.blunder])
          expect(() => new Chess(chess.fen()).move(s), `${trap.id} : ${s}`).not.toThrow()
        }
      })

      it('les coups sont écrits en notation SAN canonique', () => {
        const chess = new Chess()
        for (const san of trap.moves) expect(chess.move(san).san).toBe(san)
      })
    })
  }

  it('les noms de la base Lichess correspondent aux positions des pièges', async () => {
    await loadOpenings()
    for (const [id, [ply, name]] of Object.entries(DB_NAMES)) {
      const trap = TRAPS.find((t) => t.id === id)!
      const chess = new Chess()
      const fens = [chess.fen()]
      trap.moves.slice(0, ply).forEach((m) => {
        chess.move(m)
        fens.push(chess.fen())
      })
      expect(openingOf(fens)?.name, id).toContain(name)
    }
  })
})
