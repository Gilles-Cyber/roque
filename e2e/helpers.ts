import { expect, type Page } from '@playwright/test'

/** Collecte les erreurs JavaScript de la page. */
export function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  return errors
}

export async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, `débordement horizontal sur ${page.url()}`).toBeLessThanOrEqual(0)
}

/** Clique au centre d'une case de l'échiquier (tient compte de l'orientation). */
export async function clickSquare(page: Page, square: string, board = page.locator('.board').first()) {
  const box = await board.boundingBox()
  if (!box) throw new Error('échiquier introuvable')
  const flip = (await board.getAttribute('data-orientation')) === 'b'
  const f = square.charCodeAt(0) - 97
  const r = Number(square[1]) - 1
  const x = flip ? 7 - f : f
  const y = flip ? r : 7 - r
  await page.mouse.click(box.x + ((x + 0.5) * box.width) / 8, box.y + ((y + 0.5) * box.height) / 8)
}

/** Joue un coup « e2e4 » par deux clics. */
export async function play(page: Page, uci: string) {
  await clickSquare(page, uci.slice(0, 2))
  await clickSquare(page, uci.slice(2, 4))
}

/** Glisse une pièce d'une case à l'autre (souris ou doigt). */
export async function drag(page: Page, uci: string) {
  const board = page.locator('.board').first()
  const box = (await board.boundingBox())!
  const flip = (await board.getAttribute('data-orientation')) === 'b'
  const center = (sq: string) => {
    const f = sq.charCodeAt(0) - 97
    const r = Number(sq[1]) - 1
    const x = flip ? 7 - f : f
    const y = flip ? r : 7 - r
    return [box.x + ((x + 0.5) * box.width) / 8, box.y + ((y + 0.5) * box.height) / 8] as const
  }
  const [x1, y1] = center(uci.slice(0, 2))
  const [x2, y2] = center(uci.slice(2, 4))
  await page.mouse.move(x1, y1)
  await page.mouse.down()
  await page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 })
  await page.mouse.move(x2, y2, { steps: 4 })
  await page.mouse.up()
}

/** Attend que l'échiquier affiche une position donnée (placement des pièces). */
export async function waitFen(page: Page, fenStart: string) {
  await expect(page.locator('.board').first()).toHaveAttribute('data-fen', new RegExp(`^${fenStart.replace(/\//g, '\\/')}`))
}
