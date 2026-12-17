// Fait vérifier par Stockfish (le moteur de l'application, dans le navigateur) les affirmations des
// exercices « évite le piège » : chaque coup présenté comme sûr doit valoir nettement mieux que la
// faute, et ne pas perdre la partie.
import { expect, test } from '@playwright/test'
import { Chess } from 'chess.js'
import { TRAPS } from '../src/data/traps'

test.beforeEach(({}, info) => test.skip(info.project.name !== 'ordinateur', 'une seule fois suffit'))

test('coups sûrs des pièges vérifiés par Stockfish', async ({ page }) => {
  test.setTimeout(300_000)
  await page.goto('/')
  const jobs: { trap: string; move: string; fen: string; blunder: boolean }[] = []
  for (const trap of TRAPS) {
    const c = new Chess()
    trap.moves.slice(0, trap.blunder).forEach((m) => c.move(m))
    for (const move of [...trap.safe, trap.moves[trap.blunder]]) {
      const after = new Chess(c.fen())
      after.move(move)
      jobs.push({ trap: trap.id, move, fen: after.fen(), blunder: move === trap.moves[trap.blunder] })
    }
  }
  const evals: number[] = await page.evaluate(async (fens) => {
    const worker = new Worker('/engine/stockfish-19-lite-single.js')
    const send = (cmd: string, until: string, onLine?: (l: string) => void) =>
      new Promise<void>((resolve) => {
        worker.onmessage = (e) => {
          const line = String(e.data)
          onLine?.(line)
          if (line.startsWith(until)) resolve()
        }
        worker.postMessage(cmd)
      })
    await send('uci', 'uciok')
    await send('isready', 'readyok')
    const out: number[] = []
    for (const fen of fens) {
      let score = 0
      worker.postMessage(`position fen ${fen}`)
      await send('go depth 14', 'bestmove', (l) => {
        const cp = / score cp (-?\d+)/.exec(l)
        const mate = / score mate (-?\d+)/.exec(l)
        if (cp) score = Number(cp[1])
        if (mate) score = Number(mate[1]) > 0 ? 10_000 : -10_000
      })
      // Score du point de vue du camp au trait (celui qui tend le piège) : on l'inverse pour la victime.
      out.push(-score)
    }
    worker.terminate()
    return out
  }, jobs.map((j) => j.fen))

  const report: string[] = []
  for (const trap of TRAPS) {
    const rows = jobs.map((j, i) => ({ ...j, ev: evals[i] })).filter((j) => j.trap === trap.id)
    const blunder = rows.find((r) => r.blunder)!
    for (const r of rows.filter((x) => !x.blunder)) {
      const ok = r.ev >= blunder.ev + 200 && r.ev > -300
      report.push(`${ok ? 'ok' : 'ÉCHEC'} ${trap.id}: ${r.move} ${r.ev} (faute ${blunder.move} ${blunder.ev})`)
    }
  }
  console.log(report.join('\n'))
  expect(report.filter((l) => l.startsWith('ÉCHEC'))).toEqual([])
})
