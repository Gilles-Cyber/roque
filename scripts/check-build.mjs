// Après « vite build » :
// 1. vérifie que le CSS reste lisible par de vieux navigateurs (pas de @layer, pas de « width >= ») ;
// 2. vérifie le budget du premier chargement (connexions lentes) ;
// 3. écrit dist/sizes.json (affiché dans « À propos ») et injecte la liste des fichiers dans dist/sw.js.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const dist = new URL('../dist/', import.meta.url)
const file = (p) => new URL(p, dist)
const gz = (buf) => gzipSync(buf, { level: 9 }).length
let failed = false
const fail = (msg) => {
  console.error(`✗ ${msg}`)
  failed = true
}

const assets = readdirSync(file('assets'))
const css = assets.filter((n) => n.endsWith('.css')).map((n) => readFileSync(file(`assets/${n}`), 'utf8')).join('\n')
if (/@layer\b/.test(css)) fail('CSS : @layer (ignoré en bloc par Chrome < 99)')
if (/@media\s*\(\s*width\s*[<>]=?/.test(css)) fail('CSS : requête « width >= » (Chrome < 104)')
if (!/\.board\b/.test(css)) fail('CSS : la feuille de style semble incomplète')

// Premier chargement : index.html + fichiers qu'il référence directement (script, CSS, préchargements).
const html = readFileSync(file('index.html'), 'utf8')
const initialFiles = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+)"/g)].map((m) => m[1])
const initial = gz(Buffer.from(html)) + initialFiles.reduce((s, f) => s + gz(readFileSync(file(f))), 0)
const BUDGET = 70_000
console.log(`premier chargement : ${(initial / 1000).toFixed(1)} Ko compressés (${initialFiles.join(', ')})`)
if (initial > BUDGET) fail(`premier chargement trop lourd : ${initial} o > ${BUDGET} o`)

const label = (name) => {
  if (name.startsWith('openings')) return ['Noms d’ouvertures (base Lichess)', 'Au premier écran qui affiche une ouverture']
  if (name.startsWith('puzzles')) return ['Exercices tactiques (1 700)', 'À l’ouverture de Tactiques']
  return null
}
const files = []
for (const name of assets) {
  const l = label(name)
  if (l) files.push({ name: l[0], bytes: statSync(file(`assets/${name}`)).size, gzip: gz(readFileSync(file(`assets/${name}`))), when: l[1] })
}
const engineBytes = ['js', 'wasm'].reduce((s, ext) => s + statSync(file(`engine/stockfish-19-lite-single.${ext}`)).size, 0)
files.push({ name: 'Moteur Stockfish 19 (WebAssembly)', bytes: engineBytes, gzip: 0, when: 'Au premier lancement d’une partie, une seule fois' })
writeFileSync(file('sizes.json'), JSON.stringify({ initial, files }))

const list = assets.map((n) => `/assets/${n}`)
const version = createHash('sha256').update(list.join('|')).digest('hex').slice(0, 12)
const sw = readFileSync(file('sw.js'), 'utf8').replace("'__VERSION__'", JSON.stringify(version)).replace("'__ASSETS__'", JSON.stringify(list))
writeFileSync(file('sw.js'), sw)
console.log(`service worker : version ${version}, ${list.length} fichiers préchargés`)
process.exit(failed ? 1 : 0)
