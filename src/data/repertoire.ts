// Répertoire d'ouvertures. Chaque ligne (nom + coups) est recopiée telle quelle de la base
// libre Lichess chess-openings (CC0) : tests/repertoire.test.ts vérifie qu'elle y figure
// exactement et que chess.js accepte chaque coup.
import type { Side } from './traps'

export interface Line {
  id: string
  /** Camp que tu joues. */
  color: Side
  /** Regroupement affiché (contre quel premier coup). */
  group: string
  /** Nom exact dans la base Lichess. */
  name: string
  /** Coups exacts de la base Lichess. */
  pgn: string
  /** Idée directrice, en français. */
  plan: string
}

export const REPERTOIRE: Line[] = [
  // ---------- Blancs : 1.e4 ----------
  {
    id: 'w-italienne-greco',
    color: 'w',
    group: 'Contre 1…e5',
    name: "Italian Game: Giuoco Piano, Greco's Attack",
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Nc3',
    plan: 'Centre immédiat avec c3 et d4. Après 6…Fb4+, 7.Cc3 sacrifie un pion pour un développement rapide et l’attaque.',
  },
  {
    id: 'w-italienne-canal',
    color: 'w',
    group: 'Contre 1…e5',
    name: 'Italian Game: Giuoco Pianissimo, Canal Variation',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6 5. Nc3 d6 6. Bg5',
    plan: 'Version calme : d3 solide, puis Fg5 cloue le cavalier f6 et prépare Cd5.',
  },
  {
    id: 'w-alapin-barmen',
    color: 'w',
    group: 'Contre la Sicilienne',
    name: 'Sicilian Defense: Alapin Variation, Barmen Defense, Central Exchange',
    pgn: '1. e4 c5 2. c3 d5 3. exd5 Qxd5 4. d4 cxd4 5. cxd4 Nc6 6. Nf3 Bg4',
    plan: 'L’Alapin évite la théorie sicilienne : c3 prépare d4. Contre 2…d5, le centre blanc et l’avance de développement compensent la dame noire active.',
  },
  {
    id: 'w-alapin-stoltz',
    color: 'w',
    group: 'Contre la Sicilienne',
    name: 'Sicilian Defense: Alapin Variation, Stoltz Attack',
    pgn: '1. e4 c5 2. c3 Nf6 3. e5 Nd5 4. Nf3 Nc6 5. Bc4 Nb6 6. Bb3',
    plan: 'Contre 2…Cf6, e5 chasse le cavalier. Le fou b3 vise f7 et le pion e5 gêne le roque noir.',
  },
  {
    id: 'w-francaise-avance',
    color: 'w',
    group: 'Contre la Française',
    name: 'French Defense: Advance Variation, Main Line',
    pgn: '1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. a3',
    plan: 'La chaîne de pions d4-e5 prend de l’espace. a3 prépare b4 pour gagner encore de l’espace à l’aile dame.',
  },
  {
    id: 'w-caro-avance',
    color: 'w',
    group: 'Contre la Caro-Kann',
    name: 'Caro-Kann Defense: Advance Variation, Short Variation',
    pgn: '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3',
    plan: 'Système de Short : développement simple (Cf3, Fe2, O-O, c3) en gardant l’espace gagné par e5.',
  },
  {
    id: 'w-scandinave',
    color: 'w',
    group: 'Contre la Scandinave',
    name: 'Scandinavian Defense: Main Line, Mieses Variation',
    pgn: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6',
    plan: 'Cc3 gagne un temps sur la dame. Les Blancs occupent le centre avec d4 et se développent vite.',
  },
  {
    id: 'w-londres',
    color: 'w',
    group: 'Avec 1.d4 (système de Londres)',
    name: "Queen's Pawn Game: London System",
    pgn: '1. d4 d5 2. Nf3 Nf6 3. Bf4 c5 4. e3 Nc6 5. Nbd2 e6 6. c3',
    plan: 'Le même schéma contre presque tout : Ff4, e3, c3, Cbd2. Peu de théorie, une structure très solide.',
  },
  // ---------- Noirs ----------
  {
    id: 'b-caro-classique',
    color: 'b',
    group: 'Contre 1.e4',
    name: 'Caro-Kann Defense: Classical Variation',
    pgn: '1. e4 c6 2. d4 d5 3. Nd2 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7',
    plan: 'Le fou des cases blanches sort avant e6. Contre h4, h6 garde une retraite au fou, puis …Cd7, …Cgf6, …e6.',
  },
  {
    id: 'b-caro-seirawan',
    color: 'b',
    group: 'Contre 1.e4',
    name: 'Caro-Kann Defense: Classical Variation, Seirawan Variation',
    pgn: '1. e4 c6 2. d4 d5 3. Nd2 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 Ngf6 11. Bd2 e6 12. O-O-O Bd6',
    plan: 'La ligne principale jusqu’aux grands roques opposés : échange des fous, …e6 et …Fd6 pour un jeu solide.',
  },
  {
    id: 'b-caro-avance',
    color: 'b',
    group: 'Contre 1.e4',
    name: 'Caro-Kann Defense: Advance Variation, Van der Wiel Attack',
    pgn: '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nc3 e6 5. g4 Bg6 6. Nge2 c5 7. h4',
    plan: 'Contre l’attaque agressive g4-h4, le fou recule en g6 et …c5 frappe immédiatement le centre.',
  },
  {
    id: 'b-najdorf',
    color: 'b',
    group: 'Contre 1.e4 (Sicilienne)',
    name: 'Sicilian Defense: Najdorf Variation, English Attack',
    pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6 8. f3',
    plan: 'La Najdorf : …a6 contrôle b5, …e5 chasse le cavalier, …Fe6 prépare …d5. Pour joueurs ambitieux.',
  },
  {
    id: 'b-gd-orthodoxe',
    color: 'b',
    group: 'Contre 1.d4',
    name: "Queen's Gambit Declined: Orthodox Defense, Main Line",
    pgn: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7 7. Rc1 c6 8. Bd3 dxc4 9. Bxc4 Nd5 10. Bxe7 Qxe7 11. O-O',
    plan: 'Le gambit dame refusé classique : centre solide, puis la manœuvre de Capablanca …dxc4 et …Cd5 libère le jeu.',
  },
  {
    id: 'b-slave',
    color: 'b',
    group: 'Contre 1.d4',
    name: 'Slav Defense: Czech Variation, Classical System, Main Line',
    pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. e3 e6 7. Bxc4 Bb4 8. O-O O-O 9. Qe2',
    plan: 'La Slave : …c6 soutient d5 sans enfermer le fou c8, qui sort en f5 avant …e6.',
  },
  {
    id: 'b-londres',
    color: 'b',
    group: 'Contre le système de Londres',
    name: "Queen's Pawn Game: London System",
    pgn: '1. d4 d5 2. Nf3 Nf6 3. Bf4 c5 4. e3 Nc6 5. Nbd2 e6 6. c3',
    plan: 'Contre le Londres, …c5 et …Cc6 mettent tout de suite la pression sur d4.',
  },
  {
    id: 'b-scandinave',
    color: 'b',
    group: 'Contre 1.e4 (réponse surprise)',
    name: 'Scandinavian Defense: Main Line, Mieses Variation',
    pgn: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6',
    plan: 'Simple à apprendre : la dame reprend en d5 puis se met à l’abri en a5, suivie de …Cf6, …Ff5 et …c6.',
  },
]
