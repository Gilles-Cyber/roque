// Niveaux du bot. Au-dessus de 1320, on utilise le réglage Elo intégré à Stockfish (UCI_Elo,
// calibré par l'équipe Stockfish) ; en dessous, des coups au hasard simulent un débutant.
import type { GoOptions } from './engine'

export interface Level {
  id: number
  name: string
  hint: string
  go: GoOptions
  /** Probabilité de jouer un coup légal au hasard (niveaux débutants). */
  random: number
}

export const BOT_LEVELS: Level[] = [
  { id: 1, name: 'Débutant', hint: 'Laisse souvent des pièces en prise', go: { depth: 1, skill: 0 }, random: 0.5 },
  { id: 2, name: 'Novice', hint: 'Fait encore des gaffes', go: { depth: 2, skill: 0 }, random: 0.2 },
  { id: 3, name: 'Amateur', hint: 'Joue correctement, sans plan', go: { depth: 5, skill: 3 }, random: 0.05 },
  { id: 4, name: 'Club', hint: 'Stockfish limité à ≈ 1400 Elo', go: { movetime: 400, elo: 1400 }, random: 0 },
  { id: 5, name: 'Confirmé', hint: 'Stockfish limité à ≈ 1700 Elo', go: { movetime: 500, elo: 1700 }, random: 0 },
  { id: 6, name: 'Fort', hint: 'Stockfish limité à ≈ 2000 Elo', go: { movetime: 600, elo: 2000 }, random: 0 },
  { id: 7, name: 'Expert', hint: 'Stockfish limité à ≈ 2400 Elo', go: { movetime: 800, elo: 2400 }, random: 0 },
  { id: 8, name: 'Maximum', hint: 'Stockfish sans limite (1,5 s par coup)', go: { movetime: 1500 }, random: 0 },
]

export const levelById = (id: number) => BOT_LEVELS.find((l) => l.id === id) ?? BOT_LEVELS[2]
