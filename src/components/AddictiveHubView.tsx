import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  Crosshair,
  Flame,
  Gift,
  Layers,
  Package,
  Radar,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  CrateDropResult,
  DABO_SYMBOLS,
  DaboSpinResult,
  DaboSymbol,
  getBountyProgress,
  getStreakMultiplier,
} from '../game/addictiveSystems';
import { sfx } from '../game/audio';
import { RESOURCES } from '../game/data';
import { GameState, ResourceId } from '../game/types';

interface AddictiveHubViewProps {
  state: GameState;
  lastCrateDrop: CrateDropResult | null;
  lastDaboResult: DaboSpinResult | null;
  onStartDive: (payMode: 'energy' | 'credits') => void;
  onBreachCell: (index: number) => void;
  onUseScanner: () => void;
  onCashOutDive: () => void;
  onClearDive: () => void;
  onSpinDabo: (wager: number) => void;
  onResolveVoid21: (wager: number, outcome: 'blackjack' | 'win' | 'push' | 'lose', doubled: boolean) => void;
  onClaimBounty: (bountyId: string) => void;
  onOpenCrate: () => void;
  onForgeRelic: () => void;
}

// Moteur de cartes local pour Vide-21 (Blackjack de la base spatiale)
interface Card {
  rank: string;
  suit: '♠' | '♥' | '♦' | '♣';
  value: number;
}

const SUITS: Card['suit'][] = ['♠', '♥', '♦', '♣'];
const RANKS_DECK: { rank: string; value: number }[] = [
  { rank: 'A', value: 11 },
  { rank: '2', value: 2 },
  { rank: '3', value: 3 },
  { rank: '4', value: 4 },
  { rank: '5', value: 5 },
  { rank: '6', value: 6 },
  { rank: '7', value: 7 },
  { rank: '8', value: 8 },
  { rank: '9', value: 9 },
  { rank: '10', value: 10 },
  { rank: 'V', value: 10 },
  { rank: 'D', value: 10 },
  { rank: 'R', value: 10 },
];

