import { useEffect, useState } from 'preact/hooks'
import { loadOpenings, openingOf, type OpeningName } from '../lib/openings'

/** Affiche le nom de l'ouverture (base Lichess) pour une suite de positions. */
export function OpeningLabel({ fens }: { fens: string[] }) {
  const [name, setName] = useState<OpeningName | null>(null)
  useEffect(() => {
    let alive = true
    loadOpenings()
      .then(() => alive && setName(openingOf(fens)))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [fens.join('|')])
  return (
    <div class="opening" aria-live="polite">
      <span class="eco">{name?.eco ?? '—'}</span>
      <span>{name ? name.fr : 'Position de départ'}</span>
    </div>
  )
}
