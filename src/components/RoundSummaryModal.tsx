import React from 'react';
import { Trophy, ArrowRight, RotateCcw } from 'lucide-react';
import { Language, RoundRecord } from '../types/canasta';
import { getOpeningThreshold } from '../engine/canastaRules';
import { COPY } from '../i18n/translations';

interface RoundSummaryModalProps {
  isGameOver: boolean;
  roundRecord: RoundRecord;
  team1Score: number;
  team2Score: number;
  onNextRound: () => void;
  onPlayAgain: () => void;
  lang: Language;
}

export const RoundSummaryModal: React.FC<RoundSummaryModalProps> = ({
  isGameOver,
  roundRecord,
  team1Score,
  team2Score,
  onNextRound,
  onPlayAgain,
  lang,
}) => {
  const t = COPY[lang];
  const fr = lang === 'fr';
  const r1 = roundRecord.team1;
  const r2 = roundRecord.team2;

  const team1WonMatch = team1Score > team2Score;
  const isTie = team1Score === team2Score;

  const rows: { label: string; v1: string; v2: string; highlight?: boolean }[] = [
    {
      label: 'Bonus (+100 / j)',
      v1: `+${r1.bonusPoints}`,
      v2: `+${r2.bonusPoints}`,
    },
    {
      label: `Pure (×500)`,
      v1: `${r1.pureCount} (${r1.purePoints})`,
      v2: `${r2.pureCount} (${r2.purePoints})`,
    },
    {
      label: `Impure (×300)`,
      v1: `${r1.impureCount} (${r1.impurePoints})`,
      v2: `${r2.impureCount} (${r2.impurePoints})`,
    },
    {
      label: 'Cartes (+/-)',
      v1: `${r1.cartesPoints >= 0 ? '+' : ''}${r1.cartesPoints}`,
      v2: `${r2.cartesPoints >= 0 ? '+' : ''}${r2.cartesPoints}`,
    },
    {
      label: 'Sortie (+100)',
      v1: r1.sortiePoints > 0 ? '+100' : '0',
      v2: r2.sortiePoints > 0 ? '+100' : '0',
    },
    {
      label: fr ? 'Total Manche' : 'Round Total',
      v1: `${r1.roundTotal >= 0 ? '+' : ''}${r1.roundTotal.toLocaleString()}`,
      v2: `${r2.roundTotal >= 0 ? '+' : ''}${r2.roundTotal.toLocaleString()}`,
      highlight: true,
    },
    {
      label: fr ? 'Cumulatif' : 'Cumulative',
      v1: `${team1Score.toLocaleString()} pts`,
      v2: `${team2Score.toLocaleString()} pts`,
      highlight: true,
    },
  ];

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
              {fr ? `Manche ${roundRecord.roundNumber} / 4` : `Round ${roundRecord.roundNumber} / 4`}
              {' · '}
              {fr ? `Sortie : ${roundRecord.wentOutPlayerName}` : `Out: ${roundRecord.wentOutPlayerName}`}
            </p>
            <h2 className="font-display text-2xl font-bold text-white mt-0.5">
              {isGameOver ? t.matchOverTitle : t.roundSummaryTitle}
            </h2>
          </div>
          {isGameOver && (
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
          )}
        </div>

        {isGameOver && (
          <div
            className={`p-3.5 rounded-xl border text-sm font-bold ${
              team1WonMatch
                ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
                : isTie
                  ? 'bg-slate-800 border-slate-600 text-slate-200'
                  : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
            }`}
          >
            {isTie
              ? t.drawMatchLabel
              : `${t.winnerLabel}: ${team1WonMatch ? t.youTeam : t.oppTeam} (${Math.max(team1Score, team2Score).toLocaleString()} pts)`}
          </div>
        )}

        {(r1.isClassique || r2.isClassique) && (
          <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-xs font-bold text-emerald-300">
            ★ Classique! (3 Pure + 3 Impure + Sortie = 2 500+ pts)
          </div>
        )}

        {/* Exact Scoring Sheet Table */}
        <div className="rounded-xl border border-slate-700/80 overflow-hidden bg-slate-950/60">
          <div className="grid grid-cols-3 bg-slate-800/80 px-3 py-2 text-xs font-bold">
            <span className="text-slate-400">{fr ? 'Critère' : 'Item'}</span>
            <span className="text-right text-sky-400 truncate">{t.youTeam}</span>
            <span className="text-right text-pink-400 truncate">{t.oppTeam}</span>
          </div>
          <div className="divide-y divide-slate-800/80">
            {rows.map((row) => (
              <div
                key={row.label}
                className={`grid grid-cols-3 px-3 py-2 text-xs sm:text-sm font-mono-num ${
                  row.highlight ? 'bg-slate-800/40 font-bold text-white' : 'text-slate-300'
                }`}
              >
                <span className="font-sans font-semibold text-slate-200">{row.label}</span>
                <span className="text-right">{row.v1}</span>
                <span className="text-right">{row.v2}</span>
              </div>
            ))}
          </div>
        </div>

        {!isGameOver && (
          <div className="flex items-center justify-between text-xs text-slate-300 px-1 font-mono-num">
            <span>
              {fr ? 'Prochain seuil :' : 'Next Open:'} <strong className="text-sky-300">{getOpeningThreshold(team1Score)} pts</strong>
            </span>
            <span>
              {fr ? 'Adversaires :' : 'Opponents:'} <strong className="text-pink-300">{getOpeningThreshold(team2Score)} pts</strong>
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={isGameOver ? onPlayAgain : onNextRound}
          className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-950/50 cursor-pointer"
        >
          {isGameOver ? (
            <>
              <RotateCcw className="w-4 h-4" />
              {t.playAgain}
            </>
          ) : (
            <>
              {t.nextRound}
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
