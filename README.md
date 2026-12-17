# ♟️ Roque — Entraînement aux échecs

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-blue)](https://www.typescriptlang.org/)
[![Preact](https://img.shields.io/badge/Preact-11.3-purple)](https://preactjs.com/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black)](https://vercel.com)
[![GitHub](https://img.shields.io/github/stars/Gilles-Cyber/roque?style=social)](https://github.com/Gilles-Cyber/roque)

> Application d'entraînement aux échecs complète, 100% hors ligne, avec Stockfish intégré.

[🎮 Démo en ligne](https://roque-kbx14xe3i-gilles-projects-3e25b5e9.vercel.app) | [📖 Documentation](#fonctionnalités) | [🚀 Propositions](PROPOSITIONS.md)

---

## 🎯 Qu'est-ce que Roque ?

**Roque** est une application web progressive (PWA) qui vous permet de vous entraîner aux échecs de manière moderne et efficace, même hors connexion. Avec Stockfish 19 intégré directement dans votre navigateur, vous bénéficiez d'un entraîneur de niveau mondial accessible partout, tout le temps.

## ✨ Fonctionnalités

### 🎯 Entraînement complet
- **Jouer contre Stockfish** : 8 niveaux de difficulté, du débutant au maître
- **Répertoire d'ouvertures** : Système de répétition espacée (SRS) pour mémoriser vos lignes
- **Pièges tactiques** : Apprenez à tendre des pièges et à les éviter
- **Exercices de tactiques** : Mat, fourchettes, clouages... classés par thème et niveau
- **Analyse automatique** : Chaque partie est analysée par Stockfish avec verdicts détaillés

### 📊 Suivi des progrès
- Statistiques de performance par type d'exercice
- Série de jours consécutifs d'entraînement
- Classement ELO pour les exercices tactiques
- Historique complet des parties

### 🚀 Technologie moderne
- **100% hors ligne** : PWA avec Service Worker, fonctionne sans connexion
- **Stockfish 19** : Moteur d'échecs de niveau mondial dans le navigateur (WebAssembly)
- **Responsive** : S'adapte à tous les écrans (mobile, tablette, desktop)
- **Accessible** : Navigation au clavier, lecteurs d'écran supportés
- **Rapide** : Code splitting automatique, chargement optimisé

## 🎮 Utilisation

### Installation locale

```bash
# Cloner le dépôt
git clone https://github.com/Gilles-Cyber/roque.git
cd roque

# Installer les dépendances
npm install

# Lancer en développement
npm run dev
```

### Scripts disponibles

```bash
npm run dev          # Serveur de développement
npm run build        # Build de production
npm run preview      # Prévisualiser le build
npm run lint         # Linter le code
npm run test         # Tests unitaires
npm run test:e2e     # Tests end-to-end
```

## 🏗️ Architecture

```
roque/
├── src/
│   ├── views/           # Pages de l'application
│   │   ├── Home.tsx     # Accueil
│   │   ├── Play.tsx     # Partie contre Stockfish
│   │   ├── Openings.tsx # Répertoire d'ouvertures
│   │   ├── Traps.tsx    # Pièges tactiques
│   │   ├── Tactics.tsx  # Exercices de tactiques
│   │   └── Stats.tsx    # Statistiques
│   ├── components/      # Composants réutilisables
│   ├── lib/            # Logique métier
│   │   ├── chess.ts    # Wrapper Chess.js
│   │   ├── engine.ts   # Interface Stockfish
│   │   ├── srs.ts      # Répétition espacée
│   │   └── progress.ts # Gestion des progrès
│   └── data/           # Données (ouvertures, pièges)
├── public/
│   ├── engine/         # Stockfish WASM
│   └── sw.js           # Service Worker
└── e2e/                # Tests Playwright
```

## 🎨 Captures d'écran

### Accueil
Interface épurée avec statistiques du jour et accès rapide aux entraînements.

### Partie contre Stockfish
Analyse en temps réel avec verdicts sur chaque coup (meilleur coup, gaffe, erreur...).

### Répertoire d'ouvertures
Système de révision intelligent basé sur la courbe d'oubli d'Ebbinghaus.

## 🤝 Contribution

Les contributions sont les bienvenues ! N'hésitez pas à :

1. Fork le projet
2. Créer une branche (`git checkout -b feature/amelioration`)
3. Commit vos changements (`git commit -m 'Ajout d'une fonctionnalité'`)
4. Push vers la branche (`git push origin feature/amelioration`)
5. Ouvrir une Pull Request

## 📝 Roadmap

- [ ] Mode clair / sombre
- [ ] Export/import des progrès (JSON)
- [ ] Graphiques de progression détaillés
- [ ] Challenges quotidiens
- [ ] Partage de parties (notation PGN)
- [ ] Mode multi-joueurs local (analyse à deux)
- [ ] Thèmes d'échiquier personnalisables
- [ ] Intégration d'une bibliothèque de parties de maîtres

## 📄 Licences

- **Code source** : MIT License
- **Stockfish** : GPL v3 (voir `public/engine/COPYING.txt`)
- **Pièces d'échecs** : Creative Commons (voir `data-src/Copying.txt`)
- **Données d'ouvertures** : Lichess Open Database

## 🙏 Remerciements

- [Stockfish](https://stockfishchess.org/) - Moteur d'échecs open source
- [Chess.js](https://github.com/jhlywa/chess.js) - Bibliothèque de logique échiquéenne
- [Lichess](https://lichess.org/) - Base de données d'ouvertures et puzzles
- [Preact](https://preactjs.com/) - Framework React léger

---

Fait avec ♟️ par [Votre nom]
