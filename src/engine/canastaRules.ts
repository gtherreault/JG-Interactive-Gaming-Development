import {
  Card,
  GameState,
  Meld,
  Player,
  Rank,
  RoundRecord,
  Suit,
  TeamId,
  TeamRoundBreakdown,
} from '../types/canasta';

export const RANK_ORDER: Record<Rank, number> = {
  '3': 1,
  '4': 2,
  '5': 3,
  '6': 4,
  '7': 5,
  '8': 6,
  '9': 7,
  '10': 8,
  'J': 9,
  'Q': 10,
  'K': 11,
  'A': 12,
  '2': 13,
  'JOKER': 14,
};

export const SUIT_ORDER: Record<Suit, number> = {
  spades: 1,
  hearts: 2,
  clubs: 3,
  diamonds: 4,
  joker: 5,
};

export function isWildCard(card: Card): boolean {
  return card.rank === '2' || card.rank === 'JOKER';
}

export function isThreeCard(card: Card): boolean {
  return card.rank === '3';
}

/**
 * Exact point values matching the Rimouski Scoring App:
 * - 3's: -100 pts (penalty when left in hand/foot at round end)
 * - Jokers: +50 pts
 * - 2's & Aces: +20 pts
 * - 8, 9, 10, J, Q, K ("Valeur 10"): +10 pts
 * - 4, 5, 6, 7 ("Valeur 5"): +5 pts
 */
export function getCardPoints(card: Card): number {
  switch (card.rank) {
    case '3':
      return -100;
    case 'JOKER':
      return 50;
    case '2':
    case 'A':
      return 20;
    case '8':
    case '9':
    case '10':
    case 'J':
    case 'Q':
    case 'K':
      return 10;
    default:
      return 5;
  }
}

export function getUnmeldedCardPenalty(card: Card): number {
  if (card.rank === '3') return 100;
  return getCardPoints(card);
}

/**
 * Exact Opening Thresholds ("Seuils de descente") from the Scoring App:
 * 0 - 1,999     -> 50 pts
 * 2,000 - 3,999 -> 90 pts
 * 4,000 - 5,999 -> 120 pts
 * 6,000 - 7,999 -> 150 pts
 * 8,000+        -> 190 pts
 */
export function getOpeningThreshold(cumulativeScore: number): number {
  if (cumulativeScore >= 8000) return 190;
  if (cumulativeScore >= 6000) return 150;
  if (cumulativeScore >= 4000) return 120;
  if (cumulativeScore >= 2000) return 90;
  return 50;
}

