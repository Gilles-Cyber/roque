// Classement des coups après une partie, avec les seuils de Lichess (perte de chances de gain).

/** Probabilité de gain (0–100) pour le camp dont on donne l'évaluation en centipions. */
export function winChance(cp: number): number {
  const c = Math.max(-1000, Math.min(1000, cp))
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1)
}

export type Verdict = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder'

export const VERDICT_LABEL: Record<Verdict, string> = {
  best: 'Meilleur coup',
  good: 'Bon coup',
  inaccuracy: 'Imprécision',
  mistake: 'Erreur',
  blunder: 'Gaffe',
}

/**
 * @param before évaluation avant le coup, du point de vue du joueur qui joue.
 * @param after évaluation après le coup, du point de vue du même joueur.
 */
export function classify(before: number, after: number, played: string, best: string): Verdict {
  if (played === best) return 'best'
  const loss = winChance(before) - winChance(after)
  if (loss >= 30) return 'blunder'
  if (loss >= 20) return 'mistake'
  if (loss >= 10) return 'inaccuracy'
  return 'good'
}

/** Texte d'évaluation lisible : +1,3 ou M3. */
export function formatEval(cp: number, mate?: number): string {
  if (mate !== undefined) return `M${Math.abs(mate)}`
  const v = (cp / 100).toFixed(1).replace('.', ',')
  return cp > 0 ? `+${v}` : v
}
