import {
  Award,
  Compass,
  Flame,
  Fuel,
  Home,
  LayoutDashboard,
  Lock,
  Rocket,
  ScrollText,
  Sparkles,
  Swords,
  Target,
  Users,
  Wrench,
} from 'lucide-react';
import { getBountyProgress } from '../game/addictiveSystems';
import { ASSETS, RANKS } from '../game/data';
import { canPromote, formatCalendarDate } from '../game/engine';
import { getNextUnlockMilestone, getUnlockedFeatures } from '../game/progressionSystems';
import {
  getDoctrineDef,
  getGalacticYearDef,
  getOfficerDisplayTitle,
  hydrateVarietyState,
} from '../game/varietySystems';
import { GameState, MainTab } from '../game/types';
import { ResilientImage } from './ResilientImage';

interface OfficerSidebarProps {
  state: GameState;
  activeTab: MainTab;
  onOpenSkills: () => void;
  onOpenPromotion: () => void;
  onOpenCareer: () => void;
  onNavigate: (tab: MainTab) => void;
}

function CompactMeter({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#94A3B8]">{label}</span>
        <span className="font-mono tabular-nums text-[#E6ECF5]">{value}%</span>
      </div>
      <div className="h-1 w-full rounded-full bg-[#1E293B] overflow-hidden">
        <div className="h-full rounded-full transition-all duration-200" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function OfficerSidebar({
  state,
  activeTab,
  onOpenSkills,
  onOpenPromotion,
  onOpenCareer,
  onNavigate,
}: OfficerSidebarProps) {
  const { officer, colony, addictive } = state;
  const rank = RANKS[officer.rankIndex];
  const promoReady = officer.careerMode === 'STARFLEET_ACTIVE' && canPromote(officer);
  const xpPct = Math.min(100, Math.round((officer.xp / Math.max(1, officer.nextLevelXp)) * 100));
  const unlocked = getUnlockedFeatures(state);
  const nextUnlock = getNextUnlockMilestone(state);

  const readyMissions = (state.availableMissions || []).filter(
    (m) => !m.completed && officer.level >= m.minLevel
  ).length;
  const readyBounties = addictive.activeBounties.filter((b) => getBountyProgress(state, b).complete).length;
  const arcadeBadge = readyBounties + addictive.cratesReady;
  const totalPerkPts = (officer.perkPoints ?? 0) + officer.skillPoints;

  const variety = hydrateVarietyState(state);
  const yearDef = getGalacticYearDef(variety.galacticYearId);
  const doctrineDef = getDoctrineDef(variety.doctrineId);
  const displayTitle = getOfficerDisplayTitle(officer);
  const nemesisAlert = variety.nemesis && variety.nemesis.threat >= 70;

  const primaryMenu: { id: MainTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'missions', label: 'Missions', icon: Target, count: readyMissions > 0 ? readyMissions : undefined },
    {
      id: 'adventures',
      label: 'Galaxie & Défis',
      icon: Swords,
      count: nemesisAlert ? variety.nemesis?.threat : undefined,
    },
    { id: 'starmap', label: 'Carte stellaire', icon: Compass },
  ];

  const unlockedSystemsMenu: { id: MainTab; label: string; icon: typeof Rocket; count?: number }[] = [];
  if (unlocked.shipyard) {
    unlockedSystemsMenu.push({ id: 'shipyard', label: 'Chantier spatial', icon: Wrench });
  }
  if (unlocked.crew) {
    unlockedSystemsMenu.push({ id: 'crew', label: 'Équipage', icon: Users });
  }
  if (unlocked.colony) {
    unlockedSystemsMenu.push({
      id: 'colony',
      label: 'Colonie & Base',
      icon: Home,
      count: colony && colony.unreadReports > 0 ? colony.unreadReports : undefined,
    });
  }
  if (unlocked.arcade) {
    unlockedSystemsMenu.push({
      id: 'arcade',
      label: 'Épaves & Cantina',
      icon: Flame,
      count: arcadeBadge > 0 ? arcadeBadge : undefined,
    });
  }

  return (
    <aside className="w-full lg:w-[272px] shrink-0 space-y-3">
      {/* Compact Officer Profile & Vitals */}
      <div className="rounded-xl border border-[#243047] bg-[#121826] p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#243047] shrink-0">
            <ResilientImage
              src={ASSETS.portrait}
              alt={`${rank.title} ${officer.name}`}
              className="w-full h-full object-cover"
              fallbackTitle={rank.short}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-[#E5A93B] truncate">
              {displayTitle} · Niv. {officer.level}
            </p>
            <h2 className="font-display text-sm font-bold text-[#F8FAFC] truncate">{officer.name}</h2>
            <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
              {formatCalendarDate(officer)} · Âge {officer.age}
            </p>
          </div>
        </div>

        <p className="text-[11px] text-[#94A3B8] truncate">
          {yearDef.name}
          {doctrineDef ? ` · ${doctrineDef.name}` : ''}
        </p>

        {/* XP Progress */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-[#94A3B8]">XP</span>
            <span className="text-[#E5A93B]">
              {officer.xp}/{officer.nextLevelXp}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
            <div className="h-full rounded-full bg-[#E5A93B]" style={{ width: `${xpPct}%` }} />
          </div>
        </div>

        {/* Credits + Fuel + Vitals */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#243047] text-xs font-mono tabular-nums">
          <div>
            <span className="text-[10px] font-sans text-[#94A3B8] block">Crédits</span>
            <span className="font-bold text-[#F8FAFC]">{officer.credits.toLocaleString('fr-FR')} CR</span>
          </div>
          <div>
            <span className="text-[10px] font-sans text-[#94A3B8] flex items-center gap-1">
              <Fuel className="w-3 h-3 text-[#38BDF8]" /> Deutérium
            </span>
            <span className="font-bold text-[#38BDF8]">{state.resources.deuterium} kL</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#243047]">
          <CompactMeter label="Santé" value={officer.health} color={officer.health >= 50 ? '#34D399' : '#F87171'} />
          <CompactMeter label="Moral" value={officer.morale} color="#38BDF8" />
          <CompactMeter label="Énergie" value={officer.energy} color="#E5A93B" />
        </div>

        {promoReady && (
          <button
            type="button"
            onClick={onOpenPromotion}
            className="w-full py-2 px-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5" />
            Promotion prête !
          </button>
        )}
      </div>

      {/* Organized Menu System (Only Unlocked Features Visible) */}
      <nav
        aria-label="Menu principal de commandement"
        className="rounded-xl border border-[#243047] bg-[#121826] p-3 space-y-3"
      >
        <div className="space-y-1">
          <p className="px-2.5 text-[11px] font-medium text-[#64748B]">Commandement</p>
          {primaryMenu.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between gap-2 whitespace-nowrap ${
                  active
                    ? 'bg-[#182133] text-[#E5A93B]'
                    : 'text-[#CBD5E1] hover:bg-[#161E2E] hover:text-[#F8FAFC]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="font-mono tabular-nums text-[11px] text-[#E5A93B]">{item.count}</span>
                )}
              </button>
            );
          })}
        </div>

        {unlockedSystemsMenu.length > 0 && (
          <div className="space-y-1 pt-2 border-t border-[#243047]">
            <p className="px-2.5 text-[11px] font-medium text-[#64748B]">Systèmes débloqués</p>
            {unlockedSystemsMenu.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between gap-2 whitespace-nowrap ${
                    active
                      ? 'bg-[#182133] text-[#E5A93B]'
                      : 'text-[#CBD5E1] hover:bg-[#161E2E] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="font-mono tabular-nums text-[11px] text-[#34D399]">{item.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-1 pt-2 border-t border-[#243047]">
          <p className="px-2.5 text-[11px] font-medium text-[#64748B]">Officier &amp; Archives</p>
          <button
            type="button"
            onClick={onOpenSkills}
            className="w-full px-2.5 py-2 rounded-lg text-xs font-semibold text-[#CBD5E1] hover:bg-[#161E2E] hover:text-[#F8FAFC] transition-colors flex items-center justify-between gap-2 whitespace-nowrap"
          >
            <span className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#E5A93B] shrink-0" />
              Atouts &amp; Talents (1–100)
            </span>
            {totalPerkPts > 0 && (
              <span className="font-mono tabular-nums text-[11px] text-[#E5A93B]">+{totalPerkPts}</span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPromotion}
            className="w-full px-2.5 py-2 rounded-lg text-xs font-semibold text-[#CBD5E1] hover:bg-[#161E2E] hover:text-[#F8FAFC] transition-colors flex items-center justify-between gap-2 whitespace-nowrap"
          >
            <span className="flex items-center gap-2.5">
              <Award className="w-4 h-4 text-[#38BDF8] shrink-0" />
              Grades &amp; Cadeaux
            </span>
            {promoReady && <span className="text-[11px] font-bold text-[#E5A93B]">Prêt</span>}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('log')}
            className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2.5 whitespace-nowrap ${
              activeTab === 'log'
                ? 'bg-[#182133] text-[#E5A93B]'
                : 'text-[#CBD5E1] hover:bg-[#161E2E] hover:text-[#F8FAFC]'
            }`}
          >
            <ScrollText className="w-4 h-4 shrink-0" />
            Journal &amp; Codex
          </button>

          <button
            type="button"
            onClick={onOpenCareer}
            className="w-full px-2.5 py-2 rounded-lg text-xs font-semibold text-[#CBD5E1] hover:bg-[#161E2E] hover:text-[#F8FAFC] transition-colors flex items-center gap-2.5 whitespace-nowrap"
          >
            <Rocket className="w-4 h-4 text-[#94A3B8] shrink-0" />
            Carrière &amp; Statut
          </button>
        </div>

        {/* Subtle Next Unlock Cue */}
        {nextUnlock && (
          <div className="pt-2 border-t border-[#243047] px-2.5 space-y-1">
            <p className="text-[11px] text-[#94A3B8] flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-[#38BDF8] shrink-0" />
              <span className="truncate">À venir : {nextUnlock.title}</span>
            </p>
            <p className="text-[10px] text-[#64748B] leading-snug">{nextUnlock.requirement}</p>
          </div>
        )}
      </nav>
    </aside>
  );
}
