import React from 'react';
import { EyeOff, Layers, Sparkles } from 'lucide-react';
import { Card, GameState, HandSortOrder, Language, Meld, Player, Suit } from '../types/canasta';
import {
  getActivePile,
  getOpeningThreshold,
  hasPlayerOpened,
  isImpureCanasta,
  isPureCanasta,
  isWildCard,
  sortCards,
  sortMeldsAscending,
} from '../engine/canastaRules';
import { PlayingCard } from './PlayingCard';
import { PlayerAvatar } from './PlayerAvatar';
import { COPY } from '../i18n/translations';
import {
  getPlayerNameColorOnLightClass,
  getPlayerNameColorClass,
  resolvePlayerGender,
} from '../data/players';

interface TableOverviewModalProps {
  game: GameState;
  justDrawnIds: string[];
  selectedIds: string[];
  sortMode: HandSortOrder;
  lang: Language;
  onClose: () => void;
}

const SUIT_SYMBOL: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  joker: '🃏',
};

const CardBacksFan: React.FC<{ count: number; maxVisible?: number; isTeam1: boolean }> = ({
  count,
  maxVisible = 11,
  isTeam1,
}) => {
  const visible = Math.min(count, maxVisible);
  if (visible === 0) {
    return <span className="text-[10px] text-slate-500 italic">0</span>;
  }

  return (
    <div className="flex items-center">
      {Array.from({ length: visible }).map((_, idx) => (
        <div
          key={idx}
          className={`w-4 h-6 rounded-[3px] border shadow-sm ${
            idx > 0 ? '-ml-2.5' : ''
          } ${
            isTeam1
              ? 'bg-gradient-to-br from-sky-800 to-slate-900 border-sky-300/60'
              : 'bg-gradient-to-br from-rose-900 to-slate-900 border-pink-300/60'
          }`}
        />
      ))}
      {count > visible && (
        <span className="ml-1.5 text-[10px] font-mono-num font-bold text-slate-300">
          +{count - visible}
        </span>
      )}
    </div>
  );
};

