import { useEffect, useState } from 'preact/hooks'
import type { ComponentType } from 'preact'
import { Icon } from './components/Icon'
import { Home } from './views/Home'

// Chaque écran est un morceau séparé : le premier chargement ne contient que l'accueil.
type Loader = () => Promise<{ default: ComponentType<{ params: string[] }> }>
const ROUTES: Record<string, Loader> = {
  jouer: () => import('./views/Play'),
  ouvertures: () => import('./views/Openings'),
  pieges: () => import('./views/Traps'),
  tactiques: () => import('./views/Tactics'),
  progres: () => import('./views/Stats'),
  'a-propos': () => import('./views/About'),
}

const NAV = [
  { to: '', label: 'Accueil', icon: 'home' },
  { to: 'jouer', label: 'Jouer', icon: 'play' },
  { to: 'ouvertures', label: 'Ouvertures', icon: 'book' },
  { to: 'pieges', label: 'Pièges', icon: 'trap' },
  { to: 'tactiques', label: 'Tactiques', icon: 'bolt' },
  { to: 'progres', label: 'Progrès', icon: 'chart' },
]

const parseHash = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)

export function App() {
  const [path, setPath] = useState(parseHash)
  const [view, setView] = useState<{ name: string; C: ComponentType<{ params: string[] }> } | null>(null)
  const [failed, setFailed] = useState(false)
  const name = path[0] ?? ''

  useEffect(() => {
    const on = () => {
      setPath(parseHash())
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    setFailed(false)
    const load = ROUTES[name]
    if (!load) return
    let alive = true
    load()
      .then((m) => alive && setView({ name, C: m.default }))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [name])

  useEffect(() => {
    const label = NAV.find((n) => n.to === name)?.label
    document.title = label && name ? `${label} · Roque` : 'Roque — entraînement aux échecs'
  }, [name])

  let content
  if (!ROUTES[name]) content = <Home />
  else if (failed)
    content = (
      <div class="empty">
        <p>Cet écran n’a pas pu être chargé (connexion coupée ?).</p>
        <button class="btn" onClick={() => location.reload()}>Réessayer</button>
      </div>
    )
  else if (view?.name === name) content = <view.C params={path.slice(1)} />
  else content = <div class="loading" role="status">Chargement…</div>

  return (
    <div class="shell">
      <a class="skip" href="#contenu">Aller au contenu</a>
      <aside class="side">
        <a class="brand" href="#/">
          <Logo />
          <span>Roque</span>
        </a>
        <nav aria-label="Navigation principale">
          {NAV.map((n) => (
            <a key={n.to} href={`#/${n.to}`} class={name === n.to ? 'active' : ''} aria-current={name === n.to ? 'page' : undefined}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </a>
          ))}
        </nav>
        <a class="side-foot" href="#/a-propos">À propos et licences</a>
      </aside>
      <main id="contenu" class="main">{content}</main>
    </div>
  )
}

export function Logo() {
  return (
    <svg class="logo" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <path d="M9 25h14v-3H9zM11 22l1-8h8l1 8M10 14h12v-3h-2V8h-2v3h-1V8h-2v3h-1V8h-2v3h-2z" fill="var(--bg)" />
    </svg>
  )
}