function createShuffledShoe(): Card[] {
  const deck: Card[] = [];
  for (let copy = 0; copy < 2; copy++) {
    for (const suit of SUITS) {
      for (const r of RANKS_DECK) {
        deck.push({ rank: r.rank, suit, value: r.value });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function handTotal(cards: Card[]): number {
  let total = cards.reduce((sum, c) => sum + c.value, 0);
  let aces = cards.filter((c) => c.rank === 'A').length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function PlayingCardTile({ card, hidden }: { card?: Card; hidden?: boolean }) {
  if (hidden || !card) {
    return (
      <div className="w-14 h-20 rounded-lg border border-[#38BDF8]/40 bg-[#142038] flex items-center justify-center shadow-sm">
        <span className="font-mono text-sm font-bold text-[#38BDF8]">★</span>
      </div>
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div className="w-14 h-20 rounded-lg border border-[#334155] bg-[#F8FAFC] p-1.5 flex flex-col justify-between shadow-sm transition-transform duration-150">
      <span className={`font-mono text-xs font-bold leading-none ${isRed ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>
        {card.rank}
      </span>
      <span className={`text-xl text-center leading-none ${isRed ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>
        {card.suit}
      </span>
      <span className={`font-mono text-xs font-bold leading-none self-end ${isRed ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>
        {card.rank}
      </span>
    </div>
  );
}

const WAGER_OPTIONS = [100, 250, 500, 1500];

export function AddictiveHubView({
  state,
  lastCrateDrop,
  lastDaboResult,
  onStartDive,
  onBreachCell,
  onUseScanner,
  onCashOutDive,
  onClearDive,
  onSpinDabo,
  onResolveVoid21,
  onClaimBounty,
  onOpenCrate,
  onForgeRelic,
}: AddictiveHubViewProps) {
  const [subMode, setSubMode] = useState<'salvage' | 'cantina' | 'bounties'>('salvage');

  // État d’animation local de la roue Dabo quantique
  const [daboWager, setDaboWager] = useState<number>(250);
  const [spinning, setSpinning] = useState(false);
  const [displayReels, setDisplayReels] = useState<[DaboSymbol, DaboSymbol, DaboSymbol]>([
    DABO_SYMBOLS[0],
    DABO_SYMBOLS[2],
    DABO_SYMBOLS[3],
  ]);

  // État local de la table Vide-21
  const [v21Wager, setV21Wager] = useState<number>(250);
  const [shoe, setShoe] = useState<Card[]>(() => createShuffledShoe());
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [v21Phase, setV21Phase] = useState<'idle' | 'player' | 'dealer' | 'done'>('idle');
  const [v21Doubled, setV21Doubled] = useState(false);
  const [v21ResultText, setV21ResultText] = useState<string>('');

  const add = state.addictive;
  const dive = add.activeDive;
  const completedBountiesCount = add.activeBounties.filter((b) => getBountyProgress(state, b).complete).length;

  useEffect(() => {
    if (lastDaboResult && !spinning) {
      setDisplayReels(lastDaboResult.reels);
    }
  }, [lastDaboResult, spinning]);

  // Tirage automatique du croupier pour Vide-21
  useEffect(() => {
    if (v21Phase !== 'dealer') return;
    const dTotal = handTotal(dealerHand);
    const pTotal = handTotal(playerHand);

    const timer = window.setTimeout(() => {
      if (dTotal < 17) {
        const nextShoe = shoe.length < 10 ? createShuffledShoe() : [...shoe];
        const card = nextShoe.pop()!;
        setShoe(nextShoe);
        setDealerHand((prev) => [...prev, card]);
        sfx.playTick();
      } else {
        let outcome: 'win' | 'push' | 'lose' = 'lose';
        if (dTotal > 21 || pTotal > dTotal) {
          outcome = 'win';
          setV21ResultText(`Victoire ! Votre ${pTotal} bat le ${dTotal} du croupier${dTotal > 21 ? ' (sauté)' : ''}.`);
        } else if (pTotal === dTotal) {
          outcome = 'push';
          setV21ResultText(`Égalité à ${pTotal} — mise remboursée.`);
        } else {
          outcome = 'lose';
          setV21ResultText(`Le croupier reste à ${dTotal} contre votre ${pTotal}.`);
        }
        setV21Phase('done');
        onResolveVoid21(v21Wager, outcome, v21Doubled);
      }
    }, 420);

    return () => window.clearTimeout(timer);
  }, [v21Phase, dealerHand, playerHand, shoe, v21Wager, v21Doubled, onResolveVoid21]);

  const handleTriggerDaboSpin = () => {
    if (spinning || state.officer.credits < daboWager) return;
    setSpinning(true);
    sfx.playTick();
    let ticks = 0;
    const interval = window.setInterval(() => {
      ticks += 1;
      setDisplayReels([
        DABO_SYMBOLS[Math.floor(Math.random() * DABO_SYMBOLS.length)],
        DABO_SYMBOLS[Math.floor(Math.random() * DABO_SYMBOLS.length)],
        DABO_SYMBOLS[Math.floor(Math.random() * DABO_SYMBOLS.length)],
      ]);
      if (ticks >= 5) {
        window.clearInterval(interval);
        setSpinning(false);
        onSpinDabo(daboWager);
      }
    }, 55);
  };

  const handleDealVoid21 = () => {
    if (state.officer.credits < v21Wager) return;
    const nextShoe = shoe.length < 15 ? createShuffledShoe() : [...shoe];
    const p1 = nextShoe.pop()!;
    const d1 = nextShoe.pop()!;
    const p2 = nextShoe.pop()!;
    const d2 = nextShoe.pop()!;
    const pHand = [p1, p2];
    const dHand = [d1, d2];
    setShoe(nextShoe);
    setPlayerHand(pHand);
    setDealerHand(dHand);
    setV21Doubled(false);
    sfx.playTick();

    if (handTotal(pHand) === 21) {
      setV21Phase('done');
      setV21ResultText('VIDE-21 NATUREL ! Payé 1,5× + bonus de série !');
      onResolveVoid21(v21Wager, 'blackjack', false);
    } else {
      setV21Phase('player');
      setV21ResultText('');
    }
  };

  const handleHitVoid21 = () => {
    if (v21Phase !== 'player') return;
    const nextShoe = shoe.length < 10 ? createShuffledShoe() : [...shoe];
    const card = nextShoe.pop()!;
    const nextHand = [...playerHand, card];
    setShoe(nextShoe);
    setPlayerHand(nextHand);
    sfx.playTick();
    const total = handTotal(nextHand);
    if (total > 21) {
      setV21Phase('done');
      setV21ResultText(`Dépassé à ${total} ! Le croupier du Syndicat ramasse la mise.`);
      onResolveVoid21(v21Wager, 'lose', v21Doubled);
    } else if (total === 21) {
      setV21Phase('dealer');
    }
  };

  const handleDoubleVoid21 = () => {
    if (v21Phase !== 'player' || playerHand.length !== 2 || state.officer.credits < v21Wager * 2) return;
    const nextShoe = shoe.length < 10 ? createShuffledShoe() : [...shoe];
    const card = nextShoe.pop()!;
    const nextHand = [...playerHand, card];
    setShoe(nextShoe);
    setPlayerHand(nextHand);
    setV21Doubled(true);
    sfx.playTick();
    const total = handTotal(nextHand);
    if (total > 21) {
      setV21Phase('done');
      setV21ResultText(`Doublé et dépassé à ${total} !`);
      onResolveVoid21(v21Wager, 'lose', true);
    } else {
      setV21Phase('dealer');
    }
  };

  const potentialBankCredits = dive ? Math.round(dive.accumulatedCredits * dive.multiplier) : 0;
  const streakMult = getStreakMultiplier(add.bountyStreak);
  const cantinaStreakBonusPct = Math.min(4, add.cantinaStreak) * 15;

  return (
    <div className="space-y-5">
      {/* Sélecteur de sous-hub + bandeau de télémétrie */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#121826] border border-[#243047]">
          <button
            type="button"
            onClick={() => setSubMode('salvage')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subMode === 'salvage' ? 'bg-[#182133] text-[#38BDF8]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            Plongée sur épave
          </button>
          <button
            type="button"
            onClick={() => setSubMode('cantina')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subMode === 'cantina' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Cantina de la Promenade
          </button>
          <button
            type="button"
            onClick={() => setSubMode('bounties')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subMode === 'bounties' ? 'bg-[#182133] text-[#34D399]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            Primes &amp; Caisses
            {completedBountiesCount + add.cratesReady > 0
              ? ` (${completedBountiesCount + add.cratesReady})`
              : ''}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-[#94A3B8]">
          <span>
            Crédits : <strong className="text-[#E5A93B]">{state.officer.credits.toLocaleString('fr-FR')} CR</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Éclats : <strong className="text-[#A78BFA]">{add.precursorShards}/3</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Caisses : <strong className="text-[#34D399]">{add.cratesReady}</strong>
          </span>
        </div>
      </div>

      {/* 1. PLONGÉE SUR ÉPAVE — GRILLE 4×4 STOP-OU-ENCORE */}
      {subMode === 'salvage' && (
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#243047] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                <Crosshair className="w-5 h-5 text-[#38BDF8]" />
                {dive ? dive.derelictName : 'Plongée de récupération sur épave spatiale'}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Forcez les compartiments scellés d’épaves à la dérive pour cumuler crédits, minerais rares, multiplicateurs et éclats précurseurs. Évitez les 3 mines à plasma cachées — ou téléportez-vous à tout moment pour sécuriser votre butin !
              </p>
            </div>
            {add.precursorShards >= 3 && (
              <button
                type="button"
                onClick={onForgeRelic}
                className="px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0E17] text-xs font-bold hover:bg-[#C4B5FD] whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Forger une relique précurseur (3 éclats)
              </button>
            )}
          </div>

          {!dive ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-7 space-y-3">
                <p className="text-sm text-[#E6ECF5] leading-relaxed">
                  Chaque épave renferme 16 cloisons pressurisées : 6 coffres de crédits, 4 casiers de minerais rares, 2 multiplicateurs de signal (+0,5× chacun), 1 éclat précurseur et 3 mines à plasma. Votre déflecteur personnel absorbe automatiquement la première explosion — et vos impulsions de capteur désamorcent une mine cachée en toute sécurité.
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-[#94A3B8]">
                  <span>Plongées réussies : <strong className="text-[#F8FAFC]">{add.totalDivesCompleted}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>Éclats précurseurs : <strong className="text-[#A78BFA]">{add.precursorShards}/3</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>Énergie disponible : <strong className="text-[#E5A93B]">{state.officer.energy}/100</strong></span>
                </div>
              </div>
              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-2.5">
                <button
                  type="button"
                  disabled={state.officer.energy < 15}
                  onClick={() => onStartDive('energy')}
                  className="w-full py-3 px-4 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-sm font-bold hover:bg-[#7DD3FC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  Aborder l’épave (-15 Énergie)
                </button>
                <button
                  type="button"
                  disabled={state.officer.credits < 250}
                  onClick={() => onStartDive('credits')}
                  className="w-full py-2.5 px-4 rounded-lg border border-[#243047] bg-[#182133] text-[#E6ECF5] text-xs font-semibold hover:border-[#E5A93B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  Déployer une sonde de récupération (250 CR · 0 Énergie)
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Grille 4x4 interactive */}
              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-4 gap-2.5">
                  {dive.cells.map((cell) => {
                    const isMineHit = cell.revealed && cell.kind === 'mine';
                    const isSafeRevealed = cell.revealed && cell.kind !== 'mine';
                    const isFlagged = Boolean(cell.flaggedMine) && !cell.revealed;

                    let cardClass =
                      'border-[#243047] bg-[#182133] hover:border-[#38BDF8] hover:-translate-y-0.5 text-[#E6ECF5] cursor-pointer';
                    if (isFlagged) {
                      cardClass = 'border-[#E5A93B]/60 bg-[#231D14] text-[#E5A93B] cursor-default';
                    } else if (isMineHit) {
                      cardClass = 'border-[#F87171] bg-[#2B151B] text-[#FCA5A5] cursor-default';
                    } else if (isSafeRevealed) {
                      if (cell.kind === 'shard') {
                        cardClass = 'border-[#A78BFA] bg-[#1F1730] text-[#DDD6FE] cursor-default';
                      } else if (cell.kind === 'multiplier') {
                        cardClass = 'border-[#38BDF8] bg-[#132538] text-[#7DD3FC] cursor-default';
                      } else if (cell.kind === 'ore') {
                        cardClass = 'border-[#34D399]/70 bg-[#122622] text-[#6EE7B7] cursor-default';
                      } else {
                        cardClass = 'border-[#E5A93B]/70 bg-[#241E14] text-[#FDE68A] cursor-default';
                      }
                    }

                    return (
                      <button
                        key={cell.index}
                        type="button"
                        disabled={dive.status !== 'active' || cell.revealed || Boolean(cell.flaggedMine)}
                        onClick={() => onBreachCell(cell.index)}
                        className={`min-h-[78px] rounded-lg border p-2 flex flex-col items-center justify-center gap-1 text-center transition-transform duration-150 ${cardClass}`}
                      >
                        {isFlagged ? (
                          <>
                            <Radar className="w-4 h-4 text-[#E5A93B]" />
                            <span className="text-[11px] font-bold">NEUTRALISÉE</span>
                            <span className="text-[10px] text-[#CBD5E1]">Mine marquée</span>
                          </>
                        ) : !cell.revealed ? (
                          <>
                            <span className="font-mono tabular-nums text-xs font-bold text-[#94A3B8]">
                              #{String(cell.index + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[11px] font-medium text-[#CBD5E1]">Forcer</span>
                          </>
                        ) : cell.kind === 'mine' ? (
                          <>
                            <Skull className="w-4 h-4 text-[#F87171]" />
                            <span className="text-[11px] font-bold">MINE</span>
                          </>
                        ) : cell.kind === 'shard' ? (
                          <>
                            <Sparkles className="w-4 h-4 text-[#A78BFA]" />
                            <span className="text-[11px] font-bold">+1 Éclat</span>
                          </>
                        ) : cell.kind === 'multiplier' ? (
                          <>
                            <Zap className="w-4 h-4 text-[#38BDF8]" />
                            <span className="font-mono text-xs font-bold">+0,5×</span>
                          </>
                        ) : cell.kind === 'ore' ? (
                          <>
                            <Layers className="w-4 h-4 text-[#34D399]" />
                            <span className="font-mono text-[11px] font-bold">
                              +{cell.amount} {cell.label.slice(0, 6)}
                            </span>
                          </>
                        ) : (
                          <>
                            <Coins className="w-4 h-4 text-[#E5A93B]" />
                            <span className="font-mono tabular-nums text-xs font-bold">
                              +{cell.amount} CR
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Ligne de statut tactique en direct */}
                <div
                  className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
                    dive.status === 'busted'
                      ? 'border-[#F87171]/60 bg-[#26141A] text-[#FCA5A5]'
                      : dive.status === 'cashed_out'
                      ? 'border-[#34D399]/60 bg-[#122622] text-[#A7F3D0]'
                      : 'border-[#243047] bg-[#0F1422] text-[#E6ECF5]'
                  }`}
                >
                  {dive.lastMessage}
                </div>
              </div>

              {/* Panneau droit : butin non encaissé & contrôles */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-xl border border-[#243047] bg-[#0F1422] p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#243047] pb-2.5">
                    <span className="text-xs font-semibold text-[#94A3B8]">Butin de récupération actuel</span>
                    <span className="font-mono tabular-nums text-xs text-[#38BDF8]">
                      {dive.roomsCleared}/13 salles sûres
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
                    <div className="p-2.5 rounded-lg border border-[#243047] bg-[#121826]">
                      <p className="text-[#94A3B8]">Crédits à sécuriser</p>
                      <p className="text-lg font-bold text-[#E5A93B] mt-0.5">
                        {potentialBankCredits.toLocaleString('fr-FR')} CR
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg border border-[#243047] bg-[#121826]">
                      <p className="text-[#94A3B8]">Multiplicateur</p>
                      <p className="text-lg font-bold text-[#38BDF8] mt-0.5">
                        ×{dive.multiplier.toFixed(1)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#CBD5E1]">
                    <span className="flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-[#34D399]" />
                      Parades bouclier : <strong className="font-mono text-[#F8FAFC]">{dive.shieldSavesLeft}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1">
                      <Radar className="w-3.5 h-3.5 text-[#E5A93B]" />
                      Impulsions capteur : <strong className="font-mono text-[#F8FAFC]">{dive.scansLeft}</strong>
                    </span>
                  </div>

                  {/* Minerais & éclats accumulés */}
                  <div className="space-y-1 text-xs">
                    <p className="text-[#94A3B8]">Cargaison sécurisée en soute :</p>
                    {Object.keys(dive.accumulatedResources).length === 0 && dive.shardsFound === 0 ? (
                      <p className="text-[#64748B]">Forcez des compartiments pour récupérer des minerais et des éclats.</p>
                    ) : (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[#34D399]">
                        {Object.entries(dive.accumulatedResources).map(([id, qty]) => (
                          <span key={id}>
                            +{qty} {RESOURCES[id as ResourceId].name}
                          </span>
                        ))}
                        {dive.shardsFound > 0 && (
                          <span className="text-[#A78BFA]">+{dive.shardsFound} Éclat précurseur</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Boutons d’action */}
                <div className="space-y-2.5 pt-2 border-t border-[#243047]">
                  {dive.status === 'active' ? (
                    <>
                      <button
                        type="button"
                        disabled={dive.roomsCleared === 0}
                        onClick={onCashOutDive}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#34D399] text-[#0B0E17] text-sm font-bold hover:bg-[#6EE7B7] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                      >
                        Téléportation &amp; encaisser {potentialBankCredits.toLocaleString('fr-FR')} CR
                      </button>
                      <button
                        type="button"
                        disabled={dive.scansLeft <= 0}
                        onClick={onUseScanner}
                        className="w-full py-2 px-4 rounded-lg border border-[#E5A93B]/60 bg-[#1B1813] text-[#E5A93B] text-xs font-semibold hover:bg-[#262015] disabled:opacity-35 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Radar className="w-3.5 h-3.5" />
                        Impulsion capteur — Désamorcer 1 mine ({dive.scansLeft} rest.)
                      </button>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={onClearDive}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-bold hover:bg-[#F0BA52] transition-colors flex items-center justify-center gap-1.5"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Prêt pour la prochaine épave
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 2. CANTINA DE LA PROMENADE — ROUE DABO QUANTIQUE & DUEL DE CARTES VIDE-21 */}
      {subMode === 'cantina' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Roue Dabo quantique */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-[#243047] pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#E5A93B]" />
                    Roue Dabo quantique
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Chaque lancer charge le réacteur Hyper-Fièvre (+20 %). À 100 %, votre prochain tour paie 2× garanti avec des minerais rares en bonus !
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#E5A93B] whitespace-nowrap">
                  Jackpots : {add.totalJackpots}
                </span>
              </div>

              {/* Jauge de fièvre quantique */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className={add.feverMeter >= 100 ? 'text-[#E5A93B] font-bold' : 'text-[#94A3B8]'}>
                    {add.feverMeter >= 100 ? 'HYPER-FIÈVRE PRÊTE (GAIN 2× GARANTI)' : 'Jauge de fièvre quantique'}
                  </span>
                  <span className="text-[#F8FAFC]">{add.feverMeter}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#0B0E17] border border-[#243047] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      add.feverMeter >= 100 ? 'bg-[#E5A93B]' : 'bg-[#38BDF8]'
                    }`}
                    style={{ width: `${Math.min(100, add.feverMeter)}%` }}
                  />
                </div>
              </div>

              {/* 3 rouleaux lumineux */}
              <div className="grid grid-cols-3 gap-3 py-2">
                {displayReels.map((sym, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border py-5 px-2 flex flex-col items-center justify-center gap-1.5 transition-transform duration-150 ${
                      spinning
                        ? 'scale-95 border-[#38BDF8] bg-[#162338]'
                        : add.feverMeter >= 100
                        ? 'border-[#E5A93B] bg-[#1E1A14]'
                        : 'border-[#243047] bg-[#0F1422]'
                    }`}
                  >
                    <span
                      className={`text-3xl leading-none ${
                        sym.id === 'relic'
                          ? 'text-[#A78BFA]'
                          : sym.id === 'crown'
                          ? 'text-[#E5A93B]'
                          : sym.id === 'warp'
                          ? 'text-[#38BDF8]'
                          : sym.id === 'dilithium'
                          ? 'text-[#34D399]'
                          : sym.id === 'skull'
                          ? 'text-[#F87171]'
                          : 'text-[#CBD5E1]'
                      }`}
                    >
                      {sym.glyph}
                    </span>
                    <span className="text-xs font-semibold text-[#F8FAFC]">{sym.label}</span>
                  </div>
                ))}
              </div>

              {lastDaboResult && (
                <div
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
                    lastDaboResult.isJackpot
                      ? 'border-[#E5A93B] bg-[#241E12] text-[#FDE68A]'
                      : lastDaboResult.payout > 0
                      ? 'border-[#34D399]/60 bg-[#122422] text-[#A7F3D0]'
                      : 'border-[#243047] bg-[#0F1422] text-[#94A3B8]'
                  }`}
                >
                  {lastDaboResult.headline}
                  {lastDaboResult.bonusDrop ? ` · Bonus : ${lastDaboResult.bonusDrop}` : ''}
                </div>
              )}

              {/* Barème des gains */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[#94A3B8]">
                <span>◆×3 = 12×</span>
                <span>·</span>
                <span>♛×3 = 7×</span>
                <span>·</span>
                <span>⚡×3 = 5×</span>
                <span>·</span>
                <span>❖×3 = 3,5×</span>
                <span>·</span>
                <span>Paire = 1,4×–2,1×</span>
              </div>
            </div>

            {/* Mise & Bouton de lancer */}
            <div className="space-y-2.5 pt-2 border-t border-[#243047]">
              <div className="flex items-center gap-1.5">
                {WAGER_OPTIONS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setDaboWager(w)}
                    className={`flex-1 py-1.5 rounded-md text-xs font-mono font-semibold transition-colors ${
                      daboWager === w
                        ? 'bg-[#182133] text-[#E5A93B] border border-[#E5A93B]/60'
                        : 'bg-[#0F1422] text-[#94A3B8] border border-[#243047] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {w} CR
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={spinning || state.officer.credits < daboWager}
                onClick={handleTriggerDaboSpin}
                className={`w-full py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  add.feverMeter >= 100
                    ? 'bg-[#E5A93B] text-[#0B0E17] hover:bg-[#F0BA52]'
                    : 'bg-[#38BDF8] text-[#0B0E17] hover:bg-[#7DD3FC]'
                }`}
              >
                {spinning
                  ? 'Rouleaux en rotation...'
                  : add.feverMeter >= 100
                  ? `LANCER LE TOUR HYPER-FIÈVRE (${daboWager} CR)`
                  : `Tourner la roue Dabo (${daboWager} CR)`}
              </button>
            </div>
          </section>

          {/* Duel de cartes Vide-21 */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-[#243047] pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                    Duel de cartes Vide-21
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Battez le croupier du Syndicat à 21. Les victoires consécutives cumulent votre bonus de série jusqu’à +60 % de gains !
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#34D399] whitespace-nowrap">
                  Série : {add.cantinaStreak} (+{cantinaStreakBonusPct} %)
                </span>
              </div>

              {/* Tapis de jeu */}
              <div className="rounded-xl border border-[#1E3A34] bg-[#0D211D] p-4 space-y-4 min-h-[235px] flex flex-col justify-between">
                {/* Main du croupier */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#94A3B8]">
                    <span>Croupier du Syndicat</span>
                    <span>
                      {v21Phase === 'player' && dealerHand.length > 0
                        ? `Carte visible : ${dealerHand[0].value}`
                        : dealerHand.length > 0
                        ? `Total : ${handTotal(dealerHand)}`
                        : 'En attente de donne'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 min-h-[80px] items-center">
                    {dealerHand.length === 0 ? (
                      <span className="text-xs text-[#64748B]">Choisissez votre mise ci-dessous et distribuez les cartes.</span>
                    ) : (
                      dealerHand.map((card, i) => (
                        <PlayingCardTile
                          key={`d-${i}`}
                          card={card}
                          hidden={v21Phase === 'player' && i === 1}
                        />
                      ))
                    )}
                  </div>
                </div>

                {/* Main du joueur */}
                <div className="space-y-1.5 pt-2 border-t border-[#1E3A34]">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#E6ECF5]">
                    <span>Votre main</span>
                    <span className="font-bold text-[#E5A93B]">
                      {playerHand.length > 0 ? `Total : ${handTotal(playerHand)}` : '—'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 min-h-[80px] items-center">
                    {playerHand.map((card, i) => (
                      <PlayingCardTile key={`p-${i}`} card={card} />
                    ))}
                  </div>
                </div>
              </div>

              {v21ResultText && (
                <p className="text-xs font-semibold text-[#E5A93B]">{v21ResultText}</p>
              )}
            </div>

            {/* Contrôles Vide-21 */}
            <div className="space-y-2.5 pt-2 border-t border-[#243047]">
              {(v21Phase === 'idle' || v21Phase === 'done') ? (
                <>
                  <div className="flex items-center gap-1.5">
                    {WAGER_OPTIONS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setV21Wager(w)}
                        className={`flex-1 py-1.5 rounded-md text-xs font-mono font-semibold transition-colors ${
                          v21Wager === w
                            ? 'bg-[#182133] text-[#34D399] border border-[#34D399]/60'
                            : 'bg-[#0F1422] text-[#94A3B8] border border-[#243047] hover:text-[#F8FAFC]'
                        }`}
                      >
                        {w} CR
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={state.officer.credits < v21Wager}
                    onClick={handleDealVoid21}
                    className="w-full py-2.5 rounded-lg bg-[#34D399] text-[#0B0E17] text-sm font-bold hover:bg-[#6EE7B7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    {v21Phase === 'done' ? `Rejouer (${v21Wager} CR)` : `Distribuer (${v21Wager} CR)`}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={v21Phase !== 'player'}
                    onClick={handleHitVoid21}
                    className="py-2.5 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-xs font-bold hover:bg-[#7DD3FC] disabled:opacity-40"
                  >
                    Carte
                  </button>
                  <button
                    type="button"
                    disabled={v21Phase !== 'player'}
                    onClick={() => setV21Phase('dealer')}
                    className="py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-40"
                  >
                    Rester
                  </button>
                  <button
                    type="button"
                    disabled={v21Phase !== 'player' || playerHand.length !== 2 || state.officer.credits < v21Wager * 2}
                    onClick={handleDoubleVoid21}
                    className="py-2.5 rounded-lg border border-[#A78BFA]/70 bg-[#1B152A] text-[#DDD6FE] text-xs font-bold hover:bg-[#251D38] disabled:opacity-35"
                  >
                    Doubler (2×)
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* 3. TABLEAU DES PRIMES, CAISSES DE RAVITAILLEMENT & FORGE D’ÉCLATS */}
      {subMode === 'bounties' && (
        <div className="space-y-5">
          {/* Caisses de ravitaillement + Forge d’éclats */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#34D399]" />
                    Caisses de ravitaillement de la Flotte
                  </h2>
                  <span className="font-mono tabular-nums text-xs font-bold text-[#34D399]">
                    {add.cratesReady} prête{add.cratesReady > 1 ? 's' : ''}
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Toutes les 2 primes réclamées, débloquez une caisse scellée contenant des crédits, des minerais rares, des points de compétence, des éclats précurseurs ou un rare artefact Or Précurseur !
                </p>
                {lastCrateDrop && (
                  <div
                    className={`rounded-lg border px-3.5 py-2.5 text-xs space-y-0.5 ${
                      lastCrateDrop.rarity === 'Precursor Gold'
                        ? 'border-[#E5A93B] bg-[#241E12] text-[#FDE68A]'
                        : lastCrateDrop.rarity === 'Epic'
                        ? 'border-[#A78BFA] bg-[#1E1630] text-[#DDD6FE]'
                        : lastCrateDrop.rarity === 'Rare'
                        ? 'border-[#38BDF8] bg-[#122336] text-[#BAE6FD]'
                        : 'border-[#34D399]/60 bg-[#122422] text-[#A7F3D0]'
                    }`}
                  >
                    <p className="font-bold">{lastCrateDrop.headline}</p>
                    <p className="font-mono tabular-nums">{lastCrateDrop.details}</p>
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={add.cratesReady <= 0}
                onClick={onOpenCrate}
                className="w-full py-2.5 rounded-lg bg-[#34D399] text-[#0B0E17] text-sm font-bold hover:bg-[#6EE7B7] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                {add.cratesReady > 0
                  ? `Ouvrir une caisse (${add.cratesReady} disponible${add.cratesReady > 1 ? 's' : ''})`
                  : 'Réclamez 2 primes pour débloquer la prochaine caisse'}
              </button>
            </section>

            <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#A78BFA]" />
                    Forge d’éclats précurseurs
                  </h2>
                  <span className="font-mono tabular-nums text-xs font-bold text-[#A78BFA]">
                    {add.precursorShards} / 3 éclats
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Récupérez des éclats précurseurs lumineux lors de vos plongées sur épaves et dans les caisses de ravitaillement. Combinez 3 éclats pour synthétiser un artefact précurseur permanent pour votre vaisseau !
                </p>
                <div className="h-2 rounded-full bg-[#0B0E17] border border-[#243047] overflow-hidden">
                  <div
                    className="h-full bg-[#A78BFA] transition-all duration-200"
                    style={{ width: `${Math.min(100, (add.precursorShards / 3) * 100)}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={add.precursorShards < 3}
                onClick={onForgeRelic}
                className="w-full py-2.5 rounded-lg bg-[#A78BFA] text-[#0B0E17] text-sm font-bold hover:bg-[#C4B5FD] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                {add.precursorShards >= 3
                  ? 'Forger une relique précurseur permanente (3 éclats)'
                  : `Encore ${3 - add.precursorShards} éclat${3 - add.precursorShards > 1 ? 's' : ''} nécessaire${3 - add.precursorShards > 1 ? 's' : ''}`}
              </button>
            </section>
          </div>

          {/* Primes actives en rotation avec multiplicateur de série */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#243047] pb-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#E5A93B]" />
                  Primes de commandement actives
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Réclamez vos contrats accomplis pour augmenter votre multiplicateur de série et recevoir immédiatement une nouvelle prime.
                </p>
              </div>
              <span className="font-mono tabular-nums text-xs text-[#E5A93B]">
                Série ×{add.bountyStreak} (+{Math.round((streakMult - 1) * 100)} % prime) · {add.bountiesCompletedTotal} accomplies
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {add.activeBounties.map((bounty) => {
                const prog = getBountyProgress(state, bounty);
                const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));
                const scaledCred = Math.round(bounty.rewardCredits * streakMult);
                return (
                  <div
                    key={bounty.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      prog.complete
                        ? 'border-[#34D399]/70 bg-[#122422]'
                        : 'border-[#243047] bg-[#182133]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#F8FAFC]">{bounty.title}</h3>
                        {prog.complete && <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />}
                      </div>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">{bounty.description}</p>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#94A3B8]">
                          <span>Progression</span>
                          <span className="text-[#F8FAFC]">
                            {prog.current}/{prog.target}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#0B0E17] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-200 ${
                              prog.complete ? 'bg-[#34D399]' : 'bg-[#38BDF8]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <p className="text-[11px] font-mono tabular-nums text-[#E5A93B]">
                        Prime : +{scaledCred.toLocaleString('fr-FR')} CR · +{Math.round(bounty.rewardXp * streakMult)} XP
                        {bounty.rewardResource
                          ? ` · +${bounty.rewardResource.qty} ${RESOURCES[bounty.rewardResource.id].name.split(' ')[0]}`
                          : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!prog.complete}
                      onClick={() => onClaimBounty(bounty.id)}
                      className="w-full py-2 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-bold hover:bg-[#6EE7B7] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      {prog.complete ? 'Réclamer la prime' : 'En cours'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