export function buildShuffledDeck(): Card[] {
  const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const ranks: Rank[] = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
  const deck: Card[] = [];
  let seq = 0;

  // 5 standard decks + 10 Jokers = 270 cards (classic 4-player Hand & Foot)
  for (let d = 0; d < 5; d += 1) {
    for (const suit of suits) {
      for (const rank of ranks) {
        deck.push({ id: `c_${seq++}_${d}_${suit}_${rank}`, suit, rank });
      }
    }
    deck.push({ id: `c_${seq++}_${d}_joker_a`, suit: 'joker', rank: 'JOKER' });
    deck.push({ id: `c_${seq++}_${d}_joker_b`, suit: 'joker', rank: 'JOKER' });
  }

  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function sortCards(cards: Card[], mode: 'rank' | 'suit' = 'rank'): Card[] {
  return [...cards].sort((a, b) => {
    if (mode === 'suit') {
      const sDiff = SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
      if (sDiff !== 0) return sDiff;
      return RANK_ORDER[a.rank] - RANK_ORDER[b.rank];
    }
    const rDiff = RANK_ORDER[a.rank] - RANK_ORDER[b.rank];
    if (rDiff !== 0) return rDiff;
    return SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
  });
}

export function getActivePile(player: Player): Card[] {
  return player.inFoot ? player.foot : player.hand;
}

export function isCanasta(meld: Meld): boolean {
  return meld.cards.length >= 7;
}

export function isPureCanasta(meld: Meld): boolean {
  return meld.cards.length >= 7 && meld.cards.every((c) => !isWildCard(c));
}

export function isImpureCanasta(meld: Meld): boolean {
  return meld.cards.length >= 7 && meld.cards.some((c) => isWildCard(c));
}

export function getTeamCanastaCounts(melds: Meld[]): { pure: number; impure: number } {
  let pure = 0;
  let impure = 0;
  for (const m of melds) {
    if (isPureCanasta(m)) pure += 1;
    else if (isImpureCanasta(m)) impure += 1;
  }
  return { pure, impure };
}

export function canTeamGoOut(melds: Meld[]): boolean {
  const { pure, impure } = getTeamCanastaCounts(melds);
  return pure >= 1 && impure >= 1;
}

export function validateSingleMeld(cards: Card[]): { valid: boolean; rank: Rank | null; points: number } {
  if (cards.length < 3) return { valid: false, rank: null, points: 0 };
  if (cards.some(isThreeCard)) return { valid: false, rank: null, points: 0 };

  const naturals = cards.filter((c) => !isWildCard(c));
  const wilds = cards.filter(isWildCard);

  if (naturals.length < 2) return { valid: false, rank: null, points: 0 };
  const targetRank = naturals[0].rank;
  if (!naturals.every((c) => c.rank === targetRank)) {
    return { valid: false, rank: null, points: 0 };
  }
  if (wilds.length > 3 || wilds.length >= naturals.length) {
    return { valid: false, rank: null, points: 0 };
  }

  const points = cards.reduce((sum, c) => sum + getCardPoints(c), 0);
  return { valid: true, rank: targetRank, points };
}

export function canAddCardsToMeld(cards: Card[], meld: Meld): boolean {
  if (cards.length === 0) return false;
  if (cards.some(isThreeCard)) return false;

  const combined = [...meld.cards, ...cards];
  const naturals = combined.filter((c) => !isWildCard(c));
  const wilds = combined.filter(isWildCard);

  if (!naturals.every((c) => c.rank === meld.rank)) return false;
  if (wilds.length > 3 || wilds.length >= naturals.length) return false;
  return true;
}

/**
 * Allows selecting 1 or multiple meld groups at once (essential for meeting opening threshold on iPhone).
 * Groups naturals by rank and attaches wilds to the largest compatible natural group (or existing meld if already opened).
 */
export function groupSelectionIntoMelds(
  selectedCards: Card[],
  existingTeamMelds: Meld[],
  isOpened: boolean
): {
  valid: boolean;
  newMelds: { rank: Rank; cards: Card[] }[];
  extensions: { meldId: string; cards: Card[] }[];
  totalPoints: number;
  errorKey?: 'threes' | 'need_cards' | 'invalid_combo' | 'too_many_wilds' | 'not_opened';
} {
  if (selectedCards.length === 0) {
    return { valid: false, newMelds: [], extensions: [], totalPoints: 0, errorKey: 'need_cards' };
  }
  if (selectedCards.some(isThreeCard)) {
    return { valid: false, newMelds: [], extensions: [], totalPoints: 0, errorKey: 'threes' };
  }

  const naturalsByRank = new Map<Rank, Card[]>();
  const wilds: Card[] = [];

  for (const c of selectedCards) {
    if (isWildCard(c)) wilds.push(c);
    else {
      const list = naturalsByRank.get(c.rank) || [];
      list.push(c);
      naturalsByRank.set(c.rank, list);
    }
  }

  // If opened and user only selected wilds or mixed cards matching existing melds, let them extend directly via meld tap
  if (naturalsByRank.size === 0) {
    return { valid: false, newMelds: [], extensions: [], totalPoints: 0, errorKey: 'invalid_combo' };
  }

  const newMelds: { rank: Rank; cards: Card[] }[] = [];
  const extensions: { meldId: string; cards: Card[] }[] = [];
  const remainingWilds = [...wilds];

  // First, check each natural rank: if team is opened and already has a meld of this rank, extend it; otherwise form new meld
  const rankEntries = Array.from(naturalsByRank.entries()).sort((a, b) => b[1].length - a[1].length);

  for (const [rank, rankNaturals] of rankEntries) {
    const existing = isOpened ? existingTeamMelds.find((m) => m.rank === rank) : undefined;
    if (existing) {
      // Check how many wilds can fit into existing meld
      const currentNaturals = existing.cards.filter((c) => !isWildCard(c)).length + rankNaturals.length;
      const currentWilds = existing.cards.filter(isWildCard).length;
      const maxAddWilds = Math.max(0, Math.min(3 - currentWilds, currentNaturals - 1 - currentWilds));
      const attachedWilds = remainingWilds.splice(0, maxAddWilds);
      extensions.push({ meldId: existing.id, cards: [...rankNaturals, ...attachedWilds] });
    } else {
      const maxWildsForNew = Math.max(0, Math.min(3, rankNaturals.length - 1));
      const neededForThree = Math.max(0, 3 - rankNaturals.length);
      if (rankNaturals.length < 2) {
        return { valid: false, newMelds: [], extensions: [], totalPoints: 0, errorKey: 'invalid_combo' };
      }
      if (neededForThree > maxWildsForNew || remainingWilds.length < neededForThree) {
        return { valid: false, newMelds: [], extensions: [], totalPoints: 0, errorKey: 'invalid_combo' };
      }
      const attachedWilds = remainingWilds.splice(0, neededForThree);
      newMelds.push({ rank, cards: [...rankNaturals, ...attachedWilds] });
    }
  }

  // Distribute any leftover wilds into newMelds or extensions while respecting wild < natural and max 3 wilds
  while (remainingWilds.length > 0) {
    let placed = false;
    for (const nm of newMelds) {
      const nCount = nm.cards.filter((c) => !isWildCard(c)).length;
      const wCount = nm.cards.filter(isWildCard).length;
      if (wCount < 3 && wCount + 1 < nCount) {
        nm.cards.push(remainingWilds.shift()!);
        placed = true;
        break;
      }
    }
    if (!placed) {
      for (const ext of extensions) {
        const base = existingTeamMelds.find((m) => m.id === ext.meldId);
        if (!base) continue;
        const combined = [...base.cards, ...ext.cards];
        const nCount = combined.filter((c) => !isWildCard(c)).length;
        const wCount = combined.filter(isWildCard).length;
        if (wCount < 3 && wCount + 1 < nCount) {
          ext.cards.push(remainingWilds.shift()!);
          placed = true;
          break;
        }
      }
    }
    if (!placed) {
      return { valid: false, newMelds: [], extensions: [], totalPoints: 0, errorKey: 'too_many_wilds' };
    }
  }

  // Final validation
  for (const nm of newMelds) {
    if (!validateSingleMeld(nm.cards).valid) {
      return { valid: false, newMelds: [], extensions: [], totalPoints: 0, errorKey: 'invalid_combo' };
    }
  }

  const totalPoints = selectedCards.reduce((sum, c) => sum + getCardPoints(c), 0);
  return { valid: true, newMelds, extensions, totalPoints };
}

export function canPickUpDiscardPile(state: GameState, player: Player): {
  allowed: boolean;
  reason?: string;
  matchingNaturals: Card[];
} {
  if (state.turnPhase !== 'DRAW') {
    return { allowed: false, matchingNaturals: [] };
  }
  if (state.discardPile.length === 0 || state.pileBlocked) {
    return { allowed: false, reason: 'blocked', matchingNaturals: [] };
  }

  const topCard = state.discardPile[state.discardPile.length - 1];
  if (isThreeCard(topCard) || isWildCard(topCard)) {
    return { allowed: false, reason: 'wild_or_three', matchingNaturals: [] };
  }

  const activeCards = getActivePile(player);
  const matchingNaturals = activeCards.filter((c) => !isWildCard(c) && c.rank === topCard.rank);

  if (matchingNaturals.length < 2) {
    return { allowed: false, reason: 'need_pair', matchingNaturals: [] };
  }

  // Check if picking up would illegally empty Foot when team cannot go out
  if (player.inFoot && activeCards.length === 2 && !canTeamGoOut(state.teamMelds[player.teamId])) {
    // If taking pile gives them the rest of the discard pile (>= 1 extra card), they won't empty foot
    if (state.discardPile.length === 1) {
      return { allowed: false, reason: 'cannot_go_out', matchingNaturals: [] };
    }
  }

  // If team is not yet opened, check if the mandatory meld + other melds in active hand can meet threshold
  if (!state.teamOpened[player.teamId]) {
    const threshold = getOpeningThreshold(state.teamScores[player.teamId]);
    const mandatoryMeldPts = getCardPoints(topCard) + getCardPoints(matchingNaturals[0]) + getCardPoints(matchingNaturals[1]);

    // Check remaining cards in activeCards for additional natural melds
    const usedIds = new Set([matchingNaturals[0].id, matchingNaturals[1].id]);
    const rest = activeCards.filter((c) => !usedIds.has(c.id));
    const bestAdditionalPts = estimateMaxOpeningPoints(rest);

    if (mandatoryMeldPts + bestAdditionalPts < threshold) {
      return { allowed: false, reason: 'threshold', matchingNaturals };
    }
  }

  return { allowed: true, matchingNaturals: matchingNaturals.slice(0, 2) };
}

function estimateMaxOpeningPoints(cards: Card[]): number {
  const byRank = new Map<Rank, Card[]>();
  const wilds: Card[] = [];
  for (const c of cards) {
    if (isThreeCard(c)) continue;
    if (isWildCard(c)) wilds.push(c);
    else {
      const arr = byRank.get(c.rank) || [];
      arr.push(c);
      byRank.set(c.rank, arr);
    }
  }

  let total = 0;
  const availableWilds = [...wilds].sort((a, b) => getCardPoints(b) - getCardPoints(a));

  // First count all natural 3+ sets
  const pairs: Card[][] = [];
  for (const group of byRank.values()) {
    if (group.length >= 3) {
      total += group.reduce((s, c) => s + getCardPoints(c), 0);
      // Can attach wilds up to min(3, group.length - 1)
      const cap = Math.min(3, group.length - 1);
      for (let i = 0; i < cap && availableWilds.length > 0; i += 1) {
        total += getCardPoints(availableWilds.shift()!);
      }
    } else if (group.length === 2) {
      pairs.push(group);
    }
  }

  // Upgrade pairs with 1 wild
  pairs.sort((a, b) => getCardPoints(b[0]) - getCardPoints(a[0]));
  for (const pair of pairs) {
    if (availableWilds.length > 0) {
      total += getCardPoints(pair[0]) + getCardPoints(pair[1]) + getCardPoints(availableWilds.shift()!);
    }
  }

  return total;
}

export function createInitialRoundState(
  roundNumber: number,
  teamScores: Record<TeamId, number>,
  roundHistory: RoundRecord[],
  dealerOffset = 0
): GameState {
  const deck = buildShuffledDeck();
  const names = [
    { id: 'p_you', name: 'You', teamId: 'team1' as TeamId, isHuman: true },
    { id: 'p_east', name: 'Marc-Antoine', teamId: 'team2' as TeamId, isHuman: false },
    { id: 'p_partner', name: 'Sophie', teamId: 'team1' as TeamId, isHuman: false },
    { id: 'p_west', name: 'Lucie', teamId: 'team2' as TeamId, isHuman: false },
  ];

  const players: Player[] = names.map((meta) => {
    const hand = sortCards(deck.splice(0, 11), 'rank');
    const foot = sortCards(deck.splice(0, 11), 'rank');
    return {
      ...meta,
      hand,
      foot,
      inFoot: false,
      bonusEarned: false,
    };
  });

  // Flip first non-3/non-wild card if possible, otherwise first card
  let firstDiscardIdx = deck.findIndex((c) => !isThreeCard(c) && !isWildCard(c));
  if (firstDiscardIdx === -1) firstDiscardIdx = 0;
  const [firstDiscard] = deck.splice(firstDiscardIdx, 1);

  const starterIdx = dealerOffset % 4;
  const starterName = players[starterIdx].name;

  return {
    status: 'PLAYING',
    roundNumber,
    maxRounds: 4,
    targetScore: 10000,
    players,
    currentPlayerIndex: starterIdx,
    turnPhase: 'DRAW',
    stock: deck,
    discardPile: [firstDiscard],
    pileBlocked: isThreeCard(firstDiscard),
    teamOpened: { team1: false, team2: false },
    teamMelds: { team1: [], team2: [] },
    teamScores: { ...teamScores },
    roundHistory: [...roundHistory],
    lastActionText: `Round ${roundNumber} started! ${starterName}'s turn to draw.`,
    lastActionTextFr: `Manche ${roundNumber} commencée ! Au tour de ${starterName} de piger.`,
  };
}

export function computeTeamRoundBreakdown(
  teamId: TeamId,
  players: Player[],
  melds: Meld[],
  wentOut: boolean,
  priorCumulative: number
): TeamRoundBreakdown {
  const teamPlayers = players.filter((p) => p.teamId === teamId);
  const { pure: pureCount, impure: impureCount } = getTeamCanastaCounts(melds);
  const purePoints = pureCount * 500;
  const impurePoints = impureCount * 300;
  const bonusCount = teamPlayers.filter((p) => p.bonusEarned).length;
  const bonusPoints = bonusCount * 100;
  const sortiePoints = wentOut ? 100 : 0;
  const isClassique = wentOut && pureCount >= 3 && impureCount >= 3;

  let meldedCardsPoints = 0;
  for (const m of melds) {
    for (const c of m.cards) {
      meldedCardsPoints += getCardPoints(c);
    }
  }

  let unmeldedPenaltyPoints = 0;
  for (const p of teamPlayers) {
    for (const c of p.hand) unmeldedPenaltyPoints += getUnmeldedCardPenalty(c);
    for (const c of p.foot) unmeldedPenaltyPoints += getUnmeldedCardPenalty(c);
  }

  const cartesPoints = meldedCardsPoints - unmeldedPenaltyPoints;
  const roundTotal = purePoints + impurePoints + bonusPoints + sortiePoints + cartesPoints;

  return {
    teamId,
    pureCount,
    purePoints,
    impureCount,
    impurePoints,
    bonusCount,
    bonusPoints,
    meldedCardsPoints,
    unmeldedPenaltyPoints,
    cartesPoints,
    sortiePoints,
    isClassique,
    roundTotal,
    cumulativeTotal: priorCumulative + roundTotal,
  };
}

/* ---------------- Smart Bot AI ---------------- */

export function executeBotTurn(state: GameState): GameState {
  const playerIdx = state.currentPlayerIndex;
  const player = state.players[playerIdx];
  if (!player || player.isHuman) return state;

  let next = structuredClone(state) as GameState;
  const p = next.players[playerIdx];
  const teamId = p.teamId;
  let actionSummaryEn = '';
  let actionSummaryFr = '';

  // 1. DRAW PHASE: Check if taking the discard pile is legal and advantageous
  const pickupCheck = canPickUpDiscardPile(next, p);
  const shouldTakePile =
    pickupCheck.allowed &&
    (next.discardPile.length >= 3 || next.teamOpened[teamId] || pickupCheck.matchingNaturals.length >= 2);

  if (shouldTakePile && next.discardPile.length > 0) {
    const pileCards = [...next.discardPile];
    const topCard = pileCards[pileCards.length - 1];
    next.discardPile = [];
    next.pileBlocked = false;

    const matchingIds = new Set(pickupCheck.matchingNaturals.map((c) => c.id));
    const activePile = p.inFoot ? p.foot : p.hand;
    const removedMatching = activePile.filter((c) => matchingIds.has(c.id));
    const remainingActive = activePile.filter((c) => !matchingIds.has(c.id));

    // Form mandatory meld
    const meldCards = [...removedMatching, topCard];
    const existingMeld = next.teamMelds[teamId].find((m) => m.rank === topCard.rank);
    if (existingMeld && next.teamOpened[teamId]) {
      existingMeld.cards.push(...meldCards);
    } else {
      next.teamMelds[teamId].push({
        id: `meld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        rank: topCard.rank,
        cards: meldCards,
      });
    }

    // Add remaining pile cards to active pile
    const restPile = pileCards.slice(0, -1);
    const updatedActive = sortCards([...remainingActive, ...restPile], 'rank');
    if (p.inFoot) p.foot = updatedActive;
    else p.hand = updatedActive;

    if (!next.teamOpened[teamId]) {
      // Bot will meld additional cards right below to meet opening threshold
      next.teamOpened[teamId] = true;
    }

    actionSummaryEn = `${p.name} picked up the pile (${pileCards.length})`;
    actionSummaryFr = `${p.name} a ramassé la pile (${pileCards.length})`;
  } else {
    // Draw 2 from stock (or reshuffle discard if stock empty)
    if (next.stock.length < 2 && next.discardPile.length > 1) {
      const top = next.discardPile.pop()!;
      const reshuffled = [...next.discardPile];
      for (let i = reshuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [reshuffled[i], reshuffled[j]] = [reshuffled[j], reshuffled[i]];
      }
      next.stock = [...next.stock, ...reshuffled];
      next.discardPile = [top];
    }
    const drawn = next.stock.splice(0, Math.min(2, next.stock.length));
    if (p.inFoot) p.foot = sortCards([...p.foot, ...drawn], 'rank');
    else p.hand = sortCards([...p.hand, ...drawn], 'rank');
    actionSummaryEn = `${p.name} drew ${drawn.length}`;
    actionSummaryFr = `${p.name} a pigé ${drawn.length}`;
  }

  // 2. MELD PHASE
  const activeCards = () => (p.inFoot ? p.foot : p.hand);
  const setActiveCards = (cards: Card[]) => {
    if (p.inFoot) p.foot = sortCards(cards, 'rank');
    else p.hand = sortCards(cards, 'rank');
  };

  // Try opening if not yet opened
  if (!next.teamOpened[teamId]) {
    const threshold = getOpeningThreshold(next.teamScores[teamId]);
    const planned = findBestBotOpeningMelds(activeCards(), threshold);
    if (planned.length > 0) {
      const usedIds = new Set(planned.flatMap((m) => m.cards.map((c) => c.id)));
      // Prevent illegally emptying foot if can't go out
      const remainingCount = activeCards().length - usedIds.size;
      if (!(p.inFoot && remainingCount === 0 && !canTeamGoOut(next.teamMelds[teamId]))) {
        setActiveCards(activeCards().filter((c) => !usedIds.has(c.id)));
        for (const nm of planned) {
          next.teamMelds[teamId].push({
            id: `meld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            rank: nm.rank,
            cards: nm.cards,
          });
        }
        next.teamOpened[teamId] = true;
        actionSummaryEn += ` & opened`;
        actionSummaryFr += ` et a ouvert`;
      }
    }
  }

  // If opened, extend existing melds and lay down new natural melds
  if (next.teamOpened[teamId]) {
    let meldedCount = 0;
    const teamCanGoOutNow = () => canTeamGoOut(next.teamMelds[teamId]);

    // Check Hand -> Foot transition mid-turn
    const checkFootTransition = () => {
      if (!p.inFoot && p.hand.length === 0) {
        p.inFoot = true;
        p.bonusEarned = true;
      }
    };
    checkFootTransition();

    // Extend existing melds with matching naturals (keep 1 card to discard unless going out is legal)
    for (const meld of next.teamMelds[teamId]) {
      const matching = activeCards().filter((c) => !isWildCard(c) && c.rank === meld.rank);
      for (const card of matching) {
        const currentLen = activeCards().length;
        if (p.inFoot && currentLen <= 1 && !teamCanGoOutNow()) break;
        if (!p.inFoot && currentLen === 0) break;
        meld.cards.push(card);
        setActiveCards(activeCards().filter((c) => c.id !== card.id));
        meldedCount += 1;
        checkFootTransition();
      }
    }

    // Create new natural melds (3+ of same rank)
    const byRank = new Map<Rank, Card[]>();
    for (const c of activeCards()) {
      if (isThreeCard(c) || isWildCard(c)) continue;
      const arr = byRank.get(c.rank) || [];
      arr.push(c);
      byRank.set(c.rank, arr);
    }

    for (const [rank, cards] of byRank.entries()) {
      if (cards.length >= 3) {
        const leaveReserve = p.inFoot && !teamCanGoOutNow() && activeCards().length === cards.length ? 1 : 0;
        const toPlay = cards.slice(0, cards.length - leaveReserve);
        if (toPlay.length >= 3) {
          const usedIds = new Set(toPlay.map((c) => c.id));
          next.teamMelds[teamId].push({
            id: `meld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            rank,
            cards: toPlay,
          });
          setActiveCards(activeCards().filter((c) => !usedIds.has(c.id)));
          meldedCount += toPlay.length;
          checkFootTransition();
        }
      }
    }

    // Use wilds to complete a 7-card Impure Canasta if close
    for (const meld of next.teamMelds[teamId]) {
      const wCount = meld.cards.filter(isWildCard).length;
      const nCount = meld.cards.filter((c) => !isWildCard(c)).length;
      if (meld.cards.length >= 5 && meld.cards.length < 7 && wCount < 3 && wCount + 1 < nCount) {
        const wild = activeCards().find(isWildCard);
        if (wild) {
          const currentLen = activeCards().length;
          if (!(p.inFoot && currentLen <= 1 && !teamCanGoOutNow())) {
            meld.cards.push(wild);
            setActiveCards(activeCards().filter((c) => c.id !== wild.id));
            meldedCount += 1;
            checkFootTransition();
          }
        }
      }
    }

    if (meldedCount > 0) {
      actionSummaryEn += ` · melded ${meldedCount}`;
      actionSummaryFr += ` · étalé ${meldedCount}`;
    }
  }

  // Check if bot already emptied Foot by melding
  if (p.inFoot && p.foot.length === 0 && canTeamGoOut(next.teamMelds[teamId])) {
    return finalizeRound(next, p, `${actionSummaryEn} · went out!`, `${actionSummaryFr} · SORTIE !`);
  }

  // 3. DISCARD PHASE
  const cardsToChoose = activeCards();
  if (cardsToChoose.length > 0) {
    // Prefer discarding 3s first (especially black 3s to block pile!), then low non-wild singletons, avoid wilds if possible
    const sortedDiscardCandidates = [...cardsToChoose].sort((a, b) => {
      const scoreDiscard = (c: Card) => {
        if (c.rank === '3') return -100; // get rid of -100 penalty cards!
        if (isWildCard(c)) return 100;
        const countSame = cardsToChoose.filter((x) => x.rank === c.rank).length;
        return countSame * 20 + getCardPoints(c);
      };
      return scoreDiscard(a) - scoreDiscard(b);
    });

    const discardCard = sortedDiscardCandidates[0];
    setActiveCards(cardsToChoose.filter((c) => c.id !== discardCard.id));
    next.discardPile.push(discardCard);
    next.pileBlocked = isThreeCard(discardCard);

    actionSummaryEn += ` · discarded ${discardCard.rank}`;
    actionSummaryFr += ` · défaussé ${discardCard.rank}`;

    // Check Hand -> Foot transition after discard
    if (!p.inFoot && p.hand.length === 0) {
      p.inFoot = true;
      p.bonusEarned = true;
      actionSummaryEn += ` (picked up Foot! +100)`;
      actionSummaryFr += ` (ramasse son Pied ! +100)`;
    } else if (p.inFoot && p.foot.length === 0 && canTeamGoOut(next.teamMelds[teamId])) {
      return finalizeRound(next, p, `${actionSummaryEn} · went out!`, `${actionSummaryFr} · SORTIE !`);
    }
  }

  // Advance turn
  next.currentPlayerIndex = (next.currentPlayerIndex + 1) % 4;
  next.turnPhase = 'DRAW';
  next.lastActionText = actionSummaryEn;
  next.lastActionTextFr = actionSummaryFr;

  // Safety check: if stock AND discard are exhausted, end round cleanly
  if (next.stock.length === 0 && next.discardPile.length <= 1) {
    return finalizeRound(next, p, `${actionSummaryEn} · Deck exhausted`, `${actionSummaryFr} · Paquet épuisé`);
  }

  return next;
}

function findBestBotOpeningMelds(cards: Card[], threshold: number): { rank: Rank; cards: Card[] }[] {
  const byRank = new Map<Rank, Card[]>();
  const wilds: Card[] = [];
  for (const c of cards) {
    if (isThreeCard(c)) continue;
    if (isWildCard(c)) wilds.push(c);
    else {
      const arr = byRank.get(c.rank) || [];
      arr.push(c);
      byRank.set(c.rank, arr);
    }
  }

  const candidateMelds: { rank: Rank; cards: Card[]; pts: number }[] = [];
  const remainingWilds = [...wilds];

  for (const [rank, naturals] of byRank.entries()) {
    if (naturals.length >= 3) {
      const pts = naturals.reduce((s, c) => s + getCardPoints(c), 0);
      candidateMelds.push({ rank, cards: [...naturals], pts });
    } else if (naturals.length === 2 && remainingWilds.length > 0) {
      const w = remainingWilds.shift()!;
      const group = [...naturals, w];
      candidateMelds.push({
        rank,
        cards: group,
        pts: group.reduce((s, c) => s + getCardPoints(c), 0),
      });
    }
  }

  const totalPts = candidateMelds.reduce((s, m) => s + m.pts, 0);
  if (totalPts < threshold) return [];

  // Pick minimal subset meeting threshold if possible, or all
  candidateMelds.sort((a, b) => b.pts - a.pts);
  const chosen: { rank: Rank; cards: Card[] }[] = [];
  let sum = 0;
  for (const m of candidateMelds) {
    chosen.push({ rank: m.rank, cards: m.cards });
    sum += m.pts;
    if (sum >= threshold) break;
  }
  return chosen;
}

export function finalizeRound(
  state: GameState,
  wentOutPlayer: Player,
  actionEn: string,
  actionFr: string
): GameState {
  const next = structuredClone(state) as GameState;
  const winnerTeamId = wentOutPlayer.teamId;

  const t1Breakdown = computeTeamRoundBreakdown(
    'team1',
    next.players,
    next.teamMelds.team1,
    winnerTeamId === 'team1',
    next.teamScores.team1
  );
  const t2Breakdown = computeTeamRoundBreakdown(
    'team2',
    next.players,
    next.teamMelds.team2,
    winnerTeamId === 'team2',
    next.teamScores.team2
  );

  next.teamScores.team1 = t1Breakdown.cumulativeTotal;
  next.teamScores.team2 = t2Breakdown.cumulativeTotal;

  const record: RoundRecord = {
    roundNumber: next.roundNumber,
    winnerTeamId,
    wentOutPlayerName: wentOutPlayer.name,
    team1: t1Breakdown,
    team2: t2Breakdown,
  };
  next.roundHistory.push(record);
  next.lastActionText = actionEn;
  next.lastActionTextFr = actionFr;

  const reachedTarget = next.teamScores.team1 >= next.targetScore || next.teamScores.team2 >= next.targetScore;
  const finishedAllRounds = next.roundNumber >= next.maxRounds;

  if (reachedTarget || finishedAllRounds) {
    next.status = 'GAME_OVER';
  } else {
    next.status = 'ROUND_SUMMARY';
  }
  return next;
}
