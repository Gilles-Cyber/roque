// Thèmes tactiques de la base d'exercices Lichess (identifiants d'origine, libellés en français).
export const THEMES = [
  { id: 'mateIn1', label: 'Mat en 1' },
  { id: 'mateIn2', label: 'Mat en 2' },
  { id: 'mateIn3', label: 'Mat en 3' },
  { id: 'fork', label: 'Fourchette' },
  { id: 'pin', label: 'Clouage' },
  { id: 'skewer', label: 'Enfilade' },
  { id: 'discoveredAttack', label: 'Attaque à la découverte' },
  { id: 'hangingPiece', label: 'Pièce en prise' },
  { id: 'sacrifice', label: 'Sacrifice' },
  { id: 'deflection', label: 'Déviation' },
  { id: 'attraction', label: 'Attraction' },
  { id: 'backRankMate', label: 'Mat du couloir' },
  { id: 'promotion', label: 'Promotion' },
  { id: 'endgame', label: 'Finale' },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

export const LEVELS = [
  { id: 1, label: 'Débutant', min: 0, max: 1200 },
  { id: 2, label: 'Intermédiaire', min: 1200, max: 1600 },
  { id: 3, label: 'Avancé', min: 1600, max: 2000 },
  { id: 4, label: 'Expert', min: 2000, max: 4000 },
] as const

export const themeLabel = (id: string) => THEMES.find((t) => t.id === id)?.label ?? id
