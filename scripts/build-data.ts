// Prépare les données embarquées à partir des bases libres de Lichess (CC0).
//   node --experimental-strip-types scripts/build-data.ts [chemin/vers/lichess_db_puzzle.csv]
// - data/lichess-openings/*.tsv  → src/data/gen/openings.json  (nom d'ouverture par position)
// - puzzles CSV (optionnel)      → src/data/gen/puzzles.json   (sélection équilibrée par thème et niveau)
import { readFileSync, writeFileSync, statSync, existsSync } from 'node:fs'
import { Chess } from 'chess.js'
import { posKey } from '../src/lib/poskey.ts'
import { THEMES } from '../src/data/themes.ts'

const root = new URL('../', import.meta.url)
const path = (p: string) => new URL(p, root)

// --- Ouvertures ---
const openings: Record<string, [string, string]> = {}
let rows = 0
for (const letter of ['a', 'b', 'c', 'd', 'e']) {
  const lines = readFileSync(path(`data/lichess-openings/${letter}.tsv`), 'utf8').trim().split('\n').slice(1)
  for (const line of lines) {
    const [eco, name, pgn] = line.split('\t')
    const chess = new Chess()
    chess.loadPgn(pgn)
    const key = posKey(chess.fen())
    // Une même position peut avoir plusieurs lignes : on garde le premier nom, comme Lichess.
    if (!openings[key]) openings[key] = [eco, name]
    rows++
  }
}
writeFileSync(path('src/data/gen/openings.json'), JSON.stringify(openings))
console.log(`ouvertures : ${rows} lignes, ${Object.keys(openings).length} positions`)

// --- Exercices tactiques ---
const csv = process.argv[2]
if (csv && existsSync(csv)) {
  type P = { id: string; fen: string; moves: string; rating: number; themes: string[]; pop: number }
  const all: P[] = []
  for (const line of readFileSync(csv, 'utf8').split('\n').slice(1)) {
    const [id, fen, moves, rating, dev, pop, plays, themes] = line.split(',')
    if (!id || Number(dev) > 90 || Number(pop) < 85 || Number(plays) < 300) continue
    all.push({ id, fen, moves, rating: Number(rating), themes: themes.split(' '), pop: Number(pop) })
  }
  all.sort((a, b) => b.pop - a.pop)
  const bands = [[0, 1200], [1200, 1600], [1600, 2000], [2000, 4000]]
  const chosen = new Map<string, P>()
  for (const theme of THEMES) {
    for (const [lo, hi] of bands) {
      let n = 0
      for (const p of all) {
        if (n >= 40) break
        if (p.rating >= lo && p.rating < hi && p.themes.includes(theme.id)) {
          chosen.set(p.id, p)
          n++
        }
      }
    }
  }
  const keep = new Set<string>(THEMES.map((t) => t.id))
  const out = [...chosen.values()]
    .sort((a, b) => a.rating - b.rating)
    .map((p) => [p.id, p.fen, p.moves, p.rating, p.themes.filter((t) => keep.has(t)).join(' ')])
  writeFileSync(path('src/data/gen/puzzles.json'), JSON.stringify(out))
  console.log(`exercices : ${out.length} retenus sur ${all.length} candidats`)
}

// --- Tailles annoncées à l'utilisateur ---
const engine = statSync(path('public/engine/stockfish-19-lite-single.wasm')).size +
  statSync(path('public/engine/stockfish-19-lite-single.js')).size
writeFileSync(path('src/data/gen/meta.json'), JSON.stringify({ engineBytes: engine }))
console.log(`moteur : ${(engine / 1e6).toFixed(2)} Mo`)
