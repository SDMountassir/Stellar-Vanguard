import {
  AlertTriangle,
  Anchor,
  Crosshair,
  EyeOff,
  Flame,
  LogOut,
  Shield,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { CombatPowerMode, BridgeStation, GameState } from '../game/types';

interface TacticalCombatModalProps {
  state: GameState;
  onSetPowerMode: (mode: CombatPowerMode) => void;
  onBattleAction: (action: 'phaser' | 'torpedo' | 'shields' | 'cloak' | 'board' | 'retreat') => void;
  onUseCrewAbility: (station: BridgeStation) => void;
  onCloseBattle: () => void;
}

const CREW_BATTLE_ABILITIES: { station: BridgeStation; label: string; desc: string }[] = [
  { station: 'tactical', label: 'Salve coordonnée', desc: 'Tir gratuit + dégâts' },
  { station: 'science', label: 'Analyse faille', desc: '+35% dégâts (2 tours)' },
  { station: 'engineering', label: 'Surcharge bouclier', desc: '+45 % boucliers & coque' },
  { station: 'medical', label: 'Stimulants pont', desc: 'Stabilise coque & équipage' },
  { station: 'first_officer', label: 'Ordre d’assaut', desc: '+1 torpille & tir libre' },
];

const POWER_MODES: { id: CombatPowerMode; label: string; effect: string }[] = [
  { id: 'balanced', label: 'Équilibré', effect: 'Paramètres standards' },
  { id: 'weapons', label: 'Armement', effect: '+35% Dégâts' },
  { id: 'shields', label: 'Boucliers', effect: '+45% Régén / -28% Subis' },
  { id: 'engines', label: 'Moteurs', effect: '+32% Esquive & Abordage' },
];

const POWER_LABEL_FR: Record<CombatPowerMode, string> = {
  balanced: 'ÉQUILIBRÉ',
  weapons: 'ARMEMENT',
  shields: 'BOUCLIERS',
  engines: 'MOTEURS',
};

export function TacticalCombatModal({
  state,
  onSetPowerMode,
  onBattleAction,
  onUseCrewAbility,
  onCloseBattle,
}: TacticalCombatModalProps) {
  const b = state.activeBattle;
  if (!b) return null;

  const hasCloak = (state.blackMarketGear || []).includes('cloaking_device');
  const enemyShieldPct = Math.round((b.enemyShields / Math.max(1, b.enemyMaxShields)) * 100);
  const canBoard = b.status === 'active' && enemyShieldPct <= 30;
  const playerHullPct = Math.max(0, Math.round((b.playerHull / Math.max(1, b.playerMaxHull)) * 100));
  const playerShieldPct = Math.max(0, Math.round((b.playerShields / Math.max(1, b.playerMaxShields)) * 100));
  const enemyHullPct = Math.max(0, Math.round((b.enemyHull / Math.max(1, b.enemyMaxHull)) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Passerelle tactique de combat spatial"
      className="fixed inset-0 z-50 bg-[#05070D]/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-3xl rounded-2xl border border-[#F87171]/50 bg-[#121826] shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#243047] bg-[#1D1218] flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono font-semibold text-[#F87171]">
              PASSERELLE TACTIQUE · TOUR {b.round} · {b.nodeName.toUpperCase()}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]">
              {state.ship ? state.ship.name : 'Corvette d\u2019escorte'} contre {b.enemyName}
            </h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#FCA5A5]">
            {b.enemyClass}
          </span>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Dual Ship Telemetry Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Player Vessel */}
            <div className="rounded-xl border border-[#38BDF8]/40 bg-[#0F1727] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#F8FAFC]">
                  {state.ship ? state.ship.name : 'Escorteur de Flotte'}
                </span>
                <span className="font-mono text-[#38BDF8]">
                  {b.cloakedTurns > 0 ? `OCCULTÉ (${b.cloakedTurns}t)` : `Énergie : ${POWER_LABEL_FR[b.powerMode]}`}
                </span>
              </div>

              <div className="space-y-2 text-xs font-mono tabular-nums">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[#38BDF8]">Boucliers déflecteurs</span>
                    <span className="text-[#F8FAFC]">
                      {b.playerShields}/{b.playerMaxShields}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B0E17] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#38BDF8] transition-all duration-200"
                      style={{ width: `${playerShieldPct}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[#34D399]">Intégrité de coque</span>
                    <span className="text-[#F8FAFC]">
                      {b.playerHull}/{b.playerMaxHull}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B0E17] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${playerHullPct}%`,
                        backgroundColor: playerHullPct > 45 ? '#34D399' : '#F87171',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Enemy Vessel */}
            <div className="rounded-xl border border-[#F87171]/40 bg-[#1B1218] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#F8FAFC]">{b.enemyName}</span>
                <span className="font-mono text-[#FCA5A5]">
                  {enemyShieldPct <= 30 && b.status === 'active' ? 'ABORDAGE POSSIBLE' : `Menace ${b.danger}/5`}
                </span>
              </div>

              <div className="space-y-2 text-xs font-mono tabular-nums">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[#A78BFA]">Boucliers ennemis</span>
                    <span className="text-[#F8FAFC]">
                      {b.enemyShields}/{b.enemyMaxShields} ({enemyShieldPct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B0E17] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#A78BFA] transition-all duration-200"
                      style={{ width: `${enemyShieldPct}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[#F87171]">Coque ennemie</span>
                    <span className="text-[#F8FAFC]">
                      {b.enemyHull}/{b.enemyMaxHull}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0B0E17] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F87171] transition-all duration-200"
                      style={{ width: `${enemyHullPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Telegraphed Enemy Intent */}
          {b.status === 'active' && b.enemyIntentLabel && (
            <div
              className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                b.enemyIntent === 'heavy_plasma'
                  ? 'border-[#F87171]/60 bg-[#261217] text-[#FCA5A5]'
                  : b.enemyIntent === 'disruptor_jam'
                  ? 'border-[#C084FC]/60 bg-[#1E142B] text-[#E9D5FF]'
                  : b.enemyIntent === 'shield_boost'
                  ? 'border-[#38BDF8]/50 bg-[#0F1E2E] text-[#BAE6FD]'
                  : 'border-[#E5A93B]/50 bg-[#1F1A10] text-[#FDE68A]'
              }`}
            >
              <span className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Intention ennemie : {b.enemyIntentLabel}
              </span>
              {b.scannedWeaknessTurns ? (
                <span className="font-mono font-bold text-[#34D399]">
                  Faille analysée : +35 % dégâts ({b.scannedWeaknessTurns}t)
                </span>
              ) : null}
            </div>
          )}

          {/* Active Bridge Crew Abilities (1x / combat per station) */}
          {b.status === 'active' && state.crew.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#CBD5E1] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
                Ordres actifs de l’équipage de passerelle (1× par poste / combat)
              </p>
              <div className="flex flex-wrap gap-2">
                {CREW_BATTLE_ABILITIES.filter((ab) =>
                  state.crew.some((c) => c.station === ab.station)
                ).map((ab) => {
                  const used = (b.usedCrewAbilities || []).includes(ab.station);
                  const member = state.crew.find((c) => c.station === ab.station);
                  return (
                    <button
                      key={ab.station}
                      type="button"
                      disabled={used}
                      onClick={() => onUseCrewAbility(ab.station)}
                      className="px-3 py-2 rounded-lg border border-[#38BDF8]/40 bg-[#0E1929] hover:bg-[#16273E] disabled:opacity-35 text-left transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-bold text-[#38BDF8]">
                        {ab.label} {member ? `(${member.name.split(' ')[0]})` : ''}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {used ? 'Déjà utilisé' : ab.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reactor Power Allocation */}
          {b.status === 'active' && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#CBD5E1] flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-[#E5A93B]" />
                Répartition du réacteur (changement instantané)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {POWER_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSetPowerMode(m.id)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      b.powerMode === m.id
                        ? 'border-[#E5A93B] bg-[#1E2538]'
                        : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#F8FAFC]">{m.label}</p>
                    <p className="text-[11px] text-[#94A3B8]">{m.effect}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tactical Commands OR End-of-Battle Outcome */}
          {b.status === 'active' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => onBattleAction('phaser')}
                className="py-3 px-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] flex items-center justify-center gap-1.5"
              >
                <Crosshair className="w-4 h-4" />
                Tirer les phaseurs
              </button>

              <button
                type="button"
                disabled={b.torpedoes <= 0}
                onClick={() => onBattleAction('torpedo')}
                className="py-3 px-3 rounded-lg bg-[#F87171] text-[#0B0E17] text-xs font-bold hover:bg-[#FCA5A5] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <Flame className="w-4 h-4" />
                Torpille à photons ({b.torpedoes})
              </button>

              <button
                type="button"
                onClick={() => onBattleAction('shields')}
                className="py-3 px-3 rounded-lg border border-[#38BDF8] bg-[#102033] text-[#38BDF8] text-xs font-bold hover:bg-[#162C46] flex items-center justify-center gap-1.5"
              >
                <Shield className="w-4 h-4" />
                Renforcer boucliers &amp; coque
              </button>

              <button
                type="button"
                disabled={!canBoard}
                onClick={() => onBattleAction('board')}
                className="py-2.5 px-3 rounded-lg border border-[#34D399]/70 bg-[#122624] text-[#34D399] text-xs font-semibold hover:bg-[#19332F] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <Anchor className="w-3.5 h-3.5" />
                {canBoard ? 'Aborder & Capturer (+55% Butin)' : 'Aborder (Boucliers ≤30%)'}
              </button>

              <button
                type="button"
                disabled={!hasCloak || b.cloakCooldown > 0 || b.cloakedTurns > 0}
                onClick={() => onBattleAction('cloak')}
                className="py-2.5 px-3 rounded-lg border border-[#A78BFA]/70 bg-[#1B1530] text-[#C4B5FD] text-xs font-semibold hover:bg-[#241C40] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <EyeOff className="w-3.5 h-3.5" />
                {!hasCloak
                  ? 'Occultation (Marché noir)'
                  : b.cloakedTurns > 0
                  ? 'Occultation active'
                  : b.cloakCooldown > 0
                  ? `Recharge occultation (${b.cloakCooldown}t)`
                  : 'Activer occultation'}
              </button>

              <button
                type="button"
                onClick={() => onBattleAction('retreat')}
                className="py-2.5 px-3 rounded-lg border border-[#243047] bg-[#0F1422] text-[#CBD5E1] text-xs font-semibold hover:border-[#E5A93B] flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Saut distorsion d&apos;urgence
              </button>
            </div>
          ) : (
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                b.status === 'victory' || b.status === 'captured'
                  ? 'border-[#34D399] bg-[#112622]'
                  : 'border-[#E5A93B] bg-[#1F1A11]'
              }`}
            >
              <p className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E5A93B]" />
                {b.status === 'captured'
                  ? 'Vaisseau ennemi capturé !'
                  : b.status === 'victory'
                  ? 'Victoire tactique !'
                  : b.status === 'retreated'
                  ? 'Repli vers une orbite sûre'
                  : 'Évacuation par pilote automatique'}
              </p>
              {b.rewardSummary && <p className="text-xs text-[#E2E8F0]">{b.rewardSummary}</p>}
              <button
                type="button"
                onClick={onCloseBattle}
                className="w-full py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52]"
              >
                Retourner sur la passerelle
              </button>
            </div>
          )}

          {/* Combat Telemetry Log */}
          <div className="rounded-lg border border-[#243047] bg-[#0B0E17] p-3.5 space-y-1.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
              Télémétrie de combat
            </p>
            <div className="space-y-1 max-h-32 overflow-y-auto text-xs text-[#CBD5E1]">
              {b.combatLog.map((line, i) => (
                <p key={i} className={i === 0 ? 'text-[#F8FAFC] font-medium' : 'text-[#94A3B8]'}>
                  • {line}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
