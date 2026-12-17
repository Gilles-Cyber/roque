// Stockfish 19 « lite » (WebAssembly, GPL-3.0) dans un Web Worker.
// Le moteur n'est téléchargé que la première fois qu'on en a besoin (partie, analyse),
// avec une barre de progression ; ensuite il est servi par le cache (hors connexion compris).
import meta from '../data/gen/meta.json'

const BASE = '/engine/stockfish-19-lite-single'
export const ENGINE_BYTES: number = meta.engineBytes

export interface Eval {
  /** Évaluation en centipions, du point de vue du camp au trait. */
  cp: number
  /** Mat en N (positif : le camp au trait mate). */
  mate?: number
  best: string
  pv: string[]
  depth: number
}

export interface GoOptions {
  depth?: number
  movetime?: number
  skill?: number
  elo?: number
  multipv?: number
}

type Progress = (loaded: number, total: number) => void

let worker: Worker | null = null
let ready: Promise<void> | null = null
let queue: Promise<unknown> = Promise.resolve()
let lineHandler: ((line: string) => void) | null = null

async function prefetch(onProgress?: Progress) {
  // Télécharge le .wasm avec suivi de progression : le Worker le retrouvera dans le cache.
  const res = await fetch(`${BASE}.wasm`)
  if (!res.ok || !res.body) throw new Error(`moteur introuvable (${res.status})`)
  const total = Number(res.headers.get('content-length')) || ENGINE_BYTES
  const reader = res.body.getReader()
  let loaded = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    loaded += value.length
    onProgress?.(Math.min(loaded, total), total)
  }
}

export const engineLoaded = () => ready !== null

export function loadEngine(onProgress?: Progress): Promise<void> {
  if (ready) return ready
  ready = (async () => {
    await prefetch(onProgress)
    worker = new Worker(`${BASE}.js`)
    worker.onmessage = (e: MessageEvent<string>) => lineHandler?.(String(e.data))
    await send('uci', (l) => l === 'uciok')
    await send('isready', (l) => l === 'readyok')
  })()
  ready.catch(() => {
    ready = null
    worker?.terminate()
    worker = null
  })
  return ready
}

function send(cmd: string, until: (line: string) => boolean, onLine?: (line: string) => void) {
  return new Promise<void>((resolve, reject) => {
    if (!worker) return reject(new Error('moteur non chargé'))
    const timer = setTimeout(() => reject(new Error(`le moteur ne répond pas à « ${cmd} »`)), 60_000)
    lineHandler = (line) => {
      onLine?.(line)
      if (until(line)) {
        clearTimeout(timer)
        lineHandler = null
        resolve()
      }
    }
    worker.postMessage(cmd)
  })
}

const post = (cmd: string) => worker?.postMessage(cmd)

/** Analyse une position. Les demandes sont traitées une par une, dans l'ordre. */
export function analyse(fen: string, opts: GoOptions = {}): Promise<Eval> {
  const job = queue.then(async () => {
    await loadEngine()
    const limit = opts.elo !== undefined
    post(`setoption name UCI_LimitStrength value ${limit}`)
    if (limit) post(`setoption name UCI_Elo value ${opts.elo}`)
    post(`setoption name Skill Level value ${opts.skill ?? 20}`)
    post(`setoption name MultiPV value ${opts.multipv ?? 1}`)
    post(`position fen ${fen}`)
    const result: Eval = { cp: 0, best: '', pv: [], depth: 0 }
    const go = opts.depth ? `go depth ${opts.depth}` : `go movetime ${opts.movetime ?? 500}`
    await send(go, (l) => l.startsWith('bestmove'), (line) => {
      if (line.startsWith('info') && line.includes(' pv ') && (!line.includes('multipv') || line.includes('multipv 1 '))) {
        const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0)
        const cp = / score cp (-?\d+)/.exec(line)
        const mate = / score mate (-?\d+)/.exec(line)
        result.depth = depth
        if (cp) {
          result.cp = Number(cp[1])
          result.mate = undefined
        }
        if (mate) {
          result.mate = Number(mate[1])
          result.cp = result.mate > 0 ? 10_000 - result.mate : -10_000 - result.mate
        }
        result.pv = line.split(' pv ')[1].trim().split(' ')
      }
      if (line.startsWith('bestmove')) result.best = line.split(' ')[1]
    })
    return result
  })
  queue = job.catch(() => undefined)
  return job
}

export function newGame() {
  post('ucinewgame')
}
