import { Language } from '../types/canasta';

export const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    startGame: string;
    resumeGame: string;
    rulesBtn: string;
    roundLabel: string;
    targetLabel: string;
    youTeam: string;
    oppTeam: string;
    threshold: string;
    opened: string;
    stock: string;
    discard: string;
    blocked: string;
    yourMelds: string;
    oppMelds: string;
    handLabel: string;
    footLabel: string;
    drawTwo: string;
    takePile: string;
    meldBtn: string;
    discardBtn: string;
    goOutBtn: string;
    clearSel: string;
    sortRank: string;
    sortSuit: string;
    yourTurnDraw: string;
    yourTurnPlay: string;
    waitingFor: string;
    needCanastas: string;
    readyToGoOut: string;
    pureTag: string;
    impureTag: string;
    classiqueTag: string;
    nextRound: string;
    playAgain: string;
    roundSummaryTitle: string;
    matchOverTitle: string;
    winnerLabel: string;
    drawMatchLabel: string;
    statsLabel: string;
    gamesWon: string;
    bestScore: string;
  }
> = {
  en: {
    title: 'Canasta • Hand & Foot',
    subtitle: 'Rimouski Tournament Rules · iPhone Edition',
    startGame: 'Start 4-Round Match',
    resumeGame: 'Resume Match',
    rulesBtn: 'Scoring & Rules',
    roundLabel: 'Round',
    targetLabel: 'Target 10,000',
    youTeam: 'You & Sophie',
    oppTeam: 'Marc & Lucie',
    threshold: 'Open',
    opened: 'Opened',
    stock: 'Stock',
    discard: 'Discard',
    blocked: 'Blocked (3)',
    yourMelds: 'Your Melds',
    oppMelds: 'Opponents',
    handLabel: 'Hand (Main)',
    footLabel: 'Foot (Pied)',
    drawTwo: 'Draw 2 Cards',
    takePile: 'Take Pile',
    meldBtn: 'Meld',
    discardBtn: 'Discard',
    goOutBtn: 'Go Out!',
    clearSel: 'Clear',
    sortRank: 'Rank',
    sortSuit: 'Suit',
    yourTurnDraw: 'Your turn — Draw 2 from Stock or take the Discard Pile.',
    yourTurnPlay: 'Select cards to meld, tap a meld to extend, or discard 1.',
    waitingFor: 'is playing…',
    needCanastas: 'Go out needs: 1 Pure + 1 Impure',
    readyToGoOut: 'Ready for Sortie!',
    pureTag: 'Pure',
    impureTag: 'Impure',
    classiqueTag: 'Classique',
    nextRound: 'Start Next Round',
    playAgain: 'Play Again',
    roundSummaryTitle: 'Round Scorecard',
    matchOverTitle: 'Match Complete',
    winnerLabel: 'Winner',
    drawMatchLabel: 'Tie Match',
    statsLabel: 'Local Career',
    gamesWon: 'Wins',
    bestScore: 'Best',
  },
  fr: {
    title: 'Canasta • Hand and Foot',
    subtitle: 'Règles de Rimouski · Édition iPhone',
    startGame: 'Nouvelle partie (4 manches)',
    resumeGame: 'Reprendre la partie',
    rulesBtn: 'Barème & Règles',
    roundLabel: 'Manche',
    targetLabel: 'Objectif 10 000',
    youTeam: 'Vous & Sophie',
    oppTeam: 'Marc & Lucie',
    threshold: 'Seuil',
    opened: 'Descendu',
    stock: 'Pioche',
    discard: 'Défausse',
    blocked: 'Bloquée (3)',
    yourMelds: 'Vos Canastas',
    oppMelds: 'Adversaires',
    handLabel: 'Main',
    footLabel: 'Pied',
    drawTwo: 'Piger 2 cartes',
    takePile: 'Prendre pile',
    meldBtn: 'Étaler',
    discardBtn: 'Défausser',
    goOutBtn: 'Sortie !',
    clearSel: 'Effacer',
    sortRank: 'Rang',
    sortSuit: 'Couleur',
    yourTurnDraw: 'À votre tour — Pigez 2 cartes ou prenez la défausse.',
    yourTurnPlay: 'Sélectionnez des cartes à étaler, ou défaussez 1 carte.',
    waitingFor: 'joue…',
    needCanastas: 'Sortie requiert : 1 Pure + 1 Impure',
    readyToGoOut: 'Prêt pour la Sortie !',
    pureTag: 'Pure',
    impureTag: 'Impure',
    classiqueTag: 'Classique',
    nextRound: 'Manche suivante',
    playAgain: 'Rejouer',
    roundSummaryTitle: 'Feuille de manche',
    matchOverTitle: 'Partie terminée',
    winnerLabel: 'Gagnants',
    drawMatchLabel: 'Égalité',
    statsLabel: 'Statistiques',
    gamesWon: 'Victoires',
    bestScore: 'Record',
  },
};
