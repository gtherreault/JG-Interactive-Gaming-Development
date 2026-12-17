import React from 'react';
import { X } from 'lucide-react';
import { Language } from '../types/canasta';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose, lang }) => {
  if (!open) return null;
  const fr = lang === 'fr';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-slate-900 border border-slate-700/80 p-5 pb-8 sm:pb-5 text-slate-100 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-white">
            {fr ? 'Barème & Règles — Rimouski' : 'Scoring & Rules — Rimouski'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label={fr ? 'Fermer' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <section className="space-y-2">
          <h3 className="text-xs font-bold text-amber-400 tracking-wide">
            {fr ? 'Seuils de descente (selon pointage cumulatif)' : 'Opening Thresholds (by Cumulative Score)'}
          </h3>
          <div className="grid grid-cols-1 gap-1.5 text-sm font-mono-num">
            {[
              ['0 – 1 999 pts', '50 pts'],
              ['2 000 – 3 999 pts', '90 pts'],
              ['4 000 – 5 999 pts', '120 pts'],
              ['6 000 – 7 999 pts', '150 pts'],
              ['8 000 – 9 999+ pts', '190 pts'],
            ].map(([range, req]) => (
              <div key={range} className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-slate-800/70">
                <span className="text-slate-300">{range}</span>
                <span className="font-bold text-amber-300">{req}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h3 className="text-xs font-bold text-sky-400 tracking-wide">
            {fr ? 'Valeur des cartes & Canastas' : 'Card Values & Canastas'}
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
            <div className="p-3 rounded-xl bg-slate-800/70 space-y-1">
              <div className="font-bold text-emerald-400">Canasta Pure (7+ sans wild)</div>
              <div className="font-mono-num font-bold text-white">+500 pts</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-800/70 space-y-1">
              <div className="font-bold text-amber-400">Canasta Impure (1–3 wilds)</div>
              <div className="font-mono-num font-bold text-white">+300 pts</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-800/70 space-y-1">
              <div className="font-bold text-sky-300">Sortie (Fermer le Pied)</div>
              <div className="font-mono-num font-bold text-white">+100 pts</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-800/70 space-y-1">
              <div className="font-bold text-amber-300">Bonus (+100 / joueur)</div>
              <div className="text-slate-300">{fr ? 'Atteindre son Pied' : 'Reach your Foot'}</div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/40 text-xs sm:text-sm">
            <span className="font-bold text-emerald-300">Classique : </span>
            <span className="text-slate-200">
              {fr
                ? '3 Pure (1 500) + 3 Impure (900) + Sortie (100) = 2 500 pts.'
                : '3 Pure (1,500) + 3 Impure (900) + Sortie (100) = 2,500 pts.'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/70 text-xs space-y-1 font-mono-num text-slate-300">
            <div><strong className="text-rose-400">3&apos;s :</strong> -100 pts ({fr ? 'non étalables; bloquent la pile' : 'cannot meld; block discard pile'})</div>
            <div><strong className="text-amber-300">Jokers :</strong> +50 pts &nbsp;·&nbsp; <strong className="text-sky-300">2&apos;s &amp; As :</strong> +20 pts</div>
            <div><strong className="text-white">8 – K :</strong> +10 pts &nbsp;·&nbsp; <strong className="text-white">4 – 7 :</strong> +5 pts</div>
          </div>
        </section>

        <section className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
          <h3 className="text-xs font-bold text-emerald-400 tracking-wide">
            {fr ? 'Déroulement (4 manches ou 10 000 pts)' : 'How to Play (4 Rounds or 10,000 pts)'}
          </h3>
          <p>
            {fr
              ? '1. Chaque joueur reçoit 11 cartes en Main et 11 en Pied. Pigez 2 cartes ou prenez la pile de défausse si vous avez 2 cartes naturelles identiques à la carte du dessus.'
              : '1. Each player starts with an 11-card Hand (Main) and 11-card Foot (Pied). Draw 2 cards or pick up the Discard Pile with a matching natural pair.'}
          </p>
          <p>
            {fr
              ? '2. Sélectionnez plusieurs cartes de même rang (ou plusieurs groupes d’un coup) et appuyez sur Étaler. Atteignez votre seuil de descente pour ouvrir votre équipe.'
              : '2. Tap cards to select (you can select multiple ranks at once to meet your Opening Threshold) and tap Meld, or tap an existing team meld to add cards.'}
          </p>
          <p>
            {fr
              ? '3. Videz votre Main pour prendre votre Pied (+100 Bonus). Pour faire la Sortie et terminer la manche, votre équipe doit avoir au moins 1 Pure et 1 Impure Canasta.'
              : '3. Empty your Hand to pick up your Foot (+100 Bonus). Your team needs at least 1 Pure + 1 Impure Canasta before you can go out (Sortie).'}
          </p>
        </section>
      </div>
    </div>
  );
};
