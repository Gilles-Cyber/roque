import { expect, test } from '@playwright/test'
import { Chess } from 'chess.js'
import puzzles from '../src/data/gen/puzzles.json' with { type: 'json' }
import { REPERTOIRE } from '../src/data/repertoire'
import { TRAPS } from '../src/data/traps'
import { clickSquare, drag, noHorizontalOverflow, play, waitFen, watchErrors } from './helpers'

const placement = (fen: string) => fen.split(' ')[0]

test('accueil : navigation complète, sans erreur ni débordement', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Joue mieux')
  await noHorizontalOverflow(page)
  for (const [label, heading] of [
    ['Ouvertures', 'Répertoire d’ouvertures'],
    ['Pièges', 'Pièges d’ouverture'],
    ['Tactiques', 'Tactiques'],
    ['Progrès', 'Progrès'],
    ['Jouer', 'Jouer contre le bot'],
  ]) {
    await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: label }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    await noHorizontalOverflow(page)
  }
  await page.goto('/#/a-propos')
  await expect(page.getByText('GNU GPL v3')).toBeVisible()
  await expect(page.getByText('Premier chargement'.replace('P', 'p'), { exact: false }).first()).toBeVisible()
  expect(errors).toEqual([])
})

test('ouverture avec les Blancs : rejouer la ligne de mémoire, sans faute', async ({ page }) => {
  const line = REPERTOIRE.find((l) => l.id === 'w-caro-avance')!
  await page.goto(`/#/ouvertures/${line.id}/entrainement`)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Caro-Kann')
  const sans = line.pgn.replace(/\d+\./g, '').trim().split(/\s+/)
  // Avant chaque coup blanc, on attend la bonne position, puis on joue le coup.
  const c2 = new Chess()
  for (let i = 0; i < sans.length; i++) {
    if (i % 2 === 0) {
      await waitFen(page, placement(c2.fen()))
      const mv = new Chess(c2.fen()).move(sans[i])
      await play(page, mv.from + mv.to)
    }
    c2.move(sans[i])
  }
  await expect(page.getByText('Ligne parfaite')).toBeVisible()
  await expect(page.locator('.opening')).toContainText('Caro-Kann')
  // La progression est enregistrée.
  await page.goto('/#/ouvertures')
  await expect(page.locator(`a[href="#/ouvertures/${line.id}"]`)).toContainText('100 %')
})

test('ouverture avec les Noirs : l’adversaire commence, erreur puis indice', async ({ page }) => {
  const line = REPERTOIRE.find((l) => l.id === 'b-scandinave')!
  await page.goto(`/#/ouvertures/${line.id}/entrainement`)
  const sans = line.pgn.replace(/\d+\./g, '').trim().split(/\s+/)
  const c = new Chess()
  c.move(sans[0])
  await waitFen(page, placement(c.fen()))
  // Mauvais coup volontaire : refusé, la position ne change pas.
  await play(page, 'e7e5')
  await expect(page.locator('.feedback')).toContainText('pas le coup attendu')
  await waitFen(page, placement(c.fen()))
  for (let i = 1; i < sans.length; i++) {
    if (i % 2 === 1) {
      await waitFen(page, placement(c.fen()))
      const mv = new Chess(c.fen()).move(sans[i])
      await drag(page, mv.from + mv.to)
    }
    c.move(sans[i])
  }
  await expect(page.getByText('Ligne terminée avec 1 erreur')).toBeVisible()
})

test('piège « trouve le coup » : mat de Légal', async ({ page }) => {
  const trap = TRAPS.find((t) => t.id === 'legal')!
  await page.goto(`/#/pieges/${trap.id}/trouve`)
  const c = new Chess()
  trap.moves.slice(0, trap.blunder + 1).forEach((m) => c.move(m))
  await waitFen(page, placement(c.fen()))
  await expect(page.locator('.feedback')).toContainText('Punis-le')
  for (let i = trap.blunder + 1; i < trap.moves.length; i++) {
    if (i % 2 === (trap.side === 'w' ? 0 : 1)) {
      await waitFen(page, placement(c.fen()))
      const mv = new Chess(c.fen()).move(trap.moves[i])
      await play(page, mv.from + mv.to)
    }
    c.move(trap.moves[i])
  }
  await expect(page.getByText('Piège refermé sans faute')).toBeVisible()
  await expect(page.locator('.opening')).not.toContainText('Position de départ')
})

