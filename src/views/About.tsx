import { useEffect, useState } from 'preact/hooks'
import { mo, useEngineCached } from '../components/EngineStatus'
import { ENGINE_BYTES } from '../lib/engine'

interface Sizes {
  initial: number
  files: { name: string; bytes: number; gzip: number; when: string }[]
}
const ko = (b: number) => `${Math.max(1, Math.round(b / 1000))} Ko`

export default function About() {
  const [sizes, setSizes] = useState<Sizes | null>(null)
  const cached = useEngineCached()
  useEffect(() => {
    fetch('/sizes.json')
      .then((r) => (r.ok ? r.json() : null))
      .then(setSizes)
      .catch(() => undefined)
  }, [])
  return (
    <div class="page prose">
      <header class="page-head">
        <h1>À propos</h1>
        <p class="lead">Roque est une application d’entraînement aux échecs qui fonctionne entièrement dans ton navigateur : pas de compte, pas de publicité, pas de serveur.</p>
      </header>

      <section class="card">
        <h2 class="h3">Ce que tu télécharges</h2>
        <p>Le premier chargement est léger ; le reste n’arrive que quand tu ouvres l’écran qui en a besoin, puis il est gardé pour un usage hors connexion.</p>
        {sizes ? (
          <table class="games">
            <thead><tr><th>Partie</th><th>Taille transférée</th><th>Quand</th></tr></thead>
            <tbody>
              <tr><td>Application (premier chargement)</td><td>{ko(sizes.initial)}</td><td>À l’ouverture</td></tr>
              {sizes.files.map((f) => (
                <tr key={f.name}><td>{f.name}</td><td>{f.gzip ? ko(f.gzip) : mo(f.bytes)}</td><td>{f.when}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p class="muted">Moteur Stockfish : {mo(ENGINE_BYTES)}, téléchargé seulement au premier lancement d’une partie.</p>
        )}
        <p class="small muted">Moteur {cached ? 'déjà présent sur cet appareil.' : 'pas encore téléchargé.'}</p>
      </section>

      <section class="card">
        <h2 class="h3">Installer l’application</h2>
        <p>Sur Android (Chrome) : menu ⋮ puis « Installer l’application » ou « Ajouter à l’écran d’accueil ». Sur iPhone (Safari) : bouton Partager puis « Sur l’écran d’accueil ». Une fois chargée, l’application fonctionne sans connexion.</p>
      </section>

      <section class="card">
        <h2 class="h3">Sources et licences</h2>
        <ul>
          <li>
            <b>Moteur</b> : <a href="https://stockfishchess.org" target="_blank" rel="noopener noreferrer">Stockfish 19</a> compilé en WebAssembly par{' '}
            <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener noreferrer">stockfish.js</a> (version « lite single » 19.0.2), sous licence{' '}
            <a href="/engine/COPYING.txt">GNU GPL v3</a>. Les fichiers sont distribués sans modification ; leur code source est disponible sur{' '}
            <a href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2" target="_blank" rel="noopener noreferrer">github.com/nmrugg/stockfish.js</a> et{' '}
            <a href="https://github.com/official-stockfish/Stockfish" target="_blank" rel="noopener noreferrer">github.com/official-stockfish/Stockfish</a>.
          </li>
          <li>
            <b>Noms et lignes d’ouvertures</b> : <a href="https://github.com/lichess-org/chess-openings" target="_blank" rel="noopener noreferrer">lichess-org/chess-openings</a>, domaine public (CC0).
          </li>
          <li>
            <b>Exercices tactiques</b> : <a href="https://database.lichess.org/#puzzles" target="_blank" rel="noopener noreferrer">base d’exercices Lichess</a>, domaine public (CC0). Sélection de 1 700 exercices.
          </li>
          <li>
            <b>Pièces</b> : jeu « Cburnett » de Colin M. L. Burnett (<a href="https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>), licence <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.fr" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>, fichiers non modifiés.
          </li>
          <li>
            <b>Règles</b> : <a href="https://github.com/jhlywa/chess.js" target="_blank" rel="noopener noreferrer">chess.js</a> (BSD-2) ; interface : <a href="https://preactjs.com" target="_blank" rel="noopener noreferrer">Preact</a> (MIT).
          </li>
        </ul>
        <p class="small muted">Niveaux du bot : au-dessus de 1 400, la force est réglée par l’option Elo intégrée à Stockfish ; les niveaux 1 à 3 sont des approximations (coups au hasard, faible profondeur), pas des Elo mesurés.</p>
      </section>
    </div>
  )
}
