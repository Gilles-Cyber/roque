// Progression : tout reste dans le navigateur (localStorage), aucun compte, aucun serveur.
import { useEffect, useState } from 'preact/hooks'
import { newCard, review, type Card } from './srs'

export interface Score {
  ok: number
  ko: number
}

export interface GameRecord {
  date: number
  level: number
  color: 'w' | 'b'
  result: 'win' | 'loss' | 'draw'
  opening: string
  moves: number
  blunders?: number
  mistakes?: number
}

export interface Progress {
  version: 1
  days: string[]
  cards: Record<string, Card>
  lines: Record<string, Score>
  traps: Record<string, Score>
  themes: Record<string, Score>
  puzzlesSolved: string[]
  puzzleRating: number
  games: GameRecord[]
  settings: { level: number; color: 'w' | 'b' | 'random'; sound: boolean }
}

const KEY = 'roque:v1'

const empty = (): Progress => ({
  version: 1,
  days: [],
  cards: {},
  lines: {},
  traps: {},
  themes: {},
  puzzlesSolved: [],
  puzzleRating: 1200,
  games: [],
  settings: { level: 3, color: 'w', sound: true },
})

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...empty(), ...JSON.parse(raw) }
  } catch {
    /* stockage illisible ou bloqué : on repart de zéro */
  }
  return empty()
}

let state = load()
const listeners = new Set<() => void>()

export const getProgress = () => state

export function update(fn: (p: Progress) => void) {
  const next = structuredClone(state)
  fn(next)
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* stockage plein ou mode privé : la session continue sans sauvegarde */
  }
  listeners.forEach((l) => l())
}

export function useProgress(): Progress {
  const [, force] = useState(0)
  useEffect(() => {
    const l = () => force((n) => n + 1)
    listeners.add(l)
    return () => void listeners.delete(l)
  }, [])
  return state
}

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function markDay(p: Progress) {
  const t = today()
  if (!p.days.includes(t)) p.days = [...p.days, t].slice(-400)
}

/** Série de jours consécutifs avec au moins une activité (aujourd'hui ou hier compris). */
export function streak(days: string[], now = new Date()): number {
  const set = new Set(days)
  const d = new Date(now)
  if (!set.has(today(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(today(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

const bump = (map: Record<string, Score>, key: string, ok: boolean) => {
  const s = map[key] ?? { ok: 0, ko: 0 }
  map[key] = ok ? { ...s, ok: s.ok + 1 } : { ...s, ko: s.ko + 1 }
}

export function recordLine(id: string, errors: number) {
  update((p) => {
    p.cards[id] = review(p.cards[id] ?? newCard(), errors)
    bump(p.lines, id, errors === 0)
    markDay(p)
  })
}

export function recordTrap(id: string, ok: boolean) {
  update((p) => {
    bump(p.traps, id, ok)
    markDay(p)
  })
}

export function recordPuzzle(id: string, rating: number, themes: string[], ok: boolean) {
  update((p) => {
    for (const t of themes) bump(p.themes, t, ok)
    if (ok && !p.puzzlesSolved.includes(id)) p.puzzlesSolved = [...p.puzzlesSolved, id].slice(-3000)
    // Classement simple de type Elo, pour proposer des exercices de ton niveau.
    const expected = 1 / (1 + 10 ** ((rating - p.puzzleRating) / 400))
    p.puzzleRating = Math.round(Math.max(400, Math.min(3000, p.puzzleRating + 32 * ((ok ? 1 : 0) - expected))))
    markDay(p)
  })
}

export function recordGame(g: GameRecord) {
  update((p) => {
    p.games = [g, ...p.games].slice(0, 50)
    markDay(p)
  })
}

export function patchGame(date: number, patch: Partial<GameRecord>) {
  update((p) => {
    p.games = p.games.map((g) => (g.date === date ? { ...g, ...patch } : g))
  })
}

export function setSettings(s: Partial<Progress['settings']>) {
  update((p) => {
    p.settings = { ...p.settings, ...s }
  })
}

export function resetProgress() {
  state = empty()
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* rien à effacer */
  }
  listeners.forEach((l) => l())
}

export const rate = (s?: Score) => (s && s.ok + s.ko > 0 ? Math.round((100 * s.ok) / (s.ok + s.ko)) : null)
