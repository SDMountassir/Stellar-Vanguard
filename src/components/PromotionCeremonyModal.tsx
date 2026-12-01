import { useState } from 'react';
import { Award, Check, ChevronRight, Gift, Package, Shield, Sparkles, Star } from 'lucide-react';
import { RANKS, RESOURCES } from '../game/data';
import { PromotionCeremonyState, ResourceId } from '../game/types';

interface PromotionCeremonyModalProps {
  ceremony: PromotionCeremonyState | null;
  officerName: string;
  onChooseBonusAndFinish: (choiceId: string) => void;
}

export function PromotionCeremonyModal({
  ceremony,
  officerName,
  onChooseBonusAndFinish,
}: PromotionCeremonyModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

  if (!ceremony) return null;

  const oldRank = RANKS[ceremony.fromRankIndex] || RANKS[0];
  const newRank = RANKS[ceremony.toRankIndex] || RANKS[1];
  const gift = ceremony.baseGift;
  const resourceEntries = Object.entries(gift.resources).filter(([, qty]) => (qty || 0) > 0) as [
    ResourceId,
    number
  ][];

  const handleConfirmBonus = () => {
    const pick = selectedChoice || ceremony.bonusChoices[0]?.id;
    if (!pick) return;
    setStep(1);
    setSelectedChoice(null);
    onChooseBonusAndFinish(pick);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Cérémonie de promotion de la Flotte"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#E5A93B]/60 bg-[#121826] overflow-hidden my-auto shadow-2xl">
        {/* Top Sequence Progress Bar */}
        <div className="px-6 py-4 bg-[#0F1422] border-b border-[#243047] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#E5A93B]">
            <Award className="w-4 h-4 shrink-0" />
            <span>Cérémonie de promotion du Haut Commandement</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#94A3B8]">
            <span className={step === 1 ? 'text-[#E5A93B] font-bold' : step > 1 ? 'text-[#34D399]' : ''}>
              1. Décret
            </span>
            <span aria-hidden="true">/</span>
            <span className={step === 2 ? 'text-[#E5A93B] font-bold' : step > 2 ? 'text-[#34D399]' : ''}>
              2. Coffret cadeau
            </span>
            <span aria-hidden="true">/</span>
            <span className={step === 3 ? 'text-[#E5A93B] font-bold' : ''}>3. Don bonus</span>
          </div>
        </div>

        {/* STEP 1: Official Rank Promotion Sequence */}
        {step === 1 && (
          <div className="p-6 sm:p-8 space-y-6 text-center">
            <div className="mx-auto w-20 h-20 rounded-full border-2 border-[#E5A93B] bg-[#1D1A12] flex items-center justify-center">
              <Star className="w-10 h-10 text-[#E5A93B]" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-mono text-[#94A3B8]">
                Ordre officiel de la Flotte · {officerName}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] text-balance">
                Promotion au grade de {newRank.title}
              </h2>
              <p className="text-sm text-[#CBD5E1] max-w-lg mx-auto leading-relaxed">
                En reconnaissance de votre leadership et de vos états de service, le Haut Commandement vous élève au rang supérieur.
              </p>
            </div>

            {/* Rank Transition Readout */}
            <div className="rounded-xl border border-[#243047] bg-[#0F1422] p-5 flex flex-col sm:flex-row items-center justify-center gap-5">
              <div className="text-center">
                <p className="text-xs text-[#94A3B8]">Ancien grade</p>
                <p className="font-display text-base font-semibold text-[#CBD5E1] mt-0.5">{oldRank.title}</p>
                <p className="text-xs font-mono tabular-nums text-[#64748B]">
                  {oldRank.salary.toLocaleString('fr-FR')} CR / mois
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-[#E5A93B] rotate-90 sm:rotate-0 shrink-0" />
              <div className="text-center">
                <p className="text-xs text-[#E5A93B]">Nouveau grade</p>
                <p className="font-display text-xl font-bold text-[#F8FAFC] mt-0.5">{newRank.title}</p>
                <div className="flex items-center justify-center gap-1.5 my-1">
                  {Array.from({ length: Math.max(1, newRank.pips) }).map((_, idx) => (
                    <span key={idx} className="inline-block w-2.5 h-2.5 rounded-full bg-[#E5A93B]" />
                  ))}
                </div>
                <p className="text-xs font-mono tabular-nums text-[#34D399] font-semibold">
                  {newRank.salary.toLocaleString('fr-FR')} CR / mois
                </p>
              </div>
            </div>

            <p className="text-xs text-[#94A3B8] max-w-lg mx-auto">{newRank.summary}</p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-6 py-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-bold hover:bg-[#F0BA52] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Gift className="w-4 h-4" />
                Ouvrir le Coffret de Promotion
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Promotion Gift Package Reveal */}
        {step === 2 && (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#E5A93B] flex items-center gap-1.5">
                <Gift className="w-4 h-4" />
                Cadeau officiel attribué · {gift.badgeName}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">{gift.title}</h2>
              <p className="text-xs text-[#94A3B8]">
                Toutes ces récompenses sont créditées automatiquement à votre dossier d’officier.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-lg border border-[#243047] bg-[#0F1422]">
                <p className="text-xs text-[#94A3B8]">Prime de promotion</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#E5A93B] mt-1">
                  +{gift.credits.toLocaleString('fr-FR')} CR
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-[#243047] bg-[#0F1422]">
                <p className="text-xs text-[#94A3B8]">Points d’Atout (1–100)</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#38BDF8] mt-1">
                  +{gift.perkPoints} pts
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-[#243047] bg-[#0F1422]">
                <p className="text-xs text-[#94A3B8]">Points de Compétence</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#34D399] mt-1">
                  +{gift.skillPoints} pts
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-[#243047] bg-[#0F1422]">
                <p className="text-xs text-[#94A3B8]">Caisses &amp; Éclats</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#F8FAFC] mt-1">
                  +{gift.crates} caisse{gift.crates > 1 ? 's' : ''}
                  {gift.shards > 0 ? ` · +${gift.shards} éclat${gift.shards > 1 ? 's' : ''}` : ''}
                </p>
              </div>
            </div>

            {resourceEntries.length > 0 && (
              <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#CBD5E1] flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#38BDF8]" />
                  Dotation de ressources stratégiques
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono tabular-nums text-[#E6ECF5]">
                  {resourceEntries.map(([resId, qty]) => (
                    <span key={resId}>
                      +{qty} {RESOURCES[resId].name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {gift.unlockedFeature && (
              <div className="rounded-lg border border-[#34D399]/50 bg-[#10211F] p-4 flex items-start gap-3">
                <Shield className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#34D399]">Nouvel accès débloqué</p>
                  <p className="text-xs text-[#E6ECF5] mt-0.5">{gift.unlockedFeature}</p>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-6 py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-bold hover:bg-[#F0BA52] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                Choisir mon Don Bonus
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Choose 1 of 3 Ceremonial Bonus Gifts */}
        {step === 3 && (
          <div className="p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#38BDF8] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Privilège d’officier promu
              </p>
              <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
                Sélectionnez un Don de Promotion supplémentaire
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Choisissez l’avantage qui soutiendra le mieux votre prochaine phase de carrière.
              </p>
            </div>

            <div className="space-y-3">
              {ceremony.bonusChoices.map((choice) => {
                const isSelected = (selectedChoice || ceremony.bonusChoices[0].id) === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => setSelectedChoice(choice.id)}
                    className={`w-full text-left p-4 rounded-lg border transition-colors flex items-start justify-between gap-4 ${
                      isSelected
                        ? 'border-[#E5A93B] bg-[#1C2334]'
                        : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#F8FAFC]">{choice.label}</p>
                      <p className="text-xs text-[#CBD5E1]">{choice.description}</p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? 'border-[#E5A93B] bg-[#E5A93B] text-[#0B0E17]'
                          : 'border-[#3A4D6F] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleConfirmBonus}
                className="px-6 py-3 rounded-lg bg-[#34D399] text-[#0B0E17] text-sm font-bold hover:bg-[#4ADE80] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                Accepter les cadeaux &amp; terminer la cérémonie
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
