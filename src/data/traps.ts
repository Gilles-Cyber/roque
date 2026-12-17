// Pièges d'ouverture classiques. Chaque ligne est rejouée par chess.js dans tests/traps.test.ts :
// coups légaux, mat réel ou gain matériel réel à la fin, coups « sûrs » légaux.
// Les noms d'ouverture affichés viennent de la base Lichess (CC0), calculés à partir de la position.

export type Side = 'w' | 'b'

export interface Trap {
  id: string
  /** Nom usuel du piège. */
  name: string
  /** Camp qui tend le piège (celui que tu joues dans « trouve le coup qui piège »). */
  side: Side
  /** Partie complète en notation SAN, du premier coup jusqu'à la sanction. */
  moves: string[]
  /** Indice (demi-coup) de la faute de la victime. */
  blunder: number
  /** Coups raisonnables à la place de la faute (exercice « évite le piège »). */
  safe: string[]
  /** Résultat vérifié à la fin de la ligne. */
  result: { type: 'mate' } | { type: 'material'; min: number }
  /** Explication courte, en français. */
  idea: string
  level: 1 | 2 | 3
}

const san = (pgn: string) => pgn.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/)

export const TRAPS: Trap[] = [
  {
    id: 'berger',
    name: 'Le coup du berger',
    side: 'w',
    moves: san('1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6 4.Qxf7#'),
    blunder: 5,
    safe: ['g6', 'Qe7', 'Qf6'],
    result: { type: 'mate' },
    idea: 'La dame et le fou visent f7, défendu par le seul roi. 3…Nf6?? attaque la dame mais oublie f7 : Dxf7 mat. Bloque avec 3…g6 ou défends avec 3…De7.',
    level: 1,
  },
  {
    id: 'sot',
    name: 'Le mat du sot',
    side: 'b',
    moves: san('1.f3 e5 2.g4 Qh4#'),
    blunder: 2,
    safe: ['e4', 'Nc3', 'd4', 'e3'],
    result: { type: 'mate' },
    idea: 'Le mat le plus rapide : f3 et g4 ouvrent la diagonale h4–e1. Ne joue jamais f3 et g4 dans les premiers coups.',
    level: 1,
  },
  {
    id: 'legal',
    name: 'Le mat de Légal',
    side: 'w',
    moves: san('1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 g6 5.Nxe5 Bxd1 6.Bxf7+ Ke7 7.Nd5#'),
    blunder: 9,
    safe: ['dxe5'],
    result: { type: 'mate' },
    idea: 'Les Blancs « offrent » leur dame : 5.Cxe5! Si 5…Fxd1??, le fou et les deux cavaliers matent : Fxf7+ Re7 Cd5#. Il fallait reprendre 5…dxe5 (on perd un pion, pas la partie).',
    level: 2,
  },
  {
    id: 'blackburne',
    name: 'Le piège Blackburne-Shilling',
    side: 'b',
    moves: san('1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxe5 Qg5 5.Nxf7 Qxg2 6.Rf1 Qxe4+ 7.Be2 Nf3#'),
    blunder: 8,
    safe: ['Bxf7+'],
    result: { type: 'mate' },
    idea: '3…Cd4 laisse e5 en prise, et après 4.Cxe5 Dg5! la dame attaque le cavalier et g2. La gourmandise 5.Cxf7?? (qui attaque dame et tour) perd tout : Dxg2, Dxe4+ puis Cf3 mat. Il fallait 5.Fxf7+.',
    level: 2,
  },
  {
    id: 'elephant',
    name: 'Le piège de l’éléphant',
    side: 'b',
    moves: san('1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Nbd7 5.cxd5 exd5 6.Nxd5 Nxd5 7.Bxd8 Bb4+ 8.Qd2 Bxd2+ 9.Kxd2 Kxd8'),
    blunder: 10,
    safe: ['e3', 'Nf3'],
    result: { type: 'material', min: 2 },
    idea: 'Le pion d5 semble gagné car le cavalier f6 est cloué… mais non : 6…Cxd5! 7.Fxd8 Fb4+ récupère la dame et les Noirs gagnent une pièce.',
    level: 2,
  },
  {
    id: 'lasker',
    name: 'Le piège de Lasker',
    side: 'b',
    moves: san('1.d4 d5 2.c4 e5 3.dxe5 d4 4.e3 Bb4+ 5.Bd2 dxe3 6.Bxb4 exf2+ 7.Ke2 fxg1=N+ 8.Rxg1 Bg4+ 9.Ke1 Qxd1+'),
    blunder: 10,
    safe: ['fxe3'],
    result: { type: 'material', min: 5 },
    idea: 'Contre-gambit Albin : après 4.e3? Fb4+ 5.Fd2 dxe3!, prendre le fou (6.Fxb4??) permet exf2+ puis une sous-promotion en cavalier avec échec : fxg1=C+!',
    level: 3,
  },
  {
    id: 'englund',
    name: 'Le piège du gambit Englund',
    side: 'b',
    moves: san('1.d4 e5 2.dxe5 Nc6 3.Nf3 Qe7 4.Bf4 Qb4+ 5.Bd2 Qxb2 6.Bc3 Bb4 7.Qd2 Bxc3 8.Qxc3 Qc1#'),
    blunder: 10,
    safe: ['Nc3'],
    result: { type: 'mate' },
    idea: 'La dame noire raffle b2 et attaque la tour a1. 6.Fc3? semble tout couvrir, mais Fb4! cloue le fou et la dame finit en c1 : mat.',
    level: 2,
  },
  {
    id: 'siberien',
    name: 'Le piège sibérien',
    side: 'b',
    moves: san('1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 e6 6.Bc4 Qc7 7.O-O Nf6 8.Qe2 Ng4 9.h3 Nd4 10.Nxd4 Qh2#'),
    blunder: 16,
    safe: ['g3', 'Rd1', 'Nb5'],
    result: { type: 'mate' },
    idea: 'Gambit Smith-Morra : le cavalier g4 et la dame c7 visent h2. Chasser le cavalier par 9.h3?? permet Cd4!, qui attaque la dame e2 et détourne le cavalier f3 : Dh2 mat.',
    level: 3,
  },
  {
    id: 'kieninger',
    name: 'Le piège de Kieninger',
    side: 'b',
    moves: san('1.d4 Nf6 2.c4 e5 3.dxe5 Ng4 4.Bf4 Nc6 5.Nf3 Bb4+ 6.Nbd2 Qe7 7.a3 Ngxe5 8.axb4 Nd3#'),
    blunder: 14,
    safe: ['Nxe5', 'e3'],
    result: { type: 'mate' },
    idea: 'Gambit de Budapest : la dame e7 cloue le pion e2 sur le roi. Si 8.axb4??, Cd3 est mat : le pion e2 ne peut pas prendre.',
    level: 3,
  },
  {
    id: 'stafford',
    name: 'Le piège du gambit Stafford',
    side: 'b',
    moves: san('1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6 dxc6 5.d3 Bc5 6.Bg5 Nxe4 7.Bxd8 Bxf2+ 8.Ke2 Bg4#'),
    blunder: 10,
    safe: ['Be2', 'Nc3', 'Be3'],
    result: { type: 'mate' },
    idea: '6.Fg5?? cloue le cavalier… en apparence. 6…Cxe4! abandonne la dame : après 7.Fxd8 Fxf2+ 8.Re2 Fg4, c’est mat.',
    level: 2,
  },
  {
    id: 'caro-etouffe',
    name: 'Le mat étouffé de la Caro-Kann',
    side: 'w',
    moves: san('1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nd7 5.Qe2 Ngf6 6.Nd6#'),
    blunder: 9,
    safe: ['Ndf6'],
    result: { type: 'mate' },
    idea: 'La dame e2 cloue le pion e7. Après 5…Cgf6??, Cd6 est mat : le roi est enfermé par ses propres pièces et e7 ne peut pas prendre.',
    level: 1,
  },
  {
    id: 'petrov',
    name: 'Le piège de la défense Petrov',
    side: 'w',
    moves: san('1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nxe4 4.Qe2 Nf6 5.Nc6+ Be7 6.Nxd8 Kxd8'),
    blunder: 7,
    safe: ['Qe7'],
    result: { type: 'material', min: 5 },
    idea: 'Copier les coups adverses est dangereux : après 4.De2, 4…Cf6?? permet 5.Cc6+, échec à la découverte qui gagne la dame.',
    level: 1,
  },
  {
    id: 'damiano',
    name: 'Le piège de la défense Damiano',
    side: 'w',
    moves: san('1.e4 e5 2.Nf3 f6 3.Nxe5 fxe5 4.Qh5+ g6 5.Qxe5+ Qe7 6.Qxh8'),
    blunder: 7,
    safe: ['Ke7'],
    result: { type: 'material', min: 4 },
    idea: '2…f6? affaiblit le roi et 3.Cxe5! en profite : après 3…fxe5 4.Dh5+, le réflexe 4…g6?? perd la tour (Dxe5+ puis Dxh8). Seul 4…Re7 limite les dégâts ; le mieux était 3…De7.',
    level: 1,
  },
]
