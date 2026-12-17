import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { REPERTOIRE } from '../src/data/repertoire'
import { parsePgnMoves } from '../src/lib/chess'

const db = new Set<string>()
for (const l of ['a', 'b', 'c', 'd', 'e']) {
  const rows = readFileSync(new URL(`../data/lichess-openings/${l}.tsv`, import.meta.url), 'utf8').trim().split('\n').slice(1)
  for (const row of rows) {
    const [, name, pgn] = row.split('\t')
    db.add(`${name}\t${pgn}`)
  }
}

describe('répertoire : lignes recopiées de la base Lichess et validées par chess.js', () => {
  it('identifiants uniques', () => {
    expect(new Set(REPERTOIRE.map((l) => l.id)).size).toBe(REPERTOIRE.length)
  })
  it('contient des lignes pour les deux couleurs', () => {
    expect(REPERTOIRE.some((l) => l.color === 'w')).toBe(true)
    expect(REPERTOIRE.some((l) => l.color === 'b')).toBe(true)
  })
  for (const line of REPERTOIRE) {
    it(`${line.id} figure tel quel dans la base (nom + coups)`, () => {
      expect(db.has(`${line.name}\t${line.pgn}`)).toBe(true)
    })
    it(`${line.id} : chaque coup est légal`, () => {
      const chess = new Chess()
      for (const san of parsePgnMoves(line.pgn)) expect(chess.move(san).san).toBe(san)
    })
    it(`${line.id} : le joueur a au moins trois coups à retrouver`, () => {
      const n = parsePgnMoves(line.pgn).length
      const mine = line.color === 'w' ? Math.ceil(n / 2) : Math.floor(n / 2)
      expect(mine).toBeGreaterThanOrEqual(3)
    })
  }
})
