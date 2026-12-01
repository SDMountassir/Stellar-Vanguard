import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Flame,
  Handshake,
  RotateCcw,
  Shield,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { sfx } from '../game/audio';
import { MiniGameKind } from '../game/types';

interface MiniGameModalProps {
  kind: MiniGameKind;
  title: string;
  subtitle: string;
  difficulty: number;
  onComplete: (won: boolean, summary: string, perfect?: boolean) => void;
  onCancel: () => void;
}

const SIGNAL_GLYPHS = [
  { id: 0, symbol: '◈', label: 'Quartz', color: '#38BDF8' },
  { id: 1, symbol: '▲', label: 'Delta', color: '#E5A93B' },
  { id: 2, symbol: '●', label: 'Orbe', color: '#34D399' },
  { id: 3, symbol: '✦', label: 'Nova', color: '#F472B6' },
  { id: 4, symbol: '⬡', label: 'Hex', color: '#A78BFA' },
];

// ---------------------------------------------------------------------------
// 1. DÉCODAGE DE SIGNAL ALIEN (Mastermind 4 glyphes · 6 essais)
// ---------------------------------------------------------------------------
function SignalDecodeGame({
  onFinish,
}: {
  onFinish: (won: boolean, summary: string, perfect?: boolean) => void;
}) {
  const [secret] = useState<number[]>(() =>
    Array.from({ length: 4 }, () => Math.floor(Math.random() * SIGNAL_GLYPHS.length))
  );
  const [currentGuess, setCurrentGuess] = useState<number[]>([]);
  const [attempts, setAttempts] = useState<
    { guess: number[]; exact: number; misplaced: number }[]
  >([]);
  const [finished, setFinished] = useState<'playing' | 'won' | 'lost'>('playing');

  const maxAttempts = 6;

  const pickGlyph = (id: number) => {
    if (finished !== 'playing' || currentGuess.length >= 4) return;
    sfx.playTick();
    setCurrentGuess((prev) => [...prev, id]);
  };

  const removeLast = () => {
    if (finished !== 'playing' || currentGuess.length === 0) return;
    setCurrentGuess((prev) => prev.slice(0, -1));
  };

  const submitGuess = () => {
    if (finished !== 'playing' || currentGuess.length !== 4) return;
    let exact = 0;
    const secretRem: number[] = [];
    const guessRem: number[] = [];

    for (let i = 0; i < 4; i++) {
      if (currentGuess[i] === secret[i]) {
        exact += 1;
      } else {
        secretRem.push(secret[i]);
        guessRem.push(currentGuess[i]);
      }
    }

    let misplaced = 0;
    for (const g of guessRem) {
      const idx = secretRem.indexOf(g);
      if (idx !== -1) {
        misplaced += 1;
        secretRem.splice(idx, 1);
      }
    }

    const nextAttempts = [...attempts, { guess: currentGuess, exact, misplaced }];
    setAttempts(nextAttempts);
    setCurrentGuess([]);

    if (exact === 4) {
      setFinished('won');
      sfx.playPromotion();
      onFinish(true, `Signal alien décrypté en ${nextAttempts.length} essai(s) !`, nextAttempts.length <= 3);
    } else if (nextAttempts.length >= maxAttempts) {
      setFinished('lost');
      sfx.playAlert();
      const codeStr = secret.map((i) => SIGNAL_GLYPHS[i].symbol).join(' ');
      onFinish(false, `Transmission perdue (code réel : ${codeStr}).`);
    } else {
      sfx.playScan();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#94A3B8]">
        <span>Trouvez la séquence de 4 glyphes</span>
        <span className="text-[#E5A93B]">
          Essais : {attempts.length} / {maxAttempts}
        </span>
      </div>

      {/* Historique des essais */}
      <div className="space-y-1.5 min-h-[168px] rounded-lg border border-[#243047] bg-[#0B0E17] p-3">
        {attempts.length === 0 ? (
          <p className="text-xs text-[#64748B] py-12 text-center">
            Sélectionnez 4 glyphes ci-dessous puis validez la fréquence. Vert = bonne position · Or = mauvais emplacement.
          </p>
        ) : (
          attempts.map((att, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#121826] border border-[#243047]"
            >
              <span className="text-[11px] font-mono text-[#64748B]">#{idx + 1}</span>
              <div className="flex items-center gap-2">
                {att.guess.map((gId, sIdx) => (
                  <span
                    key={sIdx}
                    className="w-7 h-7 rounded bg-[#0F1422] border border-[#243047] flex items-center justify-center text-base font-bold"
                    style={{ color: SIGNAL_GLYPHS[gId].color }}
                  >
                    {SIGNAL_GLYPHS[gId].symbol}
                  </span>
                ))}
              </div>
              <div className="text-xs font-mono tabular-nums flex items-center gap-2 shrink-0">
                <span className="text-[#34D399] font-bold">{att.exact} exact</span>
                <span className="text-[#E5A93B]">{att.misplaced} dépl.</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Séquence en cours */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {[0, 1, 2, 3].map((slot) => {
            const gId = currentGuess[slot];
            const glyph = gId !== undefined ? SIGNAL_GLYPHS[gId] : null;
            return (
              <div
                key={slot}
                className="w-11 h-11 rounded-lg border border-[#3A4D6F] bg-[#182133] flex items-center justify-center text-xl font-bold"
                style={{ color: glyph ? glyph.color : '#475569' }}
              >
                {glyph ? glyph.symbol : '·'}
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentGuess.length === 0 || finished !== 'playing'}
            onClick={removeLast}
            className="h-11 px-3 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#CBD5E1] hover:border-[#3A4D6F] disabled:opacity-40"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={currentGuess.length !== 4 || finished !== 'playing'}
            onClick={submitGuess}
            className="h-11 px-4 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-40 whitespace-nowrap"
          >
            Valider
          </button>
        </div>
      </div>

      {/* Pavé de 5 glyphes */}
      <div className="grid grid-cols-5 gap-2">
        {SIGNAL_GLYPHS.map((g) => (
          <button
            key={g.id}
            type="button"
            disabled={finished !== 'playing' || currentGuess.length >= 4}
            onClick={() => pickGlyph(g.id)}
            className="min-h-[52px] rounded-lg border border-[#243047] bg-[#121826] hover:border-[#E5A93B] active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
          >
            <span className="text-xl font-bold leading-none" style={{ color: g.color }}>
              {g.symbol}
            </span>
            <span className="text-[10px] text-[#94A3B8]">{g.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. STABILISATION DU RÉACTEUR (3 noyaux en zone verte pendant 8.5s)
// ---------------------------------------------------------------------------
function ReactorBalanceGame({
  difficulty,
  onFinish,
}: {
  difficulty: number;
  onFinish: (won: boolean, summary: string, perfect?: boolean) => void;
}) {
  const TARGET_HOLD = 8.5;
  const MAX_TIME = 18;
  const [levels, setLevels] = useState<[number, number, number]>([52, 48, 56]);
  const [holdSeconds, setHoldSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MAX_TIME);
  const [done, setDone] = useState(false);

  const levelsRef = useRef<[number, number, number]>([52, 48, 56]);
  const holdRef = useRef(0);
  const timeRef = useRef(MAX_TIME);
  const finishedRef = useRef(false);
  const velocitiesRef = useRef<[number, number, number]>([1.8, -1.6, 1.5]);

  const nudge = (idx: 0 | 1 | 2, delta: number) => {
    if (finishedRef.current) return;
    sfx.playTick();
    const next: [number, number, number] = [...levelsRef.current] as [number, number, number];
    next[idx] = Math.max(0, Math.min(100, next[idx] + delta));
    levelsRef.current = next;
    setLevels(next);
  };

  useEffect(() => {
    const speedFactor = 0.85 + Math.min(4, difficulty) * 0.14;
    const interval = window.setInterval(() => {
      if (finishedRef.current) return;

      const cur = levelsRef.current;
      const vels = velocitiesRef.current;
      const next: [number, number, number] = [...cur] as [number, number, number];

      for (let i = 0; i < 3; i++) {
        // Gentle unpredictable drift
        if (Math.random() < 0.18) {
          vels[i] = (Math.random() > 0.5 ? 1 : -1) * (1.1 + Math.random() * 1.4) * speedFactor;
        }
        next[i] = Math.max(0, Math.min(100, cur[i] + vels[i]));
      }

      levelsRef.current = next;
      setLevels(next);

      const overload = next.some((v) => v <= 4 || v >= 96);
      if (overload) {
        finishedRef.current = true;
        setDone(true);
        window.clearInterval(interval);
        sfx.playAlert();
        onFinish(false, 'Surcharge critique d’un noyau du réacteur !');
        return;
      }

      const allStable = next.every((v) => v >= 35 && v <= 75);
      if (allStable) {
        holdRef.current = Math.min(TARGET_HOLD, holdRef.current + 0.15);
        setHoldSeconds(holdRef.current);
      }

      timeRef.current = Math.max(0, timeRef.current - 0.15);
      setTimeLeft(timeRef.current);

      if (holdRef.current >= TARGET_HOLD) {
        finishedRef.current = true;
        setDone(true);
        window.clearInterval(interval);
        sfx.playPromotion();
        onFinish(true, 'Noyaux de distorsion parfaitement stabilisés !', timeRef.current >= 5);
      } else if (timeRef.current <= 0) {
        finishedRef.current = true;
        setDone(true);
        window.clearInterval(interval);
        sfx.playAlert();
        onFinish(false, 'Temps écoulé avant la stabilisation complète.');
      }
    }, 150);

    return () => window.clearInterval(interval);
  }, [difficulty, onFinish]);

  const coreNames = ['Noyau Plasma A', 'Injecteur Dilithium B', 'Confinement Warp C'];
  const holdPct = Math.min(100, Math.round((holdSeconds / TARGET_HOLD) * 100));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
        <span className="text-[#34D399] font-semibold">
          Stabilisation : {holdSeconds.toFixed(1)}s / {TARGET_HOLD.toFixed(1)}s
        </span>
        <span className={timeLeft <= 5 ? 'text-[#F87171] font-bold' : 'text-[#E5A93B]'}>
          Chrono : {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="h-2 w-full rounded-full bg-[#1E293B] overflow-hidden">
        <div className="h-full bg-[#34D399] transition-all duration-150" style={{ width: `${holdPct}%` }} />
      </div>

      <p className="text-xs text-[#94A3B8]">
        Maintenez les 3 jauges dans la zone verte (<strong className="text-[#34D399]">35 % – 75 %</strong>) et évitez les extrêmes (0 % ou 100 %).
      </p>

      <div className="space-y-3">
        {([0, 1, 2] as const).map((idx) => {
          const val = Math.round(levels[idx]);
          const inGreen = val >= 35 && val <= 75;
          const danger = val <= 15 || val >= 85;
          return (
            <div
              key={idx}
              className="p-3 rounded-lg border border-[#243047] bg-[#0B0E17] space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#F8FAFC]">{coreNames[idx]}</span>
                <span
                  className={`font-mono tabular-nums font-bold ${
                    inGreen ? 'text-[#34D399]' : danger ? 'text-[#F87171]' : 'text-[#E5A93B]'
                  }`}
                >
                  {val}% {inGreen ? '· STABLE' : danger ? '· CRITIQUE' : '· DÉRIVE'}
                </span>
              </div>

              {/* Barre avec zone verte 35%-75% marquée */}
              <div className="relative h-4 w-full rounded bg-[#182133] overflow-hidden border border-[#243047]">
                <div
                  className="absolute top-0 bottom-0 bg-[#34D399]/20 border-x border-[#34D399]/60"
                  style={{ left: '35%', width: '40%' }}
                />
                <div
                  className="absolute top-0 bottom-0 w-2.5 -ml-1 rounded-sm transition-all duration-100"
                  style={{
                    left: `${val}%`,
                    backgroundColor: inGreen ? '#34D399' : danger ? '#F87171' : '#E5A93B',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={done}
                  onClick={() => nudge(idx, -14)}
                  className="min-h-[44px] rounded-lg border border-[#243047] bg-[#182133] text-xs font-bold text-[#38BDF8] hover:border-[#38BDF8] active:scale-95 disabled:opacity-40"
                >
                  Refroidir (-14 %)
                </button>
                <button
                  type="button"
                  disabled={done}
                  onClick={() => nudge(idx, 14)}
                  className="min-h-[44px] rounded-lg border border-[#243047] bg-[#182133] text-xs font-bold text-[#E5A93B] hover:border-[#E5A93B] active:scale-95 disabled:opacity-40"
                >
                  Injecter (+14 %)
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. ESQUIVE D’ASTÉROÏDES (5 couloirs · 12 secondes · Clavier & Tactile)
// ---------------------------------------------------------------------------
interface FallingObj {
  id: number;
  lane: number;
  row: number; // 0..6 (player at row 6)
  kind: 'rock' | 'cell';
}

function AsteroidDodgeGame({
  difficulty,
  onFinish,
}: {
  difficulty: number;
  onFinish: (won: boolean, summary: string, perfect?: boolean) => void;
}) {
  const TOTAL_TICKS = 34; // ~12 seconds at 350ms
  const [playerLane, setPlayerLane] = useState(2);
  const [shields, setShields] = useState(3);
  const [cellsCollected, setCellsCollected] = useState(0);
  const [tick, setTick] = useState(0);
  const [objects, setObjects] = useState<FallingObj[]>([]);

  const laneRef = useRef(2);
  const shieldsRef = useRef(3);
  const cellsRef = useRef(0);
  const tickRef = useRef(0);
  const objsRef = useRef<FallingObj[]>([]);
  const finishedRef = useRef(false);
  const nextIdRef = useRef(1);

  const moveLane = useCallback((dir: -1 | 1) => {
    if (finishedRef.current) return;
    const next = Math.max(0, Math.min(4, laneRef.current + dir));
    if (next !== laneRef.current) {
      laneRef.current = next;
      setPlayerLane(next);
      sfx.playTick();
    }
  }, []);

  const setExactLane = (lane: number) => {
    if (finishedRef.current) return;
    laneRef.current = lane;
    setPlayerLane(lane);
    sfx.playTick();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(-1);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveLane]);

  useEffect(() => {
    const stepMs = Math.max(250, 360 - Math.min(4, difficulty) * 20);
    const interval = window.setInterval(() => {
      if (finishedRef.current) return;

      tickRef.current += 1;
      const moved: FallingObj[] = [];

      for (const obj of objsRef.current) {
        const nextRow = obj.row + 1;
        if (nextRow === 6) {
          if (obj.lane === laneRef.current) {
            if (obj.kind === 'rock') {
              shieldsRef.current = Math.max(0, shieldsRef.current - 1);
              setShields(shieldsRef.current);
              sfx.playAlert();
            } else {
              cellsRef.current += 1;
              setCellsCollected(cellsRef.current);
              sfx.playSuccess();
            }
          }
          continue;
        }
        if (nextRow < 6) {
          moved.push({ ...obj, row: nextRow });
        }
      }

      // Spawn 1 or 2 objects ensuring at least 2 safe lanes
      const spawnCount = Math.random() < 0.55 ? 2 : 1;
      const usedLanes = new Set<number>();
      for (let i = 0; i < spawnCount; i++) {
        const lane = Math.floor(Math.random() * 5);
        if (usedLanes.has(lane)) continue;
        usedLanes.add(lane);
        moved.push({
          id: nextIdRef.current++,
          lane,
          row: 0,
          kind: Math.random() < 0.22 ? 'cell' : 'rock',
        });
      }

      objsRef.current = moved;
      setObjects(moved);
      setTick(tickRef.current);

      if (shieldsRef.current <= 0) {
        finishedRef.current = true;
        window.clearInterval(interval);
        onFinish(false, 'Boucliers percés par le champ d’astéroïdes.');
      } else if (tickRef.current >= TOTAL_TICKS) {
        finishedRef.current = true;
        window.clearInterval(interval);
        sfx.playPromotion();
        onFinish(
          true,
          `Champ d’astéroïdes traversé intact (${shieldsRef.current}/3 boucliers · ${cellsRef.current} cellule(s) d’énergie) !`,
          shieldsRef.current === 3
        );
      }
    }, stepMs);

    return () => window.clearInterval(interval);
  }, [difficulty, onFinish]);

  const progressPct = Math.min(100, Math.round((tick / TOTAL_TICKS) * 100));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
        <span className="text-[#38BDF8] flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5" />
          Boucliers : {shields}/3
        </span>
        <span className="text-[#E5A93B]">Cellules : +{cellsCollected}</span>
        <span className="text-[#34D399]">Sortie : {progressPct}%</span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
        <div className="h-full bg-[#38BDF8] transition-all duration-200" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Grille spatiale 5×7 */}
      <div className="grid grid-cols-5 gap-1.5 p-3 rounded-xl border border-[#243047] bg-[#070A12]">
        {Array.from({ length: 7 }).map((_, r) =>
          Array.from({ length: 5 }).map((__, c) => {
            const isPlayer = r === 6 && c === playerLane;
            const obj = objects.find((o) => o.row === r && o.lane === c);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => setExactLane(c)}
                className={`h-9 rounded-md border flex items-center justify-center text-sm font-bold transition-colors ${
                  isPlayer
                    ? 'border-[#38BDF8] bg-[#12263A] text-[#38BDF8]'
                    : obj?.kind === 'rock'
                    ? 'border-[#F87171]/60 bg-[#261419] text-[#F87171]'
                    : obj?.kind === 'cell'
                    ? 'border-[#E5A93B]/60 bg-[#241D10] text-[#E5A93B]'
                    : 'border-[#1A2438] bg-[#0D1220]'
                }`}
              >
                {isPlayer ? '▲' : obj?.kind === 'rock' ? '◆' : obj?.kind === 'cell' ? '✦' : ''}
              </button>
            );
          })
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => moveLane(-1)}
          className="min-h-[48px] rounded-lg border border-[#243047] bg-[#182133] hover:border-[#38BDF8] text-sm font-bold text-[#F8FAFC] flex items-center justify-center gap-1.5 active:scale-95"
        >
          <ChevronLeft className="w-5 h-5" />
          Bâbord (←)
        </button>
        <button
          type="button"
          onClick={() => moveLane(1)}
          className="min-h-[48px] rounded-lg border border-[#243047] bg-[#182133] hover:border-[#38BDF8] text-sm font-bold text-[#F8FAFC] flex items-center justify-center gap-1.5 active:scale-95"
        >
          Tribord (→)
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. DUEL DE NÉGOCIATION (5 tours · Accord vs Tension)
// ---------------------------------------------------------------------------
function DiplomacyDuelGame({
  onFinish,
}: {
  onFinish: (won: boolean, summary: string, perfect?: boolean) => void;
}) {
  const [turn, setTurn] = useState(1);
  const [accord, setAccord] = useState(25);
  const [tension, setTension] = useState(20);
  const [enemyStance, setEnemyStance] = useState<'ferme' | 'prudent' | 'agressif'>('prudent');
  const [lastNote, setLastNote] = useState(
    'L’émissaire observe votre ouverture. Atteignez 100 % d’Accord avant le tour 6 sans dépasser 100 % de Tension.'
  );
  const [done, setDone] = useState(false);

  const playMove = (move: 'pressure' | 'concession' | 'evidence' | 'bluff') => {
    if (done) return;
    let dAccord = 0;
    let dTension = 0;
    let note = '';

    if (move === 'pressure') {
      if (enemyStance === 'prudent') {
        dAccord = 32;
        dTension = 16;
        note = 'Votre fermeté fait reculer l’émissaire prudent (+32 % Accord, +16 % Tension).';
      } else if (enemyStance === 'agressif') {
        dAccord = 12;
        dTension = 32;
        note = 'Épreuve de force frontale contre un adversaire agressif (+12 % Accord, +32 % Tension).';
      } else {
        dAccord = 22;
        dTension = 20;
        note = 'Pression mesurée (+22 % Accord, +20 % Tension).';
      }
    } else if (move === 'concession') {
      dAccord = 20;
      dTension = -22;
      note = 'Geste diplomatique bien accueilli (+20 % Accord, -22 % Tension).';
    } else if (move === 'evidence') {
      if (enemyStance === 'ferme') {
        dAccord = 36;
        dTension = 8;
        note = 'Vos preuves irréfutables brisent sa posture ferme (+36 % Accord, +8 % Tension) !';
      } else {
        dAccord = 24;
        dTension = 6;
        note = 'Dossier solide présenté à la table (+24 % Accord, +6 % Tension).';
      }
    } else {
      // bluff
      if (enemyStance === 'agressif') {
        dAccord = 38;
        dTension = 12;
        note = 'Bluff audacieux ! L’émissaire agressif cède devant votre assurance (+38 % Accord) !';
      } else if (Math.random() < 0.65) {
        dAccord = 28;
        dTension = 18;
        note = 'Votre bluff fonctionne (+28 % Accord, +18 % Tension).';
      } else {
        dAccord = 5;
        dTension = 28;
        note = 'Bluff percé à jour (+5 % Accord, +28 % Tension) !';
      }
    }

    const nextAccord = Math.max(0, Math.min(100, accord + dAccord));
    const nextTension = Math.max(0, Math.min(100, tension + dTension));
    const nextTurn = turn + 1;
    const stances: ('ferme' | 'prudent' | 'agressif')[] = ['ferme', 'prudent', 'agressif'];
    setEnemyStance(stances[Math.floor(Math.random() * stances.length)]);
    setAccord(nextAccord);
    setTension(nextTension);
    setTurn(nextTurn);
    setLastNote(note);

    if (nextAccord >= 100) {
      setDone(true);
      sfx.playPromotion();
      onFinish(true, 'Traité signé avec succès à 100 % d’Accord !', nextTension <= 45);
    } else if (nextTension >= 100) {
      setDone(true);
      sfx.playAlert();
      onFinish(false, 'Les pourparlers ont rompu sous une tension maximale.');
    } else if (nextTurn > 5) {
      const won = nextAccord >= 80;
      setDone(true);
      if (won) {
        sfx.playPromotion();
        onFinish(true, `Accord favorable conclu (${nextAccord} %) !`);
      } else {
        sfx.playAlert();
        onFinish(false, `Négociations closes sans majorité (${nextAccord} % d’Accord).`);
      }
    } else {
      sfx.playTick();
    }
  };

  const stanceHint: Record<'ferme' | 'prudent' | 'agressif', string> = {
    ferme: 'Posture Ferme (vulnérable aux Preuves)',
    prudent: 'Posture Prudente (vulnérable à la Pression)',
    agressif: 'Posture Agressive (vulnérable au Bluff)',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
        <span className="text-[#E5A93B]">Tour {Math.min(5, turn)} / 5</span>
        <span className="text-[#38BDF8]">{stanceHint[enemyStance]}</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-lg border border-[#243047] bg-[#0B0E17] space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-[#94A3B8]">Accord</span>
            <strong className="text-[#34D399]">{accord}%</strong>
          </div>
          <div className="h-2 rounded-full bg-[#1E293B] overflow-hidden">
            <div className="h-full bg-[#34D399] transition-all" style={{ width: `${accord}%` }} />
          </div>
        </div>

        <div className="p-3 rounded-lg border border-[#243047] bg-[#0B0E17] space-y-1.5">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-[#94A3B8]">Tension</span>
            <strong className="text-[#F87171]">{tension}%</strong>
          </div>
          <div className="h-2 rounded-full bg-[#1E293B] overflow-hidden">
            <div className="h-full bg-[#F87171] transition-all" style={{ width: `${tension}%` }} />
          </div>
        </div>
      </div>

      <p className="text-xs text-[#CBD5E1] p-3 rounded-lg border border-[#243047] bg-[#0F1422] leading-relaxed">
        {lastNote}
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={done}
          onClick={() => playMove('pressure')}
          className="min-h-[52px] p-3 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#E5A93B] text-left disabled:opacity-40"
        >
          <p className="text-xs font-bold text-[#E5A93B]">Pression directe</p>
          <p className="text-[11px] text-[#94A3B8]">Fort contre Prudent</p>
        </button>
        <button
          type="button"
          disabled={done}
          onClick={() => playMove('concession')}
          className="min-h-[52px] p-3 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#34D399] text-left disabled:opacity-40"
        >
          <p className="text-xs font-bold text-[#34D399]">Concession tactique</p>
          <p className="text-[11px] text-[#94A3B8]">Réduit la Tension (-22 %)</p>
        </button>
        <button
          type="button"
          disabled={done}
          onClick={() => playMove('evidence')}
          className="min-h-[52px] p-3 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#38BDF8] text-left disabled:opacity-40"
        >
          <p className="text-xs font-bold text-[#38BDF8]">Produire des preuves</p>
          <p className="text-[11px] text-[#94A3B8]">Fort contre Ferme</p>
        </button>
        <button
          type="button"
          disabled={done}
          onClick={() => playMove('bluff')}
          className="min-h-[52px] p-3 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#F472B6] text-left disabled:opacity-40"
        >
          <p className="text-xs font-bold text-[#F472B6]">Bluff audacieux</p>
          <p className="text-[11px] text-[#94A3B8]">Fort contre Agressif</p>
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// WRAPPER MODAL
// ---------------------------------------------------------------------------
export function MiniGameModal({
  kind,
  title,
  subtitle,
  difficulty,
  onComplete,
  onCancel,
}: MiniGameModalProps) {
  const [result, setResult] = useState<{ won: boolean; summary: string; perfect?: boolean } | null>(null);

  const handleFinish = useCallback((won: boolean, summary: string, perfect?: boolean) => {
    setResult({ won, summary, perfect });
  }, []);

  const icon =
    kind === 'signal_decode' ? (
      <Cpu className="w-5 h-5 text-[#38BDF8]" />
    ) : kind === 'reactor_balance' ? (
      <Activity className="w-5 h-5 text-[#34D399]" />
    ) : kind === 'asteroid_dodge' ? (
      <Flame className="w-5 h-5 text-[#E5A93B]" />
    ) : (
      <Handshake className="w-5 h-5 text-[#F472B6]" />
    );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#2C3A57] bg-[#121826] p-5 space-y-4 my-auto">
        <div className="flex items-start justify-between gap-3 border-b border-[#243047] pb-3">
          <div className="flex items-start gap-2.5">
            <div className="p-2 rounded-lg bg-[#0F1422] border border-[#243047] shrink-0">
              {icon}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">{title}</h2>
              <p className="text-xs text-[#94A3B8]">{subtitle}</p>
            </div>
          </div>
          {!result && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Annuler le défi"
              className="p-2 rounded-lg border border-[#243047] text-[#94A3B8] hover:text-[#F8FAFC]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {!result ? (
          <>
            {kind === 'signal_decode' && <SignalDecodeGame onFinish={handleFinish} />}
            {kind === 'reactor_balance' && (
              <ReactorBalanceGame difficulty={difficulty} onFinish={handleFinish} />
            )}
            {kind === 'asteroid_dodge' && (
              <AsteroidDodgeGame difficulty={difficulty} onFinish={handleFinish} />
            )}
            {kind === 'diplomacy_duel' && <DiplomacyDuelGame onFinish={handleFinish} />}
          </>
        ) : (
          <div
            className={`rounded-xl border p-5 text-center space-y-3 ${
              result.won
                ? 'border-[#34D399]/60 bg-[#10221F]'
                : 'border-[#F87171]/60 bg-[#231418]'
            }`}
          >
            <div className="flex justify-center">
              {result.won ? (
                <Sparkles className="w-8 h-8 text-[#E5A93B]" />
              ) : (
                <Zap className="w-8 h-8 text-[#F87171]" />
              )}
            </div>
            <h3
              className={`font-display text-xl font-bold ${
                result.won ? 'text-[#34D399]' : 'text-[#F87171]'
              }`}
            >
              {result.won
                ? result.perfect
                  ? 'SCORE PARFAIT · BONUS ×1,5 + CAISSE !'
                  : 'DÉFI RÉUSSI · BONUS ×1,5 !'
                : 'Défi manqué'}
            </h3>
            <p className="text-sm text-[#E6ECF5]">{result.summary}</p>
            <button
              type="button"
              onClick={() => onComplete(result.won, result.summary, result.perfect)}
              className="w-full py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-bold hover:bg-[#F0BA52]"
            >
              Encaisser et continuer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
