// Répétition espacée (inspirée de SM-2) : une ligne ratée revient vite, une ligne sue s'espace.
export interface Card {
  ease: number
  interval: number // jours
  due: number // horodatage ms
  reps: number
  lapses: number
}

const DAY = 86_400_000

export const newCard = (now = Date.now()): Card => ({ ease: 2.5, interval: 0, due: now, reps: 0, lapses: 0 })

/**
 * Met à jour une carte après une révision.
 * @param errors nombre de coups ratés pendant la ligne (0 = parfait).
 */
export function review(card: Card, errors: number, now = Date.now()): Card {
  if (errors > 0) {
    // Ratée : on la revoit dans 10 minutes, puis le lendemain si elle est encore ratée.
    const ease = Math.max(1.3, card.ease - 0.2 - 0.1 * Math.min(errors, 3))
    const interval = card.reps === 0 ? 0 : Math.min(1, card.interval)
    return { ease, interval, due: now + (interval === 0 ? 10 * 60_000 : DAY), reps: 0, lapses: card.lapses + 1 }
  }
  const reps = card.reps + 1
  const interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(card.interval * card.ease)
  return { ease: Math.min(3, card.ease + 0.1), interval, due: now + interval * DAY, reps, lapses: card.lapses }
}

export const isDue = (card: Card | undefined, now = Date.now()) => !card || card.due <= now

export function dueLabel(card: Card | undefined, now = Date.now()): string {
  if (!card || card.reps + card.lapses === 0) return 'Nouvelle'
  const diff = card.due - now
  if (diff <= 0) return 'À revoir'
  const days = Math.round(diff / DAY)
  if (days < 1) return 'Aujourd’hui'
  return days === 1 ? 'Demain' : `Dans ${days} j`
}
