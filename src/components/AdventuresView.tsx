import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Gamepad2,
  Map,
  Shield,
  Skull,
  Sparkles,
  Swords,
  UserPlus,
  Zap,
} from 'lucide-react';
import {
  COMMAND_DOCTRINES,
  GALACTIC_YEARS,
  MINIGAME_LABELS,
  STORY_CAMPAIGNS,
  getCrewEvolutionBonuses,
  getDoctrineDef,
  getGalacticYearDef,
  hydrateVarietyState,
} from '../game/varietySystems';
import { DoctrineId, GameState, MiniGameKind } from '../game/types';

interface AdventuresViewProps {
  state: GameState;
  onStartSpaceDungeon: () => void;
  onResumeSpaceDungeon: () => void;
  onAdoptDoctrine: (doctrineId: DoctrineId) => void;
  onActivateDecree: () => void;
  onConfrontNemesis: (mode: 'duel' | 'ambush' | 'recruit') => void;
  onCampaignChoice: (campaignId: string, choiceId: string) => void;
  onLaunchPracticeMiniGame: (kind: MiniGameKind) => void;
}

export function AdventuresView({
  state,
  onStartSpaceDungeon,
  onResumeSpaceDungeon,
  onAdoptDoctrine,
  onActivateDecree,
  onConfrontNemesis,
  onCampaignChoice,
  onLaunchPracticeMiniGame,
}: AdventuresViewProps) {
  const [subTab, setSubTab] = useState<'campaigns' | 'dungeon' | 'nemesis' | 'doctrines' | 'minigames'>(
    'campaigns'
  );

  const variety = hydrateVarietyState(state);
  const yearDef = getGalacticYearDef(variety.galacticYearId);
  const activeDoctrine = getDoctrineDef(variety.doctrineId);
  const crewBonuses = getCrewEvolutionBonuses(state.crew);
  const nemesis = variety.nemesis;

  const canRecruitNemesis =
    nemesis &&
    nemesis.status !== 'recruited' &&
    (nemesis.status === 'weakened' || nemesis.defeatsCount >= 1);

  return (
    <div className="space-y-5">
      {/* Header & Sub-tabs */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-[#E5A93B]">
              Saison : {yearDef.name} · {activeDoctrine ? `Doctrine : ${activeDoctrine.name}` : 'Aucune doctrine active'}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC] mt-0.5">
              Galaxie, Campagnes &amp; Défis Tactiques
            </h1>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Vivez des campagnes à choix irréversibles, explorez des donjons spatiaux 5×5, traquez votre Némésis et façonnez votre doctrine.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#CBD5E1] shrink-0">
            Donjons : <strong className="text-[#38BDF8]">{variety.dungeonsCleared}</strong> · Mini-jeux gagnés :{' '}
            <strong className="text-[#E5A93B]">{variety.miniGamesWon}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0E17] border border-[#243047]">
          <button
            type="button"
            onClick={() => setSubTab('campaigns')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'campaigns' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            3 Campagnes
          </button>
          <button
            type="button"
            onClick={() => setSubTab('dungeon')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'dungeon' ? 'bg-[#182133] text-[#38BDF8]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            Donjon Spatial 5×5
          </button>
          <button
            type="button"
            onClick={() => setSubTab('nemesis')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'nemesis' ? 'bg-[#182133] text-[#F87171]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Skull className="w-3.5 h-3.5" />
            Némésis ({nemesis ? `${nemesis.threat}%` : '—'})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('doctrines')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'doctrines' ? 'bg-[#182133] text-[#34D399]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            Doctrines &amp; Saisons
          </button>
          <button
            type="button"
            onClick={() => setSubTab('minigames')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'minigames' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            Mini-Jeux
          </button>
        </div>
      </section>

      {/* 1. CAMPAGNES SCÉNARISÉES */}
      {subTab === 'campaigns' && (
        <div className="space-y-4">
          {variety.permanentCampaignBonuses.length > 0 && (
            <div className="rounded-xl border border-[#34D399]/50 bg-[#10211F] p-4 space-y-1">
              <p className="text-xs font-bold text-[#34D399] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Fins de campagnes gravées dans cette galaxie ({variety.permanentCampaignBonuses.length})
              </p>
              <p className="text-xs text-[#CBD5E1]">
                {Object.values(variety.campaigns)
                  .filter((c) => c.completed && c.endingTitle)
                  .map((c) => c.endingTitle)
                  .join(' · ')}
              </p>
            </div>
          )}

          {STORY_CAMPAIGNS.map((camp) => {
            const prog = variety.campaigns[camp.id] || {
              campaignId: camp.id,
              currentChapter: 0,
              choicesMade: [],
              completed: false,
            };
            const locked = state.officer.level < camp.minLevel;
            const activeChapter = !prog.completed ? camp.chapters[prog.currentChapter] : null;

            return (
              <section
                key={camp.id}
                className={`rounded-xl border p-5 space-y-4 ${
                  prog.completed
                    ? 'border-[#34D399]/50 bg-[#101F1E]'
                    : 'border-[#243047] bg-[#121826]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono text-[#E5A93B]">
                      {prog.completed
                        ? `Campagne achevée · Fin : ${prog.endingTitle}`
                        : `Chapitre ${prog.currentChapter + 1} / ${camp.chapters.length} · Niv. ${camp.minLevel}+`}
                    </p>
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC]">{camp.title}</h2>
                    <p className="text-xs text-[#94A3B8] mt-0.5">{camp.subtitle}</p>
                  </div>
                  {prog.completed && <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0" />}
                </div>

                {locked && !prog.completed ? (
                  <p className="text-xs font-mono text-[#94A3B8]">
                    Débloquée au Niveau d’officier {camp.minLevel} (actuellement Niv. {state.officer.level}).
                  </p>
                ) : activeChapter ? (
                  <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-3">
                    <h3 className="text-sm font-bold text-[#38BDF8]">{activeChapter.title}</h3>
                    <p className="text-xs text-[#E6ECF5] leading-relaxed">{activeChapter.narrative}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                      {activeChapter.choices.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => onCampaignChoice(camp.id, ch.id)}
                          className="text-left p-3.5 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#E5A93B] transition-colors space-y-1"
                        >
                          <p className="text-xs font-bold text-[#F8FAFC]">{ch.label}</p>
                          <p className="text-[11px] font-mono text-[#E5A93B]">{ch.consequenceHint}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      )}

      {/* 2. DONJON SPATIAL 5×5 */}
      {subTab === 'dungeon' && (
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                <Map className="w-5 h-5 text-[#38BDF8]" />
                Exploration de Donjons Spatiaux (Grille 5×5)
              </h2>
              <p className="text-xs text-[#CBD5E1] leading-relaxed max-w-2xl">
                Déployez votre escouade salle par salle dans une épave dérivante ou une ruine Précurseur. Gérez votre Oxygène et les PV de l’escouade, désamorcez les pièges grâce à votre Ingénierie, pillez les chambres secrètes et affrontez le Gardien du Noyau (Boss) !
              </p>
              <p className="text-xs font-mono text-[#34D399]">
                Bonus O2 d’équipage évolué : +{crewBonuses.dungeonOxygenBonus} O2 · Donjons terminés : {variety.dungeonsCleared}
              </p>
            </div>
            {variety.activeDungeon ? (
              <button
                type="button"
                onClick={onResumeSpaceDungeon}
                className="px-4 py-2.5 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-xs font-bold hover:bg-[#7DD3FC] whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <Compass className="w-4 h-4" />
                Reprendre l’exploration
              </button>
            ) : (
              <button
                type="button"
                disabled={state.officer.energy < 15}
                onClick={onStartSpaceDungeon}
                className="px-4 py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-40 whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <Compass className="w-4 h-4" />
                Déployer une escouade (-15 ÉN)
              </button>
            )}
          </div>
        </section>
      )}

      {/* 3. NÉMÉSIS ÉVOLUTIF */}
      {subTab === 'nemesis' && nemesis && (
        <section className="rounded-xl border border-[#F87171]/40 bg-[#181218] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#34232E] pb-4">
            <div className="space-y-1">
              <p className="text-xs font-mono text-[#F87171]">
                Rival Évolutif · Niveau {nemesis.level} · {nemesis.species} · Vaincu {nemesis.defeatsCount} fois
              </p>
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                {nemesis.name} — {nemesis.title}
              </h2>
              <p className="text-xs text-[#CBD5E1]">
                Vaisseau : <strong className="text-[#E5A93B]">{nemesis.shipName}</strong> · Prime actuelle :{' '}
                <strong className="font-mono text-[#34D399]">
                  {nemesis.bountyCredits.toLocaleString('fr-FR')} CR
                </strong>
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <span className="text-xs text-[#94A3B8]">Niveau de menace</span>
              <p className="text-2xl font-bold text-[#F87171]">{nemesis.threat}%</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[#0B0E17] overflow-hidden">
              <div
                className="h-full bg-[#F87171] transition-all"
                style={{ width: `${Math.min(100, nemesis.threat)}%` }}
              />
            </div>
            <p className="text-xs text-[#CBD5E1]">{nemesis.lastAction}</p>
            <p className="text-[11px] text-[#94A3B8]">
              À 100 % de menace, votre Némésis lance un raid surprise sur vos convois. Affrontez-le, tendez-lui une embuscade, ou recrutez-le sur votre passerelle après l’avoir affaibli ou battu !
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <button
              type="button"
              disabled={state.officer.energy < 20}
              onClick={() => onConfrontNemesis('duel')}
              className="py-2.5 px-3 rounded-lg bg-[#F87171] text-[#0B0E17] text-xs font-bold hover:bg-[#FCA5A5] disabled:opacity-40 flex items-center justify-center gap-1.5"
            >
              <Swords className="w-4 h-4" />
              Duel Direct (-20 ÉN)
            </button>
            <button
              type="button"
              disabled={state.officer.credits < 350 || state.officer.energy < 15}
              onClick={() => onConfrontNemesis('ambush')}
              className="py-2.5 px-3 rounded-lg border border-[#E5A93B] bg-[#241D10] text-xs font-bold text-[#E5A93B] hover:bg-[#332917] disabled:opacity-40 flex items-center justify-center gap-1.5"
            >
              <Shield className="w-4 h-4" />
              Embuscade (350 CR · 15 ÉN)
            </button>
            <button
              type="button"
              disabled={!canRecruitNemesis || !state.ship}
              onClick={() => onConfrontNemesis('recruit')}
              className="py-2.5 px-3 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-bold hover:bg-[#4ADE80] disabled:opacity-35 flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              {!state.ship
                ? 'Vaisseau requis'
                : canRecruitNemesis
                ? 'Recruter sur la passerelle'
                : 'Affaiblir / Vaincre d’abord'}
            </button>
          </div>
        </section>
      )}

      {/* 4. DOCTRINES & SAISONS GALACTIQUES */}
      {subTab === 'doctrines' && (
        <div className="space-y-5">
          {/* Saison Galactique active */}
          <section className="rounded-xl border border-[#38BDF8]/50 bg-[#0F1B29] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-mono text-[#38BDF8]">
                  Modificateur d’Année Galactique · Année {state.officer.year} (change chaque Janvier)
                </p>
                <h2 className="font-display text-lg font-bold text-[#F8FAFC]">{yearDef.name}</h2>
              </div>
              <Flame className="w-5 h-5 text-[#E5A93B]" />
            </div>
            <p className="text-xs text-[#CBD5E1]">{yearDef.summary}</p>
            <p className="text-xs font-mono text-[#E5A93B]">{yearDef.rulesDetail}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-[#243047]">
              {GALACTIC_YEARS.map((y) => (
                <div
                  key={y.id}
                  className={`p-2.5 rounded-lg border text-xs ${
                    y.id === variety.galacticYearId
                      ? 'border-[#38BDF8] bg-[#14263B]'
                      : 'border-[#243047] bg-[#0B0E17]/60 opacity-70'
                  }`}
                >
                  <p className="font-semibold text-[#F8FAFC]">{y.name}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">{y.rulesDetail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 4 Doctrines de commandement */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                  Doctrines de Commandement &amp; Décret Mensuel
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Première adoption gratuite (600 CR pour changer). Chaque doctrine offre un Décret activable 1× par mois.
                </p>
              </div>
              {activeDoctrine && (
                <button
                  type="button"
                  disabled={variety.decreeUsedThisMonth}
                  onClick={onActivateDecree}
                  className="px-4 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-40 whitespace-nowrap flex items-center gap-1.5"
                >
                  <Zap className="w-4 h-4" />
                  {variety.decreeUsedThisMonth
                    ? 'Décret utilisé ce mois-ci'
                    : `Décret : ${activeDoctrine.decreeName}`}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {COMMAND_DOCTRINES.map((doc) => {
                const isCurrent = variety.doctrineId === doc.id;
                const switchCost = variety.doctrineId ? 600 : 0;
                const canAdopt = !isCurrent && state.officer.credits >= switchCost;

                return (
                  <div
                    key={doc.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      isCurrent
                        ? 'border-[#E5A93B] bg-[#1B1810]'
                        : 'border-[#243047] bg-[#0F1422]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#F8FAFC]">{doc.name}</h3>
                        {isCurrent && (
                          <span className="text-xs font-bold text-[#E5A93B]">Active</span>
                        )}
                      </div>
                      <p className="text-xs text-[#94A3B8]">{doc.tagline}</p>
                      <p className="text-xs font-mono text-[#34D399]">{doc.passiveSummary}</p>
                      <p className="text-xs text-[#CBD5E1] pt-1 border-t border-[#243047]">
                        <strong className="text-[#E5A93B]">Décret ({doc.decreeName}) :</strong> {doc.decreeSummary}
                      </p>
                    </div>
                    {!isCurrent && (
                      <button
                        type="button"
                        disabled={!canAdopt}
                        onClick={() => onAdoptDoctrine(doc.id)}
                        className="w-full py-2 rounded-lg border border-[#38BDF8] bg-[#101C2B] text-xs font-bold text-[#38BDF8] hover:bg-[#172A40] disabled:opacity-40"
                      >
                        {switchCost === 0 ? 'Adopter gratuitement' : `Changer de doctrine (${switchCost} CR)`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* 5. MINI-JEUX TACTIQUES EN ACCÈS DIRECT */}
      {subTab === 'minigames' && (
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Simulateur de Mini-Jeux Tactiques (10 ÉN)
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Lancez l’un des 4 défis interactifs à tout moment pour gagner des crédits, de l’XP Officier et de l’XP pour tout l’équipage — ou déclenchez-les directement depuis l’onglet Missions pour un bonus ×1,5 !
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {(Object.keys(MINIGAME_LABELS) as MiniGameKind[]).map((kind) => (
              <div
                key={kind}
                className="p-4 rounded-xl border border-[#243047] bg-[#0F1422] flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                    {MINIGAME_LABELS[kind].name}
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-1">{MINIGAME_LABELS[kind].hint}</p>
                </div>
                <button
                  type="button"
                  disabled={state.officer.energy < 10}
                  onClick={() => onLaunchPracticeMiniGame(kind)}
                  className="w-full py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-40"
                >
                  Jouer le défi (-10 ÉN)
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
