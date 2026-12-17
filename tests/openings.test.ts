import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { loadOpenings, openingOf, translate } from '../src/lib/openings'
import { posKey } from '../src/lib/poskey'

const fensOf = (sans: string[]) => {
  const c = new Chess()
  const out = [c.fen()]
  for (const s of sans) {
    c.move(s)
    out.push(c.fen())
  }
  return out
}

describe('nom de l’ouverture', () => {
  it('clé stable, indépendante des compteurs de coups', () => {
    expect(posKey('8/8/8/8/8/8/8/K6k w - - 0 1')).toBe(posKey('8/8/8/8/8/8/8/K6k w - - 12 40'))
    expect(posKey('8/8/8/8/8/8/8/K6k w - - 0 1')).not.toBe(posKey('8/8/8/8/8/8/8/K6k b - - 0 1'))
  })
  it('reconnaît les ouvertures classiques', async () => {
    await loadOpenings()
    expect(openingOf(fensOf(['e4', 'c5']))?.name).toBe('Sicilian Defense')
    expect(openingOf(fensOf(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']))?.name).toBe('Ruy Lopez')
    expect(openingOf(fensOf(['d4', 'd5', 'c4']))?.name).toBe("Queen's Gambit")
  })
  it('garde le nom le plus profond quand on sort de la théorie', async () => {
    await loadOpenings()
    const name = openingOf(fensOf(['e4', 'c5', 'a3', 'h6', 'h3', 'a6']))?.name
    expect(name).toMatch(/^Sicilian Defense/)
  })
  it('traduit les familles', () => {
    expect(translate('Sicilian Defense: Najdorf Variation')).toBe('Défense sicilienne : Najdorf Variation')
    expect(translate('Italian Game')).toBe('Partie italienne')
  })
})
