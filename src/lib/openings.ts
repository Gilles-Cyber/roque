// Nom de l'ouverture en cours, d'après la base libre Lichess chess-openings (CC0).
// Le fichier (≈ 60 Ko compressé) n'est chargé qu'à la première demande.
import { posKey } from './poskey'

type Db = Record<string, [string, string]>
let db: Db | null = null
let loading: Promise<Db> | null = null

export function loadOpenings(): Promise<Db> {
  if (db) return Promise.resolve(db)
  loading ??= import('../data/gen/openings.json').then((m) => (db = m.default as unknown as Db))
  return loading
}

export interface OpeningName {
  eco: string
  name: string
  /** Nom traduit pour l'affichage (familles principales). */
  fr: string
}

/** Nom de la position la plus profonde connue parmi la suite de positions (FEN) d'une partie. */
export function openingOf(fens: string[]): OpeningName | null {
  if (!db) return null
  for (let i = fens.length - 1; i >= 0; i--) {
    const hit = db[posKey(fens[i])]
    if (hit) return { eco: hit[0], name: hit[1], fr: translate(hit[1]) }
  }
  return null
}

// Traduction des familles les plus courantes ; le reste garde le nom anglais de la base.
const FAMILIES: [string, string][] = [
  ["Queen's Gambit Declined", 'Gambit dame refusé'],
  ["Queen's Gambit Accepted", 'Gambit dame accepté'],
  ["Queen's Gambit", 'Gambit dame'],
  ["Queen's Pawn Game", 'Partie du pion dame'],
  ["King's Pawn Game", 'Partie du pion roi'],
  ["King's Indian Defense", 'Défense est-indienne'],
  ["King's Gambit", 'Gambit du roi'],
  ['Nimzo-Indian Defense', 'Défense nimzo-indienne'],
  ['Sicilian Defense', 'Défense sicilienne'],
  ['French Defense', 'Défense française'],
  ['Caro-Kann Defense', 'Défense Caro-Kann'],
  ['Scandinavian Defense', 'Défense scandinave'],
  ['Pirc Defense', 'Défense Pirc'],
  ['Alekhine Defense', 'Défense Alekhine'],
  ['Italian Game', 'Partie italienne'],
  ['Ruy Lopez', 'Partie espagnole'],
  ['Scotch Game', 'Partie écossaise'],
  ['Vienna Game', 'Partie viennoise'],
  ["Petrov's Defense", 'Défense Petrov'],
  ['Philidor Defense', 'Défense Philidor'],
  ['Slav Defense', 'Défense slave'],
  ['Semi-Slav Defense', 'Défense semi-slave'],
  ['English Opening', 'Ouverture anglaise'],
  ['Dutch Defense', 'Défense hollandaise'],
  ['Grünfeld Defense', 'Défense Grünfeld'],
  ['Benoni Defense', 'Défense Benoni'],
  ['Englund Gambit', 'Gambit Englund'],
  ['Two Knights Defense', 'Défense des deux cavaliers'],
  ['Four Knights Game', 'Partie des quatre cavaliers'],
  ['Three Knights Opening', 'Partie des trois cavaliers'],
  ['Bishop’s Opening', 'Ouverture du fou'],
  ["Bishop's Opening", 'Ouverture du fou'],
  ['Zukertort Opening', 'Ouverture Zukertort'],
  ['Indian Defense', 'Défense indienne'],
]
// Les noms de variantes (Najdorf, Short…) restent ceux de la base, comme sur Lichess.
const WORDS: [RegExp, string][] = [[/Main Line/g, 'ligne principale']]

export function translate(name: string): string {
  const [family, rest] = name.split(': ')
  const fr = FAMILIES.find(([en]) => family === en)?.[1] ?? family
  if (!rest) return fr
  let r = rest
  for (const [re, w] of WORDS) r = r.replace(re, w)
  return `${fr} : ${r}`
}
