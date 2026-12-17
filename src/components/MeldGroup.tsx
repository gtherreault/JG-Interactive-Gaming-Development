import React from 'react';
import { Language, Meld } from '../types/canasta';
import { isImpureCanasta, isPureCanasta, isWildCard } from '../engine/canastaRules';

interface MeldGroupProps {
  meld: Meld;
  canExtend: boolean;
  onExtend?: (meldId: string) => void;
  lang: Language;
}

export const MeldGroup: React.FC<MeldGroupProps> = ({ meld, canExtend, onExtend, lang }) => {
  const pure = isPureCanasta(meld);
  const impure = isImpureCanasta(meld);
  const wildCount = meld.cards.filter(isWildCard).length;
  const count = meld.cards.length;

  const containerStyle = pure
    ? 'bg-emerald-950/90 border-emerald-400/70 text-emerald-100'
    : impure
      ? 'bg-amber-950/85 border-amber-400/70 text-amber-100'
      : 'bg-slate-900/80 border-slate-600/60 text-slate-100';

  const statusText = pure
    ? lang === 'fr'
      ? 'PURE 500'
      : 'PURE 500'
    : impure
      ? lang === 'fr'
        ? 'IMPURE 300'
        : 'IMPURE 300'
      : `${count}/7`;

  return (
    <button
      type="button"
      onClick={() => canExtend && onExtend?.(meld.id)}
      disabled={!canExtend || !onExtend}
      className={`min-h-[46px] flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border transition-all duration-150 text-left ${containerStyle} ${
        canExtend
          ? 'ring-2 ring-amber-400/80 hover:bg-emerald-900/90 active:scale-[0.98] cursor-pointer'
          : 'cursor-default'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <div className="w-8 h-10 rounded-md bg-[#FCFBF7] text-slate-900 border border-slate-300 flex flex-col items-center justify-center shrink-0 shadow-sm">
          <span className="text-sm font-extrabold leading-none">{meld.rank}</span>
          <span className="text-[9px] font-bold text-slate-500 mt-0.5 font-mono-num">×{count}</span>
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold truncate">
            {meld.rank}s {wildCount > 0 ? `(${wildCount}W)` : ''}
          </div>
          <div className="text-[11px] font-mono-num opacity-85">
            {statusText}
          </div>
        </div>
      </div>

      {canExtend && (
        <span className="text-[11px] font-extrabold text-amber-300 shrink-0">
          + {lang === 'fr' ? 'Ajouter' : 'Add'}
        </span>
      )}
    </button>
  );
};