test('piège « évite le piège » : la faute est punie, le bon coup est reconnu', async ({ page }) => {
  const trap = TRAPS.find((t) => t.id === 'berger')!
  await page.goto(`/#/pieges/${trap.id}/evite`)
  const c = new Chess()
  trap.moves.slice(0, trap.blunder).forEach((m) => c.move(m))
  await waitFen(page, placement(c.fen()))
  await play(page, 'g8f6')
  await expect(page.getByText('c’est exactement le piège')).toBeVisible()
  // La punition se rejoue jusqu'au mat.
  const end = new Chess()
  trap.moves.forEach((m) => end.move(m))
  await waitFen(page, placement(end.fen()))
  await page.getByRole('button', { name: 'Recommencer' }).click()
  await waitFen(page, placement(c.fen()))
  await play(page, 'g7g6')
  await expect(page.getByText('tu évites le piège')).toBeVisible()
})

test('tactique : résoudre un exercice de la base Lichess', async ({ page }) => {
  await page.goto('/#/tactiques')
  await page.getByLabel('Thème').selectOption('mateIn2')
  const eyebrow = page.locator('.panel .eyebrow').first()
  await expect(eyebrow).toContainText('Exercice')
  const id = (await eyebrow.textContent())!.match(/Exercice (\S+)/)![1]
  const puzzle = (puzzles as unknown as [string, string, string][]).find((p) => p[0] === id)!
  const c = new Chess(puzzle[1])
  const moves = puzzle[2].split(' ')
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i]
    if (i % 2 === 1) {
      await waitFen(page, placement(c.fen()))
      await play(page, m.slice(0, 4))
      if (m[4]) {
        const names: Record<string, string> = { q: 'dame', r: 'tour', b: 'fou', n: 'cavalier' }
        await page.getByRole('dialog').getByRole('button', { name: names[m[4]] }).click()
      }
    }
    c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
  }
  await expect(page.getByText('Réussi du premier coup')).toBeVisible()
  await expect(page.locator('.chips .chip').first()).toBeVisible()
})

test('partie contre le bot puis analyse automatique', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('/#/jouer')
  await expect(page.getByText(/Stockfish \(\d,\d Mo\)/)).toBeVisible()
  await page.getByRole('radio', { name: /Débutant/ }).click()
  await page.getByRole('radio', { name: 'Les Blancs' }).click()
  await page.getByRole('button', { name: 'Commencer la partie' }).click()
  await expect(page.locator('.your-turn')).toBeVisible({ timeout: 90_000 })
  await play(page, 'e2e4')
  await expect(page.locator('.moves .mv')).toHaveCount(2, { timeout: 30_000 })
  await expect(page.locator('.opening')).not.toContainText('Position de départ')
  await expect(page.locator('.your-turn')).toBeVisible()
  await play(page, 'd2d4')
  await expect(page.locator('.moves .mv')).toHaveCount(4, { timeout: 30_000 })
  await page.getByRole('button', { name: 'Abandonner' }).click()
  await expect(page.getByText('Tu as abandonné')).toBeVisible()
  await expect(page.locator('.summary')).toContainText('gaffe', { timeout: 120_000 })
  await expect(page.locator('.summary')).toContainText('meilleur')
  // La partie apparaît dans la progression.
  await page.goto('/#/progres')
  await expect(page.locator('table.games tbody tr').first()).toContainText('Défaite')
})

test('hors connexion : l’application rechargée fonctionne sans réseau', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  // Attend que le service worker ait préchargé les écrans.
  await expect
    .poll(async () => page.evaluate(async () => (await (await caches.open('roque-assets')).keys()).length), { timeout: 30_000 })
    .toBeGreaterThan(10)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Joue mieux')
  await page.goto('/#/pieges/berger/trouve')
  await expect(page.locator('.board')).toBeVisible()
  await page.goto('/#/tactiques')
  await expect(page.locator('.panel .eyebrow').first()).toContainText('Exercice')
  await context.setOffline(false)
})

test('échiquier au clavier', async ({ page }) => {
  await page.goto('/#/ouvertures/w-londres/entrainement')
  const board = page.locator('.board').first()
  await board.focus()
  // Curseur en e2 au départ : on va en d2, on choisit, on monte de deux cases.
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(page.locator('.feedback')).toContainText('bien joué')
  void clickSquare
})
