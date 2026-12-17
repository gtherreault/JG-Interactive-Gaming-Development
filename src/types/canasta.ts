export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs' | 'joker';

export type Rank =
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K'
  | 'A'
  | '2'
  | 'JOKER';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export interface Meld {
  id: string;
  rank: Rank; // Natural rank ('4'..'A')
  cards: Card[];
}

export type TeamId = 'team1' | 'team2';

export interface Player {
  id: string;
  name: string;
  teamId: TeamId;
  isHuman: boolean;
  hand: Card[];
  foot: Card[];
  inFoot: boolean;
  bonusEarned: boolean; // +100 when player reaches Foot
}

export type TurnPhase = 'DRAW' | 'PLAY';

export type GameStatus = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY' | 'GAME_OVER';

export type Language = 'en' | 'fr';

export interface TeamRoundBreakdown {
  teamId: TeamId;
  pureCount: number;
  purePoints: number;
  impureCount: number;
  impurePoints: number;
  bonusCount: number;
  bonusPoints: number;
  meldedCardsPoints: number;
  unmeldedPenaltyPoints: number;
  cartesPoints: number;
  sortiePoints: number;
  isClassique: boolean;
  roundTotal: number;
  cumulativeTotal: number;
}

export interface RoundRecord {
  roundNumber: number;
  winnerTeamId: TeamId;
  wentOutPlayerName: string;
  team1: TeamRoundBreakdown;
  team2: TeamRoundBreakdown;
}

export interface MatchStats {
  gamesPlayed: number;
  gamesWon: number;
  bestScore: number;
}

export interface GameState {
  status: GameStatus;
  roundNumber: number; // 1..4
  maxRounds: number; // 4
  targetScore: number; // 10000
  players: Player[]; // [You, Bot East, Partner, Bot West]
  currentPlayerIndex: number; // 0..3
  turnPhase: TurnPhase;
  stock: Card[];
  discardPile: Card[];
  pileBlocked: boolean; // true if top discard is a 3
  teamOpened: Record<TeamId, boolean>;
  teamMelds: Record<TeamId, Meld[]>;
  teamScores: Record<TeamId, number>;
  roundHistory: RoundRecord[];
  lastActionText: string;
  lastActionTextFr: string;
}
