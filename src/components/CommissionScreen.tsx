import { useState } from 'react';
import { Award, ChevronRight, Play, RotateCcw } from 'lucide-react';
import { ASSETS, DIVISION_OPTIONS, LEGACY_BONUSES, SPECIES_OPTIONS } from '../game/data';
import { DivisionId, LegacyRecord, SpeciesId } from '../game/types';
import { ResilientImage } from './ResilientImage';

interface CommissionScreenProps {
  hasSavedCareer: boolean;
  savedSummary?: { name: string; rank: string; stardate: string };
  legacyRecords: LegacyRecord[];
  onContinue: () => void;
  onStartNew: (params: {
    name: string;
    species: SpeciesId;
    division: DivisionId;
    legacyBonusId: string | null;
    careerMode: 'STARFLEET_ACTIVE' | 'INDEPENDENT_PIONEER';
  }) => void;
}

export function CommissionScreen({
  hasSavedCareer,
  savedSummary,
  legacyRecords,
  onContinue,
  onStartNew,
}: CommissionScreenProps) {
  const [name, setName] = useState('Elena Vance');
  const [species, setSpecies] = useState<SpeciesId>('human');
  const [division, setDivision] = useState<DivisionId>('command');
  const [careerMode, setCareerMode] = useState<'STARFLEET_ACTIVE' | 'INDEPENDENT_PIONEER'>(
    'STARFLEET_ACTIVE'
  );

  const unlockedBonuses = new Set(legacyRecords.map((r) => r.unlockedBonus));
  const [selectedLegacy, setSelectedLegacy] = useState<string | null>(
    unlockedBonuses.size > 0 ? Array.from(unlockedBonuses)[0] : null
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNew({
      name: name.trim() || 'Elena Vance',
      species,
      division,
      legacyBonusId: selectedLegacy,
      careerMode,
    });
  };

  return (
    <div className="min-h-screen command-starfield text-[#E6ECF5] flex flex-col">
      <header className="w-full border-b border-[#243047] bg-[#0B0E17]/90">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0">
            Stellar Vanguard
          </span>
          <div className="hidden md:flex items-center gap-6 text-sm text-[#94A3B8]">
            <span className="whitespace-nowrap">De Matelot à Amiral de Flotte</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">Exploration Spatiale</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">Colonies &amp; Stations Orbitales</span>
          </div>
          {hasSavedCareer && (
            <button
              type="button"
              onClick={onContinue}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#E5A93B] text-[#0B0E17] hover:bg-[#F0BA52] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Play className="w-4 h-4" />
              Reprendre la carrière
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Hero Showcase & Saved Career / Legacy */}
        <section className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="relative rounded-xl overflow-hidden border border-[#243047] bg-[#121826] min-h-[290px] flex-1 flex flex-col justify-end">
            <ResilientImage
              src={ASSETS.bridge}
              alt="Passerelle de commandement surplombant une nébuleuse"
              className="absolute inset-0 w-full h-full object-cover"
              fallbackTitle="Passerelle de commandement"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E17] via-[#0B0E17]/65 to-transparent" />
            <div className="relative p-6 lg:p-8 space-y-3">
              <p className="text-xs font-medium tracking-wide text-[#E5A93B]">
                Date Stellaire 2401.1 · Bureau d&apos;Incorporation de l&apos;Académie
              </p>
              <h1 className="font-display text-3xl lg:text-4xl font-bold text-[#F8FAFC] leading-tight">
                Débutez Matelot. Bâtissez un Vaisseau Amiral. Gouvernez un Monde.
              </h1>
              <p className="text-sm lg:text-[15px] text-[#CBD5E1] leading-relaxed max-w-xl">
                Avancez mois par mois à travers des missions narratives, des batailles spatiales et des expéditions
                planétaires. Extrayez des minerais, construisez vos propres vaisseaux, cultivez une colonie autonome
                dirigée par votre Chef et gérez une Station Orbitale financée par le trafic spatial.
              </p>
            </div>
          </div>

          {hasSavedCareer && savedSummary && (
            <div className="rounded-xl border border-[#243047] bg-[#121826] p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#94A3B8]">Carrière sauvegardée disponible</p>
                <p className="text-base font-semibold text-[#F8FAFC] mt-0.5">
                  {savedSummary.rank} {savedSummary.name} · Date Stellaire{' '}
                  <span className="font-mono tabular-nums">{savedSummary.stardate}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onContinue}
                className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#E5A93B] text-[#0B0E17] hover:bg-[#F0BA52] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                Continuer
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {legacyRecords.length > 0 && (
            <div className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#E5A93B]" />
                  Panthéon de l&apos;Héritage
                </h2>
                <span className="text-xs font-mono tabular-nums text-[#94A3B8]">
                  {legacyRecords.length} {legacyRecords.length === 1 ? 'Officier retraité' : 'Officiers retraités'}
                </span>
              </div>
              <div className="divide-y divide-[#243047]">
                {legacyRecords.slice(0, 3).map((rec) => (
                  <div key={rec.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-[#F8FAFC]">
                        {rec.finalRank} {rec.officerName}
                      </p>
                      <p className="text-xs text-[#94A3B8]">
                        {rec.flagshipName} · Colonie : {rec.colonyName}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-semibold text-[#E5A93B]">
                      {rec.score.toLocaleString()} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Officer Creation Form */}
        <section className="lg:col-span-6 rounded-xl border border-[#243047] bg-[#121826] p-6 lg:p-8 flex flex-col justify-between">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Incorporation d&apos;un Nouvel Officier</h2>
              <p className="text-sm text-[#94A3B8] mt-1">
                Personnalisez votre commandant. Évoluez avec les grades de la Flotte ou en Carrière Libre sans grade — vous pouvez basculer à tout moment.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="officer-name" className="block text-sm font-medium text-[#CBD5E1]">
                Nom de l&apos;officier
              </label>
              <input
                id="officer-name"
                type="text"
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Entrez un nom complet"
                className="w-full rounded-lg border border-[#243047] bg-[#0B0E17] px-4 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#E5A93B]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#CBD5E1]">Espèce d&apos;origine</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SPECIES_OPTIONS.map((sp) => {
                  const active = species === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setSpecies(sp.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? 'border-[#E5A93B] bg-[#182133]'
                          : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#F8FAFC]">{sp.name}</p>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{sp.origin}</p>
                      <p className="text-xs font-mono text-[#E5A93B] mt-1.5">{sp.bonusText}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#CBD5E1]">Division de départ</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DIVISION_OPTIONS.map((div) => {
                  const active = division === div.id;
                  return (
                    <button
                      key={div.id}
                      type="button"
                      onClick={() => setDivision(div.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? 'border-[#E5A93B] bg-[#182133]'
                          : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#F8FAFC]">{div.name}</p>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{div.role}</p>
                      <p className="text-xs font-mono text-[#38BDF8] mt-1.5">
                        {div.bonusText} · {div.startingCredits} CR
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {unlockedBonuses.size > 0 && (
              <div className="space-y-2">
                <span className="block text-sm font-medium text-[#CBD5E1]">Bonus de Charte d&apos;Héritage</span>
                <div className="grid grid-cols-1 gap-2">
                  {LEGACY_BONUSES.filter((b) => unlockedBonuses.has(b.id)).map((bonus) => (
                    <button
                      key={bonus.id}
                      type="button"
                      onClick={() => setSelectedLegacy(selectedLegacy === bonus.id ? null : bonus.id)}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        selectedLegacy === bonus.id
                          ? 'border-[#34D399] bg-[#142525]'
                          : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#34D399]">{bonus.name}</p>
                      <p className="text-xs text-[#CBD5E1] mt-0.5">{bonus.summary}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#CBD5E1]">Voie de carrière (modifiable à tout moment)</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCareerMode('STARFLEET_ACTIVE')}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    careerMode === 'STARFLEET_ACTIVE'
                      ? 'border-[#E5A93B] bg-[#182133]'
                      : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#F8FAFC]">Avec Grade (Flotte)</p>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Solde mensuelle, cérémonies de promotion et coffrets cadeaux de Matelot à Amiral.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setCareerMode('INDEPENDENT_PIONEER')}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    careerMode === 'INDEPENDENT_PIONEER'
                      ? 'border-[#34D399] bg-[#122422]'
                      : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#34D399]">Sans Grade (Capitaine Libre)</p>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    +450 CR départ · +20 % crédits missions · Colonisation immédiate · Tout débloqué par Niveau.
                  </p>
                </button>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="flex-1 min-w-[200px] px-5 py-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] font-semibold text-sm hover:bg-[#F0BA52] transition-colors flex items-center justify-center gap-2"
              >
                {careerMode === 'INDEPENDENT_PIONEER'
                  ? 'Débuter en Capitaine Libre (Sans Grade)'
                  : 'Débuter la carrière en tant que Matelot'}
                <ChevronRight className="w-4 h-4" />
              </button>
              {hasSavedCareer && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="px-4 py-3 rounded-lg border border-[#243047] bg-[#182133] text-sm font-medium text-[#E6ECF5] hover:border-[#3A4D6F] transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  Charger la sauvegarde
                </button>
              )}
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
