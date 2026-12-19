import React, { useEffect, useState } from 'react';
import { Scissors, Sparkles, ArrowRight, CheckCircle2, Shuffle } from 'lucide-react';
import { Language, Player, PlayerCutInfo } from '../types/canasta';
import { PlayerAvatar } from './PlayerAvatar';
import { getPlayerNameColorClass, resolvePlayerGender } from '../data/players';

interface CutDeckModalProps {
  roundNumber: number;
  maxRounds: number;
  personalDeckCount: number;
  players?: Player[];
  botNames: string[];
  cutResults?: PlayerCutInfo[];
  onShuffleDeck: () => void;
  onPerformCut: (cutCount: number) => void;
  onStartRound: () => void;
  lang: Language;
}

export const CutDeckModal: React.FC<CutDeckModalProps> = ({
  roundNumber,
  maxRounds,
  personalDeckCount,
  players,
  botNames,
  cutResults,
  onShuffleDeck,
  onPerformCut,
  onStartRound,
  lang,
}) => {
  const fr = lang === 'fr';
  const [cutGuess, setCutGuess] = useState<number>(() => 15 + Math.floor(Math.random() * 14));
  const [shuffleCount, setShuffleCount] = useState(0);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setShuffleCount(0);
    setIsReady(false);
    setCutGuess(15 + Math.floor(Math.random() * 14));
  }, [roundNumber]);

  const deckRatioPercent = Math.round((cutGuess / Math.max(1, personalDeckCount)) * 100);
  const hasCut = Boolean(cutResults && cutResults.length === 4);

  const handleShuffleClick = () => {
    onShuffleDeck();
    setShuffleCount((c) => c + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-slate-900 border border-slate-700/80 p-5 pb-8 sm:pb-5 text-slate-100 shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-amber-400">
              {fr ? `Manche ${roundNumber} / ${maxRounds}` : `Round ${roundNumber} / ${maxRounds}`}
            </p>
            <h2 className="font-display text-2xl font-bold text-white mt-0.5">
              {!hasCut && !isReady
                ? fr
                  ? 'Brasser votre paquet'
                  : 'Shuffle Your Deck'
                : fr
                  ? 'Couper 22 cartes'
                  : 'Cut 22 Cards'}
            </h2>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
            {!hasCut && !isReady ? <Shuffle className="w-5 h-5" /> : <Scissors className="w-5 h-5" />}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {!hasCut && !isReady
            ? fr
              ? 'Les 5 paquets sont séparés en 4 paquets personnels équilibrés (sans cartes identiques collées). Brassez votre propre paquet autant de fois que vous le voulez avant de confirmer.'
              : 'All 5 decks are split into 4 balanced personal decks (spaced so draws avoid identical cards back-to-back). Shuffle your personal deck as many times as you like, then confirm when ready.'
            : fr
              ? 'Coupez exactement 22 cartes (+100 pts) : la pile gauche va à votre gauche (Main), la droite devient votre Pied, et vous gardez le reste comme votre propre pioche.'
              : 'Cut exactly 22 cards for +100 bonus: left 11 goes left (Hand), right 11 becomes your Foot, and you keep the rest as your draw pile.'}
        </p>

        {!hasCut && !isReady ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span>{fr ? 'Votre paquet personnel' : 'Your Personal Deck'}</span>
                <span className="font-mono-num text-emerald-300">
                  {personalDeckCount} {fr ? 'cartes' : 'cards'}
                  {shuffleCount > 0 && (
                    <span className="text-amber-300 ml-2">
                      ({fr ? 'Brassé' : 'Shuffled'} ×{shuffleCount})
                    </span>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                {botNames.map((botName) => {
                  const botPlayer = players?.find((p) => p.name === botName);
                  return (
                    <div
                      key={botName}
                      className="rounded-xl bg-slate-900/90 border border-white/10 px-2 py-1.5 flex items-center justify-between gap-1.5"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <PlayerAvatar player={botPlayer} name={botName} size="xs" />
                        <span
                          className={`truncate font-bold ${getPlayerNameColorClass(
                            resolvePlayerGender(botPlayer ?? botName),
                            false
                          )}`}
                        >
                          {botName}
                        </span>
                      </div>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleShuffleClick}
                className="w-full min-h-[50px] rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-[0.98] border border-slate-600 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Shuffle className="w-4 h-4 text-sky-300" />
                {fr ? 'Brasser mon paquet' : 'Shuffle My Deck'}
              </button>

              <button
                type="button"
                onClick={() => setIsReady(true)}
                className="w-full min-h-[50px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                {fr ? 'Prêt à jouer' : 'Confirm Ready'}
              </button>
            </div>
          </div>
        ) : !hasCut ? (
          <div className="space-y-4">
            {/* Visual personal deck proportional cut indicator */}
            <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span>{fr ? 'Votre paquet personnel' : 'Your Personal Deck'}</span>
                <span className="font-mono-num text-emerald-300">
                  {personalDeckCount} {fr ? 'cartes' : 'cards'}
                </span>
              </div>

              <div className="relative h-12 rounded-xl bg-slate-800 border border-slate-700 overflow-hidden flex">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-75 flex items-center justify-center"
                  style={{ width: `${deckRatioPercent}%` }}
                >
                  <span className="text-[11px] font-extrabold text-slate-950 px-1 truncate">
                    {fr ? 'Coupe' : 'Cut'}
                  </span>
                </div>
                <div className="flex-1 h-full bg-slate-800/90 flex items-center justify-end pr-3 text-[11px] text-slate-400 font-medium">
                  {fr ? 'Reste → Votre pioche' : 'Rest → Your Draw Pile'}
                </div>
              </div>

              <div className="space-y-1.5">
                <input
                  type="range"
                  min={10}
                  max={34}
                  value={cutGuess}
                  onChange={(e) => setCutGuess(Number(e.target.value))}
                  aria-label={fr ? 'Choisir où couper le paquet' : 'Choose where to cut the deck'}
                  className="w-full h-3 accent-amber-400 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{fr ? 'Moins de cartes' : 'Fewer cards'}</span>
                  <span className="text-amber-300 font-semibold">
                    {fr ? 'Visez ~1/3 du paquet (22)' : 'Aim for ~1/3 of the deck (22)'}
                  </span>
                  <span>{fr ? 'Plus de cartes' : 'More cards'}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleShuffleClick}
                className="min-h-[50px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-[0.98] border border-slate-600 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0"
              >
                <Shuffle className="w-4 h-4 text-sky-300" />
                {fr ? 'Brasser' : 'Shuffle'}
              </button>
              <button
                type="button"
                onClick={() => onPerformCut(cutGuess)}
                className="flex-1 min-h-[50px] rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-extrabold text-base flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
              >
                <Scissors className="w-5 h-5" />
                {fr ? 'Couper le paquet' : 'Cut Deck'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              {cutResults!.map((res) => {
                const diff = res.cutCount - 22;
                const matchedPlayer = players?.find((p) => p.id === res.playerId);
                const nameColor = getPlayerNameColorClass(
                  resolvePlayerGender(matchedPlayer ?? res.playerName),
                  res.playerId === 'p_you'
                );
                return (
                  <div
                    key={res.playerId}
                    className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-2.5 ${
                      res.bonusEarned
                        ? 'bg-amber-500/15 border-amber-400/60'
                        : 'bg-slate-800/70 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PlayerAvatar
                        player={matchedPlayer}
                        name={res.playerName}
                        teamId={res.teamId}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-sm font-bold truncate ${nameColor}`}>
                            {res.playerName}
                          </span>
                          {res.bonusEarned && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-300 shrink-0">
                              <Sparkles className="w-3.5 h-3.5" />
                              +100!
                            </span>
                          )}
                        </div>
                      <div className="text-[11px] text-slate-400">
                        {diff === 0
                          ? fr
                            ? 'Exactement 22 ! Deux piles de 11 parfaites.'
                            : 'Exact 22! Two perfect piles of 11.'
                          : diff < 0
                            ? fr
                              ? `Manquait ${Math.abs(diff)} — complété depuis le paquet.`
                              : `${Math.abs(diff)} short — pulled from personal deck.`
                            : fr
                              ? `${diff} en trop — remis sur le paquet.`
                              : `${diff} extra — returned to personal deck.`}
                      </div>
                      </div>
                    </div>

                    <div className="text-right font-mono-num shrink-0">
                      <span
                        className={`text-base font-extrabold ${
                          res.bonusEarned ? 'text-amber-300' : 'text-white'
                        }`}
                      >
                        {res.cutCount}
                      </span>
                      <div className="text-[10px] text-slate-400">11 + 11</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {fr
                  ? 'Pile gauche (11) → joueur à gauche (Main) · Pile droite (11) → votre Pied.'
                  : 'Left pile (11) → player on left (Hand) · Right pile (11) → your Foot.'}
              </span>
            </div>

            <button
              type="button"
              onClick={onStartRound}
              className="w-full min-h-[50px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-extrabold text-base flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
            >
              {fr ? 'Commencer la manche' : 'Start Round'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
