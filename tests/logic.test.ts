import { describe, expect, it } from 'vitest'
import { classify, formatEval, winChance } from '../src/lib/analysis'
import { isDue, newCard, review } from '../src/lib/srs'
import { streak, today } from '../src/lib/progress'

describe('classement des coups', () => {
  it('probabilité de gain symétrique', () => {
    expect(winChance(0)).toBeCloseTo(50)
    expect(winChance(300) + winChance(-300)).toBeCloseTo(100)
  })
  it('seuils Lichess', () => {
    expect(classify(0, 0, 'e2e4', 'e2e4')).toBe('best')
    expect(classify(50, 20, 'a2a3', 'e2e4')).toBe('good')
    expect(classify(0, -900, 'a2a3', 'e2e4')).toBe('blunder')
    expect(classify(0, -250, 'a2a3', 'e2e4')).toBe('mistake')
    expect(classify(0, -120, 'a2a3', 'e2e4')).toBe('inaccuracy')
  })
  it('affichage', () => {
    expect(formatEval(130)).toBe('+1,3')
    expect(formatEval(-50)).toBe('-0,5')
    expect(formatEval(9997, 3)).toBe('M3')
  })
})

describe('répétition espacée', () => {
  const now = 1_700_000_000_000
  it('une ligne parfaite s’espace : 1 jour, 3 jours, puis plus', () => {
    let c = review(newCard(now), 0, now)
    expect(c.interval).toBe(1)
    c = review(c, 0, now)
    expect(c.interval).toBe(3)
    c = review(c, 0, now)
    expect(c.interval).toBeGreaterThan(3)
  })
  it('une ligne ratée revient vite et devient plus difficile', () => {
    const good = review(review(newCard(now), 0, now), 0, now)
    const bad = review(good, 2, now)
    expect(bad.due - now).toBeLessThanOrEqual(86_400_000)
    expect(bad.ease).toBeLessThan(good.ease)
    expect(bad.lapses).toBe(1)
    expect(isDue(bad, now + 86_400_000)).toBe(true)
  })
})

describe('série de jours', () => {
  const d = (offset: number) => {
    const x = new Date(2026, 11, 17)
    x.setDate(x.getDate() - offset)
    return today(x)
  }
  const now = new Date(2026, 11, 17, 12)
  it('compte les jours consécutifs', () => {
    expect(streak([d(0), d(1), d(2), d(4)], now)).toBe(3)
  })
  it('la série tient encore si on ne s’est pas entraîné aujourd’hui', () => {
    expect(streak([d(1), d(2)], now)).toBe(2)
  })
  it('zéro après un jour manqué', () => {
    expect(streak([d(2), d(3)], now)).toBe(0)
  })
})