const TableMeldCardsStack: React.FC<{ meld: Meld }> = ({ meld }) => {
  const pure = isPureCanasta(meld);
  const impure = isImpureCanasta(meld);
  const hasWild = meld.cards.some(isWildCard);
  const complete = pure || impure;
  const twosCount = meld.cards.filter((c) => c.rank === '2').length;
  const jokersCount = meld.cards.filter((c) => c.rank === 'JOKER').length;
  const wildLabel = [
    twosCount > 0 ? `2x${twosCount}` : '',
    jokersCount > 0 ? `Jx${jokersCount}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={`rounded-lg border p-1.5 space-y-1 ${
        pure
          ? 'bg-yellow-300 border-yellow-700/65 text-slate-950'
          : impure
            ? 'bg-emerald-400 border-emerald-800/65 text-slate-950'
            : hasWild
              ? 'bg-slate-900/90 border-emerald-400/65 text-emerald-100'
              : 'bg-slate-900/90 border-yellow-300/70 text-yellow-100'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono-num">
        <span className={`font-extrabold truncate ${complete ? 'text-slate-950' : 'text-white'}`}>
          {meld.rank}s {wildLabel ? `(${wildLabel})` : ''}
        </span>
        <span
          className={`font-bold shrink-0 ${
            complete ? 'text-slate-900' : hasWild ? 'text-emerald-200' : 'text-yellow-200'
          }`}
        >
          {pure ? 'PURE 500' : impure ? 'IMPURE 300' : hasWild ? `IMP ${meld.cards.length}/7` : `PURE ${meld.cards.length}/7`}
        </span>
      </div>

      {/* Actual cards fanned visibly so everyone sees what cards are on the table */}
      <div className="flex items-center flex-wrap gap-y-1">
        {meld.cards.map((c: Card, i: number) => {
          const isRed = c.suit === 'hearts' || c.suit === 'diamonds';
          const wild = isWildCard(c);
          return (
            <div
              key={c.id}
              className={`w-6 h-8 rounded-[4px] border flex flex-col items-center justify-center leading-none text-[9px] font-bold font-mono-num shadow-sm ${
                i > 0 ? '-ml-2' : ''
              } ${
                wild
                  ? 'bg-amber-100 border-amber-400 text-amber-900'
                  : isRed
                    ? 'bg-[#FCFBF7] border-slate-300 text-red-600'
                    : 'bg-[#FCFBF7] border-slate-300 text-slate-900'
              }`}
            >
              <span>{c.rank === 'JOKER' ? 'J' : c.rank}</span>
              <span className="text-[8px]">{c.rank === 'JOKER' ? '🃏' : SUIT_SYMBOL[c.suit]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const OpponentSeatCard: React.FC<{
  player: Player;
  isCurrent: boolean;
  isOpened: boolean;
  fr: boolean;
}> = ({ player, isCurrent, isOpened, fr }) => {
  const isTeam1 = player.teamId === 'team1';
  const activeCount = getActivePile(player).length;
  const footWaiting = !player.inFoot ? player.foot.length : 0;
  const nameColor = getPlayerNameColorOnLightClass(resolvePlayerGender(player), isCurrent);
  const boxClass = isTeam1
    ? isOpened
      ? isCurrent
        ? 'bg-orange-300 border-2 border-emerald-600 ring-2 ring-emerald-400 shadow-lg'
        : 'bg-orange-300 border-2 border-orange-600 shadow-md'
      : isCurrent
        ? 'bg-orange-100 border-2 border-emerald-500 ring-2 ring-emerald-400 shadow-lg'
        : 'bg-orange-100/95 border border-orange-300'
    : isOpened
      ? isCurrent
        ? 'bg-purple-300 border-2 border-emerald-600 ring-2 ring-emerald-400 shadow-lg'
        : 'bg-purple-300 border-2 border-purple-600 shadow-md'
      : isCurrent
        ? 'bg-purple-100 border-2 border-emerald-500 ring-2 ring-emerald-400 shadow-lg'
        : 'bg-purple-100/95 border border-purple-300';
  const counterBadgeClass = isOpened
    ? isTeam1
      ? 'px-1.5 py-0.5 rounded-md bg-orange-700 text-white font-extrabold shadow-sm'
      : 'px-1.5 py-0.5 rounded-md bg-purple-700 text-white font-extrabold shadow-sm'
    : 'font-extrabold text-slate-900';

  return (
    <div
      className={`rounded-2xl p-2.5 space-y-1.5 ${boxClass}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <PlayerAvatar player={player} size="sm" active={isCurrent} />
          <span className={`font-extrabold truncate ${nameColor}`}>
            {player.name}
            {isTeam1 ? (fr ? ' (Part.)' : ' (Partner)') : ''}
          </span>
        </div>
        <span className={`font-mono-num text-[11px] shrink-0 ${counterBadgeClass}`}>
          {player.inFoot ? (fr ? 'Pied' : 'Foot') : fr ? 'Main' : 'Hand'}: {activeCount}
        </span>
      </div>

      <CardBacksFan count={activeCount} isTeam1={isTeam1} />

      <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num text-slate-700 pt-0.5">
        <span>
          {fr ? 'Pioche' : 'Deck'}: <strong className="text-slate-950">{player.personalDeck.length}</strong>
        </span>
        <span
          className={
            isOpened ? 'text-emerald-800 font-extrabold' : 'text-amber-900 font-extrabold'
          }
        >
          {isOpened
            ? fr
              ? 'Ouvert ✓'
              : 'Opened ✓'
            : fr
              ? 'Non ouvert'
              : 'Not opened'}
        </span>
        {footWaiting > 0 ? (
          <span className="text-amber-800 font-extrabold">
            {fr ? 'Pied' : 'Foot'}: {footWaiting}
          </span>
        ) : (
          <span className="text-emerald-800 font-bold">{fr ? 'Sur son Pied' : 'In Foot'}</span>
        )}
      </div>
    </div>
  );
};

export const TableOverviewModal: React.FC<TableOverviewModalProps> = ({
  game,
  justDrawnIds,
  selectedIds,
  sortMode,
  lang,
  onClose,
}) => {
  const t = COPY[lang];
  const fr = lang === 'fr';
  const [you, west, north, east] = game.players;
  const topDiscard = game.discardPile[game.discardPile.length - 1];
  const currentPlayer = game.players[game.currentPlayerIndex];
  const currentId = currentPlayer?.id;
  const currentPlayerLabel = currentPlayer?.name ?? '—';
  const lastDiscardName = game.lastDiscardedBy ?? '—';
  const lastDiscardPlayer = game.players.find((pl) => pl.name === game.lastDiscardedBy);
  const lastDiscardColor = lastDiscardPlayer
    ? getPlayerNameColorClass(
        resolvePlayerGender(lastDiscardPlayer),
        lastDiscardPlayer.id === currentId
      )
    : 'text-amber-200';
  const justDrawnSet = new Set(justDrawnIds);
  const selectedSet = new Set(selectedIds);
  const youCards = sortCards(getActivePile(you), sortMode);
  const sortedTeam1Melds = sortMeldsAscending(game.teamMelds.team1);
  const sortedTeam2Melds = sortMeldsAscending(game.teamMelds.team2);

  const team1Threshold = getOpeningThreshold(game.teamScores.team1);
  const team2Threshold = getOpeningThreshold(game.teamScores.team2);
  const youOpened = hasPlayerOpened(game, you);
  const northOpened = hasPlayerOpened(game, north);
  const westOpened = hasPlayerOpened(game, west);
  const eastOpened = hasPlayerOpened(game, east);
  const team1OpenedCount = (youOpened ? 1 : 0) + (northOpened ? 1 : 0);
  const team2OpenedCount = (westOpened ? 1 : 0) + (eastOpened ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 felt-table flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
    >
      {/* Top Toggle Header */}
      <header className="shrink-0 bg-slate-950/90 backdrop-blur-md border-b border-white/15 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
              {fr ? 'Vue complète de la table' : 'Full Table View'}
            </h2>
            <p className="text-[11px] font-mono-num text-slate-300">
              {fr ? `Manche ${game.roundNumber}/4` : `Round ${game.roundNumber}/4`} ·{' '}
              <span className="text-orange-300 font-bold">
                {game.teamNames?.team1?.trim() || (fr ? 'Nous' : 'Us')}: {game.teamScores.team1.toLocaleString()}
              </span>{' '}
              ·{' '}
              <span className="text-purple-300 font-bold">
                {game.teamNames?.team2?.trim() || (fr ? 'Eux' : 'Them')}: {game.teamScores.team2.toLocaleString()}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer shrink-0"
          >
            <EyeOff className="w-4 h-4" />
            {fr ? 'Fermer vue table' : 'Hide Table View'}
          </button>
        </div>
      </header>

      {/* Full 4-Seat Table Felt Surface */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3">
        <div className="max-w-5xl mx-auto space-y-3">
          {/* North: Partner */}
          <div className="max-w-sm mx-auto">
            <OpponentSeatCard
              player={north}
              isCurrent={currentId === north.id}
              isOpened={northOpened}
              fr={fr}
            />
          </div>

          {/* Middle Compass Row: West | Center Piles & All Melds | East */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            {/* West */}
            <div className="lg:col-span-3">
              <OpponentSeatCard
                player={west}
                isCurrent={currentId === west.id}
                isOpened={westOpened}
                fr={fr}
              />
            </div>

            {/* Center Table: Discard Pile + Both Teams' Melds Laid Out Visually */}
            <div className="lg:col-span-6 space-y-3">
              {/* Center Discard & Personal Deck Summary */}
              <div className="rounded-2xl bg-slate-950/65 border border-white/15 p-3 flex items-center justify-around gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-14 rounded-lg bg-gradient-to-br from-sky-800 to-slate-900 border-2 border-slate-200/80 flex items-center justify-center shadow">
                    <Layers className="w-4 h-4 text-sky-200" />
                  </div>
                  <div className="text-xs font-mono-num">
                    <div className="text-slate-400 font-sans font-bold">
                      {fr ? 'Paquets totaux' : 'Personal Decks'}
                    </div>
                    <div className="text-emerald-300 font-extrabold">
                      {game.players.reduce((s, p) => s + p.personalDeck.length, 0)} {fr ? 'cartes' : 'cards'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <div className="text-[10px] text-slate-300 text-center leading-tight">
                    {t.lastDiscardedBy}{' '}
                    <strong className={lastDiscardColor}>{lastDiscardName}</strong>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {topDiscard ? (
                      <PlayingCard card={topDiscard} size="sm" />
                    ) : (
                      <div className="w-10 h-14 rounded-lg border border-dashed border-slate-600 flex items-center justify-center text-xs text-slate-500">
                        0
                      </div>
                    )}
                    <div className="text-xs font-mono-num">
                      <div className="text-slate-400 font-sans font-bold">
                        {t.discard}
                      </div>
                      <div className="text-amber-300 font-extrabold">
                        {game.discardPile.length} {t.cardsWord}
                      </div>
                      {game.pileBlocked && (
                        <div className="text-[10px] font-bold text-rose-400">
                          {t.blocked}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-300 text-center leading-tight">
                    {t.nowPlaying}:{' '}
                    <strong className="text-emerald-400">{currentPlayerLabel}</strong>
                  </div>
                </div>
              </div>

              {/* Both Teams' Table Melds Visible Together (Sorted Ascending) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Team 1 Melds (Light Orange matching Team 1 players) */}
                <div
                  className={`rounded-2xl border-2 p-2.5 space-y-2 ${
                    sortedTeam1Melds.length > 0
                      ? 'bg-orange-200/95 border-orange-500 shadow-md'
                      : 'bg-orange-100/95 border-orange-300 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-extrabold gap-1.5">
                    <span className="text-orange-950 truncate">
                      {game.teamNames?.team1?.trim()
                        ? `${game.teamNames.team1.trim()} (${you.name} & ${north.name})`
                        : `${you.name} & ${north.name}`}
                    </span>
                    <span className="font-mono-num text-[11px] text-orange-900">
                      {team1OpenedCount > 0
                        ? fr
                          ? `Ouvert (${team1OpenedCount}/2)${team1OpenedCount === 2 ? ' ✓' : ''}`
                          : `Opened (${team1OpenedCount}/2)${team1OpenedCount === 2 ? ' ✓' : ''}`
                        : `${team1Threshold} pts`}
                    </span>
                  </div>
                  {sortedTeam1Melds.length === 0 ? (
                    <div className="text-[11px] font-semibold text-orange-950/75 py-4 text-center border border-dashed border-orange-400/80 bg-white/45 rounded-xl">
                      {fr ? 'Aucun jeu sur la table' : 'No melds on table'}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {sortedTeam1Melds.map((m) => (
                        <TableMeldCardsStack key={m.id} meld={m} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Team 2 Melds (Light Purple matching Team 2 players) */}
                <div
                  className={`rounded-2xl border-2 p-2.5 space-y-2 ${
                    sortedTeam2Melds.length > 0
                      ? 'bg-purple-200/95 border-purple-500 shadow-md'
                      : 'bg-purple-100/95 border-purple-300 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-extrabold gap-1.5">
                    <span className="text-purple-950 truncate">
                      {game.teamNames?.team2?.trim()
                        ? `${game.teamNames.team2.trim()} (${west.name} & ${east.name})`
                        : `${west.name} & ${east.name}`}
                    </span>
                    <span className="font-mono-num text-[11px] text-purple-900">
                      {team2OpenedCount > 0
                        ? fr
                          ? `Ouvert (${team2OpenedCount}/2)${team2OpenedCount === 2 ? ' ✓' : ''}`
                          : `Opened (${team2OpenedCount}/2)${team2OpenedCount === 2 ? ' ✓' : ''}`
                        : `${team2Threshold} pts`}
                    </span>
                  </div>
                  {sortedTeam2Melds.length === 0 ? (
                    <div className="text-[11px] font-semibold text-purple-950/75 py-4 text-center border border-dashed border-purple-400/80 bg-white/45 rounded-xl">
                      {fr ? 'Aucun jeu sur la table' : 'No melds on table'}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {sortedTeam2Melds.map((m) => (
                        <TableMeldCardsStack key={m.id} meld={m} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* East */}
            <div className="lg:col-span-3">
              <OpponentSeatCard
                player={east}
                isCurrent={currentId === east.id}
                isOpened={eastOpened}
                fr={fr}
              />
            </div>
          </div>

          {/* South: Your Seat & Face-Up Cards (Team 1 = Light Orange -> Darker Orange once opened) */}
          <div
            className={`rounded-2xl p-3 space-y-2 ${
              youOpened
                ? currentId === you.id
                  ? 'bg-orange-300 border-2 border-emerald-600 ring-2 ring-emerald-400 shadow-lg'
                  : 'bg-orange-300 border-2 border-orange-600 shadow-md'
                : currentId === you.id
                  ? 'bg-orange-100 border-2 border-emerald-500 ring-2 ring-emerald-400 shadow-lg'
                  : 'bg-orange-100/95 border border-orange-300'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold">
                <PlayerAvatar player={you} size="sm" active={currentId === you.id} />
                <span className={`font-extrabold ${getPlayerNameColorOnLightClass(resolvePlayerGender(you), currentId === you.id)}`}>
                  {you.name}
                </span>
                <span
                  className={`font-mono-num ${
                    youOpened
                      ? 'px-1.5 py-0.5 rounded-md bg-orange-700 text-white font-extrabold shadow-sm'
                      : 'font-extrabold text-slate-900'
                  }`}
                >
                  {you.inFoot ? t.footLabel : t.handLabel}: {youCards.length}
                </span>
                {justDrawnIds.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800">
                    <Sparkles className="w-3 h-3" />
                    {justDrawnIds.length} {fr ? 'pigées' : 'drawn'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono-num text-slate-700">
                <span>
                  {fr ? 'Pioche' : 'Deck'}: <strong className="text-slate-950">{you.personalDeck.length}</strong>
                </span>
                <span className={youOpened ? 'text-emerald-800 font-extrabold' : 'text-amber-900 font-extrabold'}>
                  {youOpened
                    ? fr
                      ? 'Ouvert ✓'
                      : 'Opened ✓'
                    : fr
                      ? `Non ouvert (${team1Threshold} pts)`
                      : `Not opened (${team1Threshold} pts)`}
                </span>
                {!you.inFoot ? (
                  <span className="text-amber-800 font-extrabold">
                    {fr ? 'Pied' : 'Foot'}: {you.foot.length}
                  </span>
                ) : (
                  <span className="text-emerald-800 font-bold">{fr ? 'Sur votre Pied' : 'In Foot'}</span>
                )}
              </div>
            </div>

            <div className="flex items-end overflow-x-auto no-scrollbar pt-4 pb-1 px-1">
              {youCards.map((c, idx) => (
                <PlayingCard
                  key={c.id}
                  card={c}
                  size="md"
                  overlap={idx > 0}
                  selected={selectedSet.has(c.id)}
                  justDrawn={justDrawnSet.has(c.id)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
