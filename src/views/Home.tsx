import { Icon } from '../components/Icon'
import { REPERTOIRE } from '../data/repertoire'
import { TRAPS } from '../data/traps'
import { useProgress, streak, rate } from '../lib/progress'
import { isDue } from '../lib/srs'
import { levelById } from '../lib/levels'

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Bonne nuit' : h < 18 ? 'Bonjour' : 'Bonsoir'
}

export function Home() {
  const p = useProgress()
  const days = streak(p.days)
  const studied = REPERTOIRE.filter((l) => p.cards[l.id])
  const due = studied.filter((l) => isDue(p.cards[l.id])).length
  const fresh = REPERTOIRE.length - studied.length
  const trapsDone = TRAPS.filter((t) => (p.traps[t.id]?.ok ?? 0) > 0).length
  const lastGame = p.games[0]
  const level = levelById(p.settings.level)

  return (
    <div class="page home">
      <header class="hero">
        <div>
          <p class="eyebrow">{greeting()}</p>
          <h1>
            Joue mieux,
            <br />
            <em>un coup à la fois.</em>
          </h1>
          <p class="lead">Ouvertures, pièges, tactiques et parties contre Stockfish. Tout reste sur ton appareil, même hors connexion.</p>
        </div>
        <div class="streak" aria-label={`Série : ${days} jour${days > 1 ? 's' : ''}`}>
          <Icon name="flame" size={28} />
          <strong>{days}</strong>
          <span>jour{days > 1 ? 's' : ''} de suite</span>
        </div>
      </header>

      <section class="today card">
        <div>
          <h2>Ta séance du jour</h2>
          <p class="muted">
            {due > 0
              ? `${due} ligne${due > 1 ? 's' : ''} d’ouverture à revoir.`
              : studied.length === 0
                ? 'Commence ton répertoire : une ligne à la fois.'
                : `Rien à revoir pour l’instant. ${fresh > 0 ? `${fresh} nouvelle${fresh > 1 ? 's' : ''} ligne${fresh > 1 ? 's' : ''} à apprendre.` : 'Répertoire à jour.'}`}
          </p>
        </div>
        <a class="btn primary" href={due > 0 ? '#/ouvertures/revision' : '#/ouvertures'}>
          {due > 0 ? 'Réviser maintenant' : 'Ouvrir le répertoire'}
          <Icon name="arrow" />
        </a>
      </section>

      <section class="tiles" aria-label="Entraînements">
        <a class="tile t-play" href="#/jouer">
          <Icon name="play" size={26} />
          <h3>Jouer contre le bot</h3>
          <p>Niveau {level.name} · analyse de la partie à la fin</p>
          {lastGame && <span class="chip">Dernière partie : {lastGame.result === 'win' ? 'gagnée' : lastGame.result === 'loss' ? 'perdue' : 'nulle'}</span>}
        </a>
        <a class="tile t-book" href="#/ouvertures">
          <Icon name="book" size={26} />
          <h3>Ouvertures</h3>
          <p>Répertoire Blancs et Noirs, révisé de mémoire</p>
          <span class="chip">{studied.length}/{REPERTOIRE.length} lignes commencées</span>
        </a>
        <a class="tile t-trap" href="#/pieges">
          <Icon name="trap" size={26} />
          <h3>Pièges</h3>
          <p>Tends-les à l’adversaire, ne tombe jamais dedans</p>
          <span class="chip">{trapsDone}/{TRAPS.length} réussis</span>
        </a>
        <a class="tile t-bolt" href="#/tactiques">
          <Icon name="bolt" size={26} />
          <h3>Tactiques</h3>
          <p>Mats, fourchettes, clouages… par thème et niveau</p>
          <span class="chip">Classement exercices : {p.puzzleRating}</span>
        </a>
      </section>

      <a class="card stats-link" href="#/progres">
        <Icon name="chart" size={22} />
        <span>
          Progrès : {p.days.length} jour{p.days.length > 1 ? 's' : ''} d’entraînement
          {rate(Object.values(p.themes).reduce((a, s) => ({ ok: a.ok + s.ok, ko: a.ko + s.ko }), { ok: 0, ko: 0 })) !== null &&
            ` · ${rate(Object.values(p.themes).reduce((a, s) => ({ ok: a.ok + s.ok, ko: a.ko + s.ko }), { ok: 0, ko: 0 }))} % d’exercices réussis`}
        </span>
        <Icon name="next" />
      </a>
    </div>
  )
}
