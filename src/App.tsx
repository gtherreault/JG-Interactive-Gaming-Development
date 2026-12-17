import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Layers,
  Volume2,
  VolumeX,
  ArrowUpDown,
  Sparkles,
  LogOut,
  Trophy,
  Play,
} from 'lucide-react';
import {
  Card,
  GameState,
  Language,
  MatchStats,
  Meld,
  Player,
} from './types/canasta';
import {
  canAddCardsToMeld,
  canPickUpDiscardPile,
  canTeamGoOut,
  createInitialRoundState,
  executeBotTurn,
  finalizeRound,
  getActivePile,
  getCardPoints,
  getOpeningThreshold,
  getTeamCanastaCounts,
  groupSelectionIntoMelds,
  isThreeCard,
  sortCards,
} from './engine/canastaRules';
import { COPY } from './i18n/translations';
import { soundFx } from './utils/sound';
import { PlayingCard } from './components/PlayingCard';
import { MeldGroup } from './components/MeldGroup';
import { RulesModal } from './components/RulesModal';
import { RoundSummaryModal } from './components/RoundSummaryModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBadge } from './components/OfflineBadge';

const STORAGE_GAME_KEY = 'canasta_iphone_active_game_v1';
const STORAGE_STATS_KEY = 'canasta_iphone_stats_v1';
const STORAGE_LANG_KEY = 'canasta_iphone_lang_v1';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      return saved === 'fr' ? 'fr' : 'en';
    } catch {
      return 'en';
    }
  });

  const [stats, setStats] = useState<MatchStats>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_STATS_KEY);
      if (raw) return JSON.parse(raw) as MatchStats;
    } catch {
      // ignore
    }
    return { gamesPlayed: 0, gamesWon: 0, bestScore: 0 };
  });

  const [savedGame, setSavedGame] = useState<GameState | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_GAME_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GameState;
        if (parsed && parsed.status && parsed.status !== 'TITLE_MENU') {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [game, setGame] = useState<GameState | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortMode, setSortMode] = useState<'rank' | 'suit'>('rank');
  const [meldTab, setMeldTab] = useState<'team1' | 'team2'>('team1');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const feedbackTimerRef = useRef<number | null>(null);
  const recordedGameOverRef = useRef(false);

  const t = COPY[lang];
  const fr = lang === 'fr';

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setFeedbackMsg(null), 2800);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  // Persist active game
  useEffect(() => {
    if (!game) return;
    try {
      if (game.status === 'GAME_OVER') {
        localStorage.removeItem(STORAGE_GAME_KEY);
        setSavedGame(null);
      } else {
        localStorage.setItem(STORAGE_GAME_KEY, JSON.stringify(game));
        setSavedGame(game);
      }
    } catch {
      // ignore
    }
  }, [game]);

  // Record career stats once when match reaches GAME_OVER
  useEffect(() => {
    if (!game || game.status !== 'GAME_OVER') {
      recordedGameOverRef.current = false;
      return;
    }
    if (recordedGameOverRef.current) return;
    recordedGameOverRef.current = true;

    const t1 = game.teamScores.team1;
    const t2 = game.teamScores.team2;
    const won = t1 > t2;

    setStats((prev) => {
      const next: MatchStats = {
        gamesPlayed: prev.gamesPlayed + 1,
        gamesWon: prev.gamesWon + (won ? 1 : 0),
        bestScore: Math.max(prev.bestScore, t1),
      };
      try {
        localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, [game]);

  // Automated Bot Turn Loop
  useEffect(() => {
    if (!game || game.status !== 'PLAYING') return;
    const current = game.players[game.currentPlayerIndex];
    if (!current || current.isHuman) return;

    const timer = window.setTimeout(() => {
      setGame((prev) => {
        if (!prev || prev.status !== 'PLAYING') return prev;
        const p = prev.players[prev.currentPlayerIndex];
        if (!p || p.isHuman) return prev;
        const updated = executeBotTurn(prev);
        soundFx.playTap();
        return updated;
      });
    }, 680);

    return () => window.clearTimeout(timer);
  }, [game]);

  const startNewMatch = () => {
    soundFx.playMeld();
    setSelectedIds([]);
    setMeldTab('team1');
    const fresh = createInitialRoundState(1, { team1: 0, team2: 0 }, [], 0);
    setGame(fresh);
  };

  const resumeSavedMatch = () => {
    if (!savedGame) return;
    soundFx.playTap();
    setSelectedIds([]);
    setGame(savedGame);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFx.muted = next;
  };

  const humanPlayer: Player | undefined = game?.players[0];
  const isHumanTurn = Boolean(game && game.status === 'PLAYING' && game.currentPlayerIndex === 0);
  const humanActiveCards = useMemo(() => {
    if (!humanPlayer) return [];
    return sortCards(getActivePile(humanPlayer), sortMode);
  }, [humanPlayer, sortMode]);

  const selectedCards = useMemo(() => {
    const set = new Set(selectedIds);
    return humanActiveCards.filter((c) => set.has(c.id));
  }, [humanActiveCards, selectedIds]);

  const selectedPoints = useMemo(
    () => selectedCards.reduce((sum, c) => sum + getCardPoints(c), 0),
    [selectedCards]
  );

  const toggleCardSelect = (cardId: string) => {
    soundFx.playTap();
    setSelectedIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  };

  const pickupCheck = useMemo(() => {
    if (!game || !humanPlayer || !isHumanTurn) {
      return { allowed: false, matchingNaturals: [] as Card[] };
    }
    return canPickUpDiscardPile(game, humanPlayer);
  }, [game, humanPlayer, isHumanTurn]);

  const meldAnalysis = useMemo(() => {
    if (!game || selectedCards.length === 0) return null;
    return groupSelectionIntoMelds(selectedCards, game.teamMelds.team1, game.teamOpened.team1);
  }, [game, selectedCards]);

  // Human Draw 2 from Stock
  const handleDrawTwo = () => {
    if (!game || !isHumanTurn || game.turnPhase !== 'DRAW') return;
    soundFx.playTap();

    const next = structuredClone(game) as GameState;
    const p = next.players[0];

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

    if (next.stock.length === 0) {
      setGame(finalizeRound(next, p, 'Stock exhausted — Round scored!', 'Pioche épuisée — Manche calculée !'));
      return;
    }

    const drawn = next.stock.splice(0, Math.min(2, next.stock.length));
    if (p.inFoot) p.foot = sortCards([...p.foot, ...drawn], sortMode);
    else p.hand = sortCards([...p.hand, ...drawn], sortMode);

    next.turnPhase = 'PLAY';
    next.lastActionText = `You drew ${drawn.length} cards.`;
    next.lastActionTextFr = `Vous avez pigé ${drawn.length} cartes.`;
    setGame(next);
  };

  // Human Take Discard Pile
  const handleTakePile = () => {
    if (!game || !isHumanTurn || game.turnPhase !== 'DRAW') return;
    const pCheck = canPickUpDiscardPile(game, game.players[0]);
    if (!pCheck.allowed) {
      if (pCheck.reason === 'blocked') showFeedback(fr ? 'Pile bloquée par un 3.' : 'Pile is blocked by a 3.');
      else if (pCheck.reason === 'need_pair') showFeedback(fr ? 'Il faut 2 cartes naturelles identiques.' : 'Need 2 matching natural cards in hand.');
      else if (pCheck.reason === 'threshold') showFeedback(fr ? 'Seuil d’ouverture insuffisant pour prendre la pile.' : 'Not enough points to meet Opening Threshold.');
      else showFeedback(fr ? 'Impossible de prendre cette carte.' : 'Cannot take this top card.');
      return;
    }

    soundFx.playMeld();
    const next = structuredClone(game) as GameState;
    const p = next.players[0];
    const pileCards = [...next.discardPile];
    const topCard = pileCards[pileCards.length - 1];
    next.discardPile = [];
    next.pileBlocked = false;

    const matchingIds = new Set(pCheck.matchingNaturals.map((c) => c.id));
    const active = p.inFoot ? p.foot : p.hand;
    const usedNaturals = active.filter((c) => matchingIds.has(c.id));
    const restActive = active.filter((c) => !matchingIds.has(c.id));

    const existingMeld = next.teamMelds.team1.find((m) => m.rank === topCard.rank);
    if (existingMeld && next.teamOpened.team1) {
      existingMeld.cards.push(topCard, ...usedNaturals);
    } else {
      next.teamMelds.team1.push({
        id: `meld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        rank: topCard.rank,
        cards: [topCard, ...usedNaturals],
      });
    }

    const restPile = pileCards.slice(0, -1);
    const updatedActive = sortCards([...restActive, ...restPile], sortMode);
    if (p.inFoot) p.foot = updatedActive;
    else p.hand = updatedActive;

    // If team wasn't opened yet and the 3-card meld alone didn't meet threshold, auto-open if remaining cards + meld met it, or mark opened when they meld next
    const threshold = getOpeningThreshold(next.teamScores.team1);
    const meldPts = [topCard, ...usedNaturals].reduce((s, c) => s + getCardPoints(c), 0);
    if (!next.teamOpened.team1 && meldPts >= threshold) {
      next.teamOpened.team1 = true;
    } else if (!next.teamOpened.team1) {
      // Mark opened once they took the pile legally (checked above) so they can lay down their remaining opening melds this turn
      next.teamOpened.team1 = true;
    }

    next.turnPhase = 'PLAY';
    next.lastActionText = `You picked up the discard pile (${pileCards.length} cards) and melded ${topCard.rank}s!`;
    next.lastActionTextFr = `Vous avez pris la pile (${pileCards.length} cartes) et étalé des ${topCard.rank} !`;
    setSelectedIds([]);
    setMeldTab('team1');
    setGame(next);
  };

  // Human Meld Selected Cards
  const handleMeldSelected = () => {
    if (!game || !isHumanTurn || game.turnPhase !== 'PLAY') return;
    if (selectedCards.length === 0) return;

    const analysis = groupSelectionIntoMelds(selectedCards, game.teamMelds.team1, game.teamOpened.team1);
    if (!analysis.valid) {
      if (analysis.errorKey === 'threes') {
        showFeedback(fr ? "Les 3 ne peuvent pas être étalés (défaussez-les)." : "3s cannot be melded (discard them to block the pile).");
      } else if (analysis.errorKey === 'too_many_wilds') {
        showFeedback(fr ? "Trop de jokers/2 (max 3 wilds, moins que les naturelles)." : "Too many wilds (max 3 wilds, always fewer than naturals).");
      } else {
        showFeedback(fr ? "Sélectionnez au moins 3 cartes compatibles par rang." : "Select 3+ matching rank cards (with fewer wilds than naturals).");
      }
      return;
    }

    const threshold = getOpeningThreshold(game.teamScores.team1);
    if (!game.teamOpened.team1 && analysis.totalPoints < threshold) {
      showFeedback(
        fr
          ? `Seuil requis : ${threshold} pts (vous avez ${analysis.totalPoints} pts sélectionnés).`
          : `Need ${threshold} pts to open (${analysis.totalPoints} pts selected). Select more cards.`
      );
      return;
    }

    const next = structuredClone(game) as GameState;
    const p = next.players[0];
    const active = p.inFoot ? p.foot : p.hand;
    const selectedSet = new Set(selectedIds);
    const remainingCount = active.length - selectedSet.size;

    // Apply melds temporarily to check Canasta completion if emptying Foot
    for (const nm of analysis.newMelds) {
      next.teamMelds.team1.push({
        id: `meld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        rank: nm.rank,
        cards: nm.cards,
      });
    }
    for (const ext of analysis.extensions) {
      const target = next.teamMelds.team1.find((m) => m.id === ext.meldId);
      if (target) target.cards.push(...ext.cards);
    }

    if (p.inFoot && remainingCount === 0 && !canTeamGoOut(next.teamMelds.team1)) {
      showFeedback(
        fr
          ? 'Il vous faut au moins 1 Pure + 1 Impure Canasta pour vider votre Pied !'
          : 'You need at least 1 Pure + 1 Impure Canasta to empty your Foot!'
      );
      return;
    }

    const updatedActive = active.filter((c) => !selectedSet.has(c.id));
    if (p.inFoot) p.foot = updatedActive;
    else p.hand = updatedActive;

    next.teamOpened.team1 = true;

    const madeCanasta = next.teamMelds.team1.some((m) => m.cards.length >= 7) &&
      (analysis.newMelds.some((nm) => nm.cards.length >= 7) ||
        analysis.extensions.some((ext) => {
          const m = next.teamMelds.team1.find((x) => x.id === ext.meldId);
          return m && m.cards.length >= 7;
        }));

    if (madeCanasta) soundFx.playCanasta();
    else soundFx.playMeld();

    // Check Hand -> Foot transition
    if (!p.inFoot && p.hand.length === 0) {
      p.inFoot = true;
      p.bonusEarned = true;
      soundFx.playCanasta();
      next.lastActionText = `You melded ${selectedCards.length} cards and picked up your Foot (+100 Bonus)!`;
      next.lastActionTextFr = `Étalement réussi ! Vous ramassez votre Pied (+100 Bonus) !`;
      showFeedback(fr ? 'Main vidée ! Vous jouez maintenant avec votre Pied (+100) !' : 'Hand empty! Picked up your Foot (+100 Bonus)!');
      setSelectedIds([]);
      setMeldTab('team1');
      setGame(next);
      return;
    }

    // Check Sortie (Foot emptied legally)
    if (p.inFoot && p.foot.length === 0) {
      setSelectedIds([]);
      setGame(
        finalizeRound(
          next,
          p,
          'You melded your last cards and went out (Sortie)!',
          'Vous avez étalé vos dernières cartes — SORTIE !'
        )
      );
      return;
    }

    next.lastActionText = `You melded ${selectedCards.length} cards (${analysis.totalPoints} pts).`;
    next.lastActionTextFr = `Vous avez étalé ${selectedCards.length} cartes (${analysis.totalPoints} pts).`;
    setSelectedIds([]);
    setMeldTab('team1');
    setGame(next);
  };

  // Human Extend Existing Meld by Tapping the Meld Card
  const handleExtendMeld = (meldId: string) => {
    if (!game || !isHumanTurn || game.turnPhase !== 'PLAY') return;
    if (!game.teamOpened.team1 || selectedCards.length === 0) return;

    const targetMeld = game.teamMelds.team1.find((m) => m.id === meldId);
    if (!targetMeld || !canAddCardsToMeld(selectedCards, targetMeld)) return;

    const next = structuredClone(game) as GameState;
    const p = next.players[0];
    const active = p.inFoot ? p.foot : p.hand;
    const selectedSet = new Set(selectedIds);
    const remainingCount = active.length - selectedSet.size;

    const nextTarget = next.teamMelds.team1.find((m) => m.id === meldId)!;
    const wasBelowSeven = nextTarget.cards.length < 7;
    nextTarget.cards.push(...selectedCards);

    if (p.inFoot && remainingCount === 0 && !canTeamGoOut(next.teamMelds.team1)) {
      showFeedback(
        fr
          ? 'Il vous faut 1 Pure + 1 Impure Canasta avant de vider votre Pied !'
          : 'Need 1 Pure + 1 Impure Canasta before emptying your Foot!'
      );
      return;
    }

    const updatedActive = active.filter((c) => !selectedSet.has(c.id));
    if (p.inFoot) p.foot = updatedActive;
    else p.hand = updatedActive;

    if (wasBelowSeven && nextTarget.cards.length >= 7) {
      soundFx.playCanasta();
    } else {
      soundFx.playMeld();
    }

    if (!p.inFoot && p.hand.length === 0) {
      p.inFoot = true;
      p.bonusEarned = true;
      soundFx.playCanasta();
      showFeedback(fr ? 'Main vidée ! Vous prenez votre Pied (+100) !' : 'Hand empty! Picked up your Foot (+100 Bonus)!');
      next.lastActionText = `Added to ${targetMeld.rank}s and picked up your Foot (+100)!`;
      next.lastActionTextFr = `Ajouté aux ${targetMeld.rank} et ramassé votre Pied (+100) !`;
      setSelectedIds([]);
      setGame(next);
      return;
    }

    if (p.inFoot && p.foot.length === 0) {
      setSelectedIds([]);
      setGame(finalizeRound(next, p, 'You completed your Foot — Sortie!', 'Pied vidé — SORTIE !'));
      return;
    }

    next.lastActionText = `Added ${selectedCards.length} card(s) to ${targetMeld.rank}s.`;
    next.lastActionTextFr = `Ajouté ${selectedCards.length} carte(s) aux ${targetMeld.rank}.`;
    setSelectedIds([]);
    setGame(next);
  };

  // Human Discard 1 Card
  const handleDiscardSelected = () => {
    if (!game || !isHumanTurn || game.turnPhase !== 'PLAY') return;
    if (selectedCards.length !== 1) {
      showFeedback(fr ? 'Sélectionnez exactement 1 carte à défausser.' : 'Select exactly 1 card to discard.');
      return;
    }

    const card = selectedCards[0];
    const next = structuredClone(game) as GameState;
    const p = next.players[0];
    const active = p.inFoot ? p.foot : p.hand;
    const remaining = active.filter((c) => c.id !== card.id);

    if (p.inFoot && remaining.length === 0 && !canTeamGoOut(next.teamMelds.team1)) {
      showFeedback(
        fr
          ? 'Impossible de sortir : votre équipe doit avoir 1 Pure + 1 Impure Canasta.'
          : 'Cannot go out yet: team needs 1 Pure + 1 Impure Canasta.'
      );
      return;
    }

    soundFx.playTap();
    if (p.inFoot) p.foot = remaining;
    else p.hand = remaining;

    next.discardPile.push(card);
    next.pileBlocked = isThreeCard(card);

    if (!p.inFoot && p.hand.length === 0) {
      p.inFoot = true;
      p.bonusEarned = true;
      soundFx.playCanasta();
      showFeedback(fr ? 'Dernière carte défaussée — vous ramassez votre Pied (+100) !' : 'Discarded last Hand card — picked up your Foot (+100)!');
    } else if (p.inFoot && p.foot.length === 0) {
      setSelectedIds([]);
      soundFx.playCanasta();
      setGame(finalizeRound(next, p, `You discarded ${card.rank} and went out (Sortie)!`, `Vous avez défaussé ${card.rank} — SORTIE !`));
      return;
    }

    next.currentPlayerIndex = 1;
    next.turnPhase = 'DRAW';
    next.lastActionText = `You discarded ${card.rank}.`;
    next.lastActionTextFr = `Vous avez défaussé ${card.rank}.`;
    setSelectedIds([]);
    setGame(next);
  };

  const handleNextRound = () => {
    if (!game) return;
    soundFx.playMeld();
    setSelectedIds([]);
    setMeldTab('team1');
    const nextRoundNum = game.roundNumber + 1;
    setGame(createInitialRoundState(nextRoundNum, game.teamScores, game.roundHistory, nextRoundNum - 1));
  };

  /* ---------------- TITLE SCREEN ---------------- */
  if (!game || game.status === 'TITLE_MENU') {
    return (
      <div className="min-h-[100dvh] felt-table flex flex-col items-center justify-between px-4 py-6 sm:py-10">
        {/* Top utility row */}
        <OfflineBadge lang={lang} />
        <div className="w-full max-w-4xl flex items-center justify-between gap-2">
          <div className="text-xs font-bold tracking-wide text-emerald-200/80">
            Rimouski Rules · 4 {fr ? 'Manches' : 'Rounds'}
          </div>
          <div className="flex items-center gap-2">
            <PWAInstallButton lang={lang} />
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'fr' : 'en'))}
              className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'en' ? 'FR' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              {t.rulesBtn}
            </button>
          </div>
        </div>

        {/* Center Hero */}
        <main className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto py-8">
          <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
            {/* Decorative Fanned Trio SVG/Card Preview */}
            <div className="inline-flex items-center justify-center lg:justify-start mb-1">
              <div className="relative flex items-center">
                <div className="w-12 h-16 rounded-lg bg-[#FCFBF7] border border-slate-300 shadow-lg -rotate-12 flex flex-col items-start p-1.5 text-red-600 font-bold">
                  <span className="text-sm leading-none">A</span>
                  <span className="text-xs leading-none">♥</span>
                </div>
                <div className="w-12 h-16 rounded-lg bg-amber-50 border border-amber-300 shadow-xl -ml-4 z-10 flex flex-col items-center justify-center text-amber-700 font-bold">
                  <span className="text-xl">🃏</span>
                </div>
                <div className="w-12 h-16 rounded-lg bg-[#FCFBF7] border border-slate-300 shadow-lg -ml-4 rotate-12 flex flex-col items-start p-1.5 text-slate-900 font-bold">
                  <span className="text-sm leading-none">K</span>
                  <span className="text-xs leading-none">♠</span>
                </div>
              </div>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight text-balance">
              {t.title}
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/85 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              {fr
                ? 'Jouez une vraie partie de Canasta Hand & Foot optimisée pour iPhone, fidèle au barème de votre feuille de pointage : seuils dynamiques (50 à 190 pts), Canastas Pures/Impures, Classique et bonus Pied.'
                : 'Play a complete 2v2 Hand & Foot Canasta match built for iPhone thumb control, powered by every rule from your scoring sheet: 50–190 opening thresholds, Pure & Impure Canastas, Classique, and per-player Foot bonuses.'}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-2">
              <button
                type="button"
                onClick={startNewMatch}
                className="min-h-[50px] px-6 rounded-xl bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] text-slate-950 font-extrabold text-base flex items-center justify-center gap-2 shadow-xl shadow-black/30 transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                {t.startGame}
              </button>

              {savedGame && (
                <button
                  type="button"
                  onClick={resumeSavedMatch}
                  className="min-h-[50px] px-5 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-amber-400/50 text-amber-300 font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {t.resumeGame} ({t.roundLabel} {savedGame.roundNumber}/4)
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Rules Snapshot & Local Stats */}
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-2xl bg-slate-950/65 border border-white/10 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-amber-300">
                  {fr ? 'Barème Officiel Intégré' : 'Built-In Rimouski Rules'}
                </h2>
                <span className="text-xs font-mono-num text-emerald-300 font-bold">10,000 pts</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
                <div className="p-2.5 rounded-xl bg-white/5">
                  <div className="text-slate-400 font-sans">Pure Canasta</div>
                  <div className="text-base font-bold text-emerald-300">+500 pts</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5">
                  <div className="text-slate-400 font-sans">Impure Canasta</div>
                  <div className="text-base font-bold text-amber-300">+300 pts</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5">
                  <div className="text-slate-400 font-sans">Classique</div>
                  <div className="text-base font-bold text-sky-300">2,500 pts</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5">
                  <div className="text-slate-400 font-sans">3&apos;s Penalty</div>
                  <div className="text-base font-bold text-rose-400">-100 pts</div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-300 font-mono-num">
                <span className="font-sans text-slate-400">{t.statsLabel}</span>
                <span>
                  {stats.gamesWon}/{stats.gamesPlayed} {t.gamesWon} · {t.bestScore}: {stats.bestScore.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </main>

        <footer className="w-full max-w-4xl text-center text-xs text-emerald-200/60">
          {fr
            ? 'Astuce iPhone : Dans Safari, touchez Partager → Sur l’écran d’accueil pour jouer en plein écran.'
            : 'iPhone tip: Tap Share → Add to Home Screen in Safari for full-screen native-style play.'}
        </footer>

        <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} lang={lang} />
      </div>
    );
  }

  /* ---------------- ACTIVE PLAY TABLE ---------------- */
  const team1Canastas = getTeamCanastaCounts(game.teamMelds.team1);
  const team2Canastas = getTeamCanastaCounts(game.teamMelds.team2);
  const team1Threshold = getOpeningThreshold(game.teamScores.team1);
  const team2Threshold = getOpeningThreshold(game.teamScores.team2);
  const topDiscard = game.discardPile[game.discardPile.length - 1];
  const currentPlayer = game.players[game.currentPlayerIndex];
  const activeMelds = meldTab === 'team1' ? game.teamMelds.team1 : game.teamMelds.team2;
  const team1ReadyToGoOut = canTeamGoOut(game.teamMelds.team1);

  const canGoOutByDiscard =
    isHumanTurn &&
    game.turnPhase === 'PLAY' &&
    humanPlayer?.inFoot &&
    humanActiveCards.length === 1 &&
    selectedCards.length === 1 &&
    team1ReadyToGoOut;

  const canMeldNow =
    isHumanTurn &&
    game.turnPhase === 'PLAY' &&
    Boolean(meldAnalysis?.valid) &&
    (game.teamOpened.team1 || (meldAnalysis?.totalPoints ?? 0) >= team1Threshold);

  return (
    <div className="h-[100dvh] felt-table flex flex-col overflow-hidden select-none">
      <OfflineBadge lang={lang} />
      {/* Compact Sticky-Feel Top HUD (~52px, well within 15% mobile cap) */}
      <header className="shrink-0 bg-slate-950/85 backdrop-blur-md border-b border-white/10 px-3 pt-[max(0.45rem,env(safe-area-inset-top))] pb-2">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setGame((g) => (g ? { ...g, status: 'TITLE_MENU' } : null))}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
              aria-label="Menu"
            >
              <LogOut className="w-4 h-4 rotate-180" />
            </button>
            <div className="text-xs font-mono-num leading-tight">
              <div className="font-bold text-amber-300">
                {t.roundLabel} {game.roundNumber}/4
              </div>
              <div className="text-[11px] text-slate-400">{t.targetLabel}</div>
            </div>
          </div>

          {/* Live Score Comparison */}
          <div className="flex items-center gap-2 sm:gap-3 font-mono-num text-xs sm:text-sm">
            <div className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-200">
              <span className="font-sans text-[10px] text-sky-300 mr-1">{fr ? 'Nous' : 'Us'}</span>
              <strong className="font-extrabold text-white">{game.teamScores.team1.toLocaleString()}</strong>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-pink-500/15 border border-pink-400/30 text-pink-200">
              <span className="font-sans text-[10px] text-pink-300 mr-1">{fr ? 'Eux' : 'Them'}</span>
              <strong className="font-extrabold text-white">{game.teamScores.team2.toLocaleString()}</strong>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'fr' : 'en'))}
              className="min-h-[40px] px-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
              aria-label="Sound"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/15 text-amber-300 cursor-pointer"
              aria-label={t.rulesBtn}
            >
              <BookOpen className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Playable Arena (Flex-1 Scrollable if needed on small screens) */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5">
        <div className="max-w-5xl mx-auto flex flex-col gap-2.5 h-full">
          {/* Other 3 Players Strip */}
          <div className="grid grid-cols-3 gap-2">
            {[game.players[3], game.players[2], game.players[1]].map((pl) => {
              const isActive = game.players[game.currentPlayerIndex]?.id === pl.id;
              const isPartner = pl.teamId === 'team1';
              const count = getActivePile(pl).length;
              return (
                <div
                  key={pl.id}
                  className={`rounded-xl px-2.5 py-1.5 border transition-colors ${
                    isActive
                      ? 'bg-amber-500/20 border-amber-400 text-white'
                      : 'bg-slate-950/50 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-bold">
                    <span className={`truncate ${isPartner ? 'text-sky-300' : 'text-pink-300'}`}>
                      {pl.name}
                    </span>
                    {pl.bonusEarned && (
                      <span className="text-[10px] font-mono-num text-amber-300 shrink-0">+100</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400 mt-0.5">
                    <span>{pl.inFoot ? t.footLabel : t.handLabel}</span>
                    <span className="font-bold text-slate-200">{count}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center Table: Stock / Discard + Opening & Canasta Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
            <div className="lg:col-span-5 rounded-2xl bg-slate-950/45 border border-white/10 p-3 flex items-center justify-between gap-3">
              {/* Stock Pile */}
              <button
                type="button"
                onClick={handleDrawTwo}
                disabled={!isHumanTurn || game.turnPhase !== 'DRAW'}
                className={`flex items-center gap-3 p-2 rounded-xl border transition-all text-left flex-1 min-h-[76px] ${
                  isHumanTurn && game.turnPhase === 'DRAW'
                    ? 'bg-emerald-900/60 border-emerald-400/70 ring-2 ring-emerald-400/40 active:scale-95 cursor-pointer'
                    : 'bg-slate-900/60 border-white/10 opacity-80 cursor-default'
                }`}
              >
                <div className="w-11 h-[62px] rounded-lg bg-gradient-to-br from-sky-800 to-slate-900 border-2 border-slate-200/80 shadow-md flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5 text-sky-200" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white">{t.stock}</div>
                  <div className="text-xs font-mono-num text-emerald-300 font-bold">
                    {game.stock.length}
                  </div>
                  {isHumanTurn && game.turnPhase === 'DRAW' && (
                    <div className="text-[10px] font-bold text-emerald-200 mt-0.5">+2</div>
                  )}
                </div>
              </button>

              {/* Discard Pile */}
              <button
                type="button"
                onClick={handleTakePile}
                disabled={!isHumanTurn || game.turnPhase !== 'DRAW' || !pickupCheck.allowed}
                className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all text-left flex-1 min-h-[76px] ${
                  isHumanTurn && game.turnPhase === 'DRAW' && pickupCheck.allowed
                    ? 'bg-amber-900/50 border-amber-400 ring-2 ring-amber-400/50 active:scale-95 cursor-pointer'
                    : 'bg-slate-900/60 border-white/10 cursor-default'
                }`}
              >
                {topDiscard ? (
                  <PlayingCard card={topDiscard} size="sm" />
                ) : (
                  <div className="w-10 h-14 rounded-lg border border-dashed border-slate-600 flex items-center justify-center text-[10px] text-slate-500">
                    0
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">{t.discard}</div>
                  <div className="text-xs font-mono-num text-amber-300 font-bold">
                    {game.discardPile.length}
                  </div>
                  {game.pileBlocked && (
                    <div className="text-[10px] font-bold text-rose-400 truncate">{t.blocked}</div>
                  )}
                </div>
              </button>
            </div>

            {/* Melds & Threshold Status Panel */}
            <div className="lg:col-span-7 rounded-2xl bg-slate-950/45 border border-white/10 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                {/* Segmented Team Melds Switcher */}
                <div className="flex items-center gap-1 p-1 bg-slate-900/90 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => setMeldTab('team1')}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      meldTab === 'team1'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.yourMelds} ({game.teamMelds.team1.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMeldTab('team2')}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      meldTab === 'team2'
                        ? 'bg-pink-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.oppMelds} ({game.teamMelds.team2.length})
                  </button>
                </div>

                {/* Threshold & Sortie Readiness */}
                <div className="text-right text-[11px] font-mono-num leading-tight">
                  {meldTab === 'team1' ? (
                    <>
                      <div className={game.teamOpened.team1 ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                        {game.teamOpened.team1
                          ? `${t.opened} ✓`
                          : `${t.threshold}: ${team1Threshold} pts`}
                      </div>
                      <div className={team1ReadyToGoOut ? 'text-emerald-300' : 'text-slate-400'}>
                        P:{team1Canastas.pure}/1 · I:{team1Canastas.impure}/1
                      </div>
                    </>
                  ) : (
                    <>
                      <div className={game.teamOpened.team2 ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                        {game.teamOpened.team2
                          ? `${t.opened} ✓`
                          : `${t.threshold}: ${team2Threshold} pts`}
                      </div>
                      <div className="text-slate-400">
                        P:{team2Canastas.pure} · I:{team2Canastas.impure}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Melds Grid */}
              {activeMelds.length === 0 ? (
                <div className="flex-1 min-h-[68px] flex items-center justify-center text-xs text-slate-400 border border-dashed border-white/10 rounded-xl px-3 text-center">
                  {meldTab === 'team1'
                    ? game.teamOpened.team1
                      ? fr ? 'Aucun étalement.' : 'No melds yet.'
                      : fr
                        ? `Descendez avec au moins ${team1Threshold} pts.`
                        : `Open by melding ${team1Threshold}+ pts.`
                    : fr
                      ? 'Aucun étalement adverse.'
                      : 'Opponents have not melded yet.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[168px] overflow-y-auto pr-0.5">
                  {activeMelds.map((meld: Meld) => {
                    const extendAllowed =
                      meldTab === 'team1' &&
                      isHumanTurn &&
                      game.turnPhase === 'PLAY' &&
                      game.teamOpened.team1 &&
                      selectedCards.length > 0 &&
                      canAddCardsToMeld(selectedCards, meld);

                    return (
                      <MeldGroup
                        key={meld.id}
                        meld={meld}
                        canExtend={extendAllowed}
                        onExtend={handleExtendMeld}
                        lang={lang}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Live Turn & Action Narration */}
          <div className="rounded-xl bg-slate-950/60 border border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-200 truncate">
              {feedbackMsg ? (
                <span className="text-amber-300 font-bold">{feedbackMsg}</span>
              ) : isHumanTurn ? (
                <span className="text-emerald-300 font-bold">
                  {game.turnPhase === 'DRAW' ? t.yourTurnDraw : t.yourTurnPlay}
                </span>
              ) : (
                <span className="text-slate-300">
                  <strong className="text-amber-300">{currentPlayer?.name}</strong> {t.waitingFor}
                  {' · '}
                  <span className="text-slate-400">
                    {fr ? game.lastActionTextFr : game.lastActionText}
                  </span>
                </span>
              )}
            </span>

            {humanPlayer?.inFoot && (
              <span
                className={`text-[11px] font-mono-num font-bold shrink-0 ${
                  team1ReadyToGoOut ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {team1ReadyToGoOut ? t.readyToGoOut : t.needCanastas}
              </span>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Natural Thumb Zone: Your Hand / Foot + Action Bar */}
      <section className="shrink-0 bg-slate-950/92 backdrop-blur-md border-t border-white/15 px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        <div className="max-w-5xl mx-auto space-y-2">
          {/* Hand Header Controls */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-mono-num">
              <span className="font-bold text-white">
                {humanPlayer?.inFoot ? t.footLabel : t.handLabel} ({humanActiveCards.length})
              </span>
              {humanPlayer?.bonusEarned && (
                <span className="text-amber-300 font-bold">+100 Bonus</span>
              )}
              {selectedCards.length > 0 && (
                <span className="text-emerald-300 font-bold">
                  · {selectedCards.length} ({selectedPoints} pts)
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  {t.clearSel}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSortMode((m) => (m === 'rank' ? 'suit' : 'rank'))}
                className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-sky-300" />
                {sortMode === 'rank' ? t.sortRank : t.sortSuit}
              </button>
            </div>
          </div>

          {/* Fanned / Overlapping Touch Card Row */}
          <div className="flex items-end overflow-x-auto no-scrollbar pt-4 pb-1 px-1 min-h-[104px] sm:min-h-[114px]">
            {humanActiveCards.map((card, index) => (
              <PlayingCard
                key={card.id}
                card={card}
                overlap={index > 0}
                selected={selectedIds.includes(card.id)}
                onClick={() => toggleCardSelect(card.id)}
                size="lg"
              />
            ))}
          </div>

          {/* Thumb Action Bar (>= 48px primary touch targets) */}
          <div className="grid grid-cols-2 gap-2.5">
            {!isHumanTurn ? (
              <div className="col-span-2 min-h-[48px] rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center text-xs font-bold text-slate-400">
                {currentPlayer?.name} {t.waitingFor}
              </div>
            ) : game.turnPhase === 'DRAW' ? (
              <>
                <button
                  type="button"
                  onClick={handleDrawTwo}
                  className="min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {t.drawTwo}
                </button>
                <button
                  type="button"
                  onClick={handleTakePile}
                  disabled={!pickupCheck.allowed}
                  className={`min-h-[48px] rounded-xl font-extrabold text-sm flex items-center justify-center gap-1.5 transition-all ${
                    pickupCheck.allowed
                      ? 'bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 cursor-pointer'
                      : 'bg-slate-800/80 text-slate-500 border border-white/5 cursor-not-allowed'
                  }`}
                >
                  {t.takePile} ({game.discardPile.length})
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleMeldSelected}
                  disabled={selectedCards.length < 3}
                  className={`min-h-[48px] rounded-xl font-extrabold text-sm flex items-center justify-center gap-1.5 transition-all ${
                    canMeldNow
                      ? 'bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 cursor-pointer'
                      : selectedCards.length >= 3
                        ? 'bg-sky-500/80 hover:bg-sky-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800/80 text-slate-500 border border-white/5 cursor-not-allowed'
                  }`}
                >
                  {t.meldBtn} {selectedCards.length > 0 ? `(${selectedPoints})` : ''}
                </button>

                <button
                  type="button"
                  onClick={handleDiscardSelected}
                  disabled={selectedCards.length !== 1}
                  className={`min-h-[48px] rounded-xl font-extrabold text-sm flex items-center justify-center gap-1.5 transition-all ${
                    canGoOutByDiscard
                      ? 'bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 cursor-pointer'
                      : selectedCards.length === 1
                        ? 'bg-slate-100 hover:bg-white active:scale-[0.98] text-slate-950 cursor-pointer'
                        : 'bg-slate-800/80 text-slate-500 border border-white/5 cursor-not-allowed'
                  }`}
                >
                  {canGoOutByDiscard ? (
                    <>
                      <Trophy className="w-4 h-4" />
                      {t.goOutBtn}
                    </>
                  ) : (
                    t.discardBtn
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} lang={lang} />

      {(game.status === 'ROUND_SUMMARY' || game.status === 'GAME_OVER') &&
        game.roundHistory.length > 0 && (
          <RoundSummaryModal
            isGameOver={game.status === 'GAME_OVER'}
            roundRecord={game.roundHistory[game.roundHistory.length - 1]}
            team1Score={game.teamScores.team1}
            team2Score={game.teamScores.team2}
            onNextRound={handleNextRound}
            onPlayAgain={startNewMatch}
            lang={lang}
          />
        )}
    </div>
  );
}
