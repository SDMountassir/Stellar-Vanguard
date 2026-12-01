import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Edit3,
  Eye,
  Flame,
  Leaf,
  Mountain,
  PawPrint,
  ShieldAlert,
  Sparkles,
  Thermometer,
  X,
} from 'lucide-react';
import { BIOME_LABELS } from '../game/data';
import { getResourceLabel, hydrateLivingPlanet } from '../game/livingGalaxySystems';
import { PlanetDiscoveryItem, StarNode } from '../game/types';

interface Props {
  node: StarNode;
  officerEnergy: number;
  canFoundColony: boolean;
  hasColonyAlready: boolean;
  onScanDiscovery: (nodeId: string, discoveryId: string) => void;
  onRename: (
    nodeId: string,
    newPlanetName?: string,
    discoveryId?: string,
    newDiscoveryName?: string
  ) => void;
  onOpenFoundColony: (node: StarNode) => void;
  onClose: () => void;
}

function DiscoveryIcon({ kind }: { kind: PlanetDiscoveryItem['kind'] }) {
  if (kind === 'fauna') return <PawPrint className="w-4 h-4 text-[#E5A93B]" />;
  if (kind === 'flora') return <Leaf className="w-4 h-4 text-[#34D399]" />;
  if (kind === 'mineral') return <Mountain className="w-4 h-4 text-[#38BDF8]" />;
  return <Sparkles className="w-4 h-4 text-[#C084FC]" />;
}

const KIND_LABELS: Record<PlanetDiscoveryItem['kind'], string> = {
  fauna: 'Faune',
  flora: 'Flore',
  mineral: 'Minéral',
  site: 'Site Ancien',
};

export const PlanetExplorerModal: React.FC<Props> = ({
  node,
  officerEnergy,
  canFoundColony,
  hasColonyAlready,
  onScanDiscovery,
  onRename,
  onOpenFoundColony,
  onClose,
}) => {
  const living = hydrateLivingPlanet(node);
  const [editingPlanet, setEditingPlanet] = useState(false);
  const [planetDraft, setPlanetDraft] = useState(living?.customName || node.name);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemDraft, setItemDraft] = useState('');

  if (!node.planet || !living) return null;

  const scannedCount = living.discoveries.filter((d) => d.scanned).length;
  const totalCount = living.discoveries.length;
  const pct = Math.round((scannedCount / Math.max(1, totalCount)) * 100);
  const displayName = living.customName || node.name;
  const biomeDef = BIOME_LABELS[node.planet.biome];
  const gradId = `planet_grad_${node.id.replace(/[^a-zA-Z0-9]/g, '')}`;
  const glowId = `planet_glow_${node.id.replace(/[^a-zA-Z0-9]/g, '')}`;

  const savePlanetName = () => {
    if (planetDraft.trim()) {
      onRename(node.id, planetDraft.trim());
    }
    setEditingPlanet(false);
  };

  const saveItemName = (id: string) => {
    if (itemDraft.trim()) {
      onRename(node.id, undefined, id, itemDraft.trim());
    }
    setEditingItemId(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-[#0D1321] border border-[#243047] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-[#121826] border-b border-[#243047] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-widest text-[#38BDF8] font-semibold">
              Visière d’Analyse Planétaire · Atlas Vivant
            </div>
            {editingPlanet ? (
              <div className="flex items-center gap-2 mt-1">
                <input
                  value={planetDraft}
                  onChange={(e) => setPlanetDraft(e.target.value)}
                  maxLength={32}
                  className="bg-[#0B0E17] border border-[#38BDF8] rounded-lg px-2.5 py-1 text-sm text-[#F1F5F9] focus:outline-none"
                />
                <button
                  onClick={savePlanetName}
                  className="px-3 py-1 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-xs font-bold cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 mt-0.5">
                <h2 className="text-xl font-bold text-[#F1F5F9] truncate">{displayName}</h2>
                <button
                  onClick={() => {
                    setPlanetDraft(displayName);
                    setEditingPlanet(true);
                  }}
                  title="Renommer cette planète"
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#182133] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#182133] hover:bg-[#243047] text-[#94A3B8] hover:text-[#F1F5F9] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Top Hero: Procedural Planet Globe + Environmental Readout */}
          <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5 bg-[#121826] border border-[#243047] rounded-xl p-4 items-center">
            <div className="flex flex-col items-center justify-center">
              <svg viewBox="0 0 200 180" className="w-44 h-40">
                <defs>
                  <radialGradient id={gradId} cx="35%" cy="32%" r="68%">
                    <stop offset="0%" stopColor={living.secondaryColor} />
                    <stop offset="55%" stopColor={living.primaryColor} />
                    <stop offset="100%" stopColor="#070B14" />
                  </radialGradient>
                  <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
                    <stop offset="62%" stopColor={living.atmosphereColor} stopOpacity="0.42" />
                    <stop offset="100%" stopColor={living.atmosphereColor} stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Starfield specks */}
                <circle cx="22" cy="24" r="1.2" fill="#94A3B8" opacity="0.6" />
                <circle cx="176" cy="30" r="1.4" fill="#E2E8F0" opacity="0.7" />
                <circle cx="164" cy="148" r="1.1" fill="#38BDF8" opacity="0.6" />
                <circle cx="32" cy="152" r="1" fill="#E5A93B" opacity="0.6" />

                {/* Atmosphere glow */}
                <circle cx="100" cy="90" r="76" fill={`url(#${glowId})`} />

                {/* Back ring arc */}
                {living.hasRings && (
                  <ellipse
                    cx="100"
                    cy="92"
                    rx="84"
                    ry="20"
                    fill="none"
                    stroke={living.atmosphereColor}
                    strokeWidth="6"
                    strokeOpacity="0.35"
                    transform="rotate(-14 100 92)"
                  />
                )}

                {/* Main Planet Sphere */}
                <circle cx="100" cy="90" r="54" fill={`url(#${gradId})`} stroke={living.atmosphereColor} strokeOpacity="0.45" strokeWidth="1.5" />

                {/* Procedural cloud / tectonic bands */}
                <path
                  d="M55 76 Q85 66 138 78"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.18"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M62 104 Q102 114 144 98"
                  fill="none"
                  stroke={living.secondaryColor}
                  strokeOpacity="0.28"
                  strokeWidth="6"
                  strokeLinecap="round"
                />

                {/* Front ring highlight */}
                {living.hasRings && (
                  <path
                    d="M 22 105 A 84 20 -14 0 0 178 78"
                    fill="none"
                    stroke={living.secondaryColor}
                    strokeWidth="3.5"
                    strokeOpacity="0.55"
                  />
                )}

                {/* Orbiting moons */}
                {living.moons >= 1 && <circle cx="166" cy="48" r="6" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />}
                {living.moons >= 2 && <circle cx="34" cy="128" r="4.5" fill="#94A3B8" />}
                {living.moons >= 3 && <circle cx="152" cy="138" r="3.5" fill="#E5A93B" opacity="0.85" />}
              </svg>
              <div className="text-xs text-[#94A3B8] font-mono tabular-nums mt-1">
                {biomeDef.name} · {living.moons} {living.moons > 1 ? 'lunes' : 'lune'}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-sm text-[#CBD5E1] leading-relaxed">{living.terrainDescription}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="bg-[#0B0E17] border border-[#1E293B] rounded-lg p-2.5">
                  <div className="text-[#64748B] flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-[#38BDF8]" /> Climat
                  </div>
                  <div className="font-mono tabular-nums font-bold text-[#F1F5F9] mt-0.5">
                    {living.temperatureC > 0 ? `+${living.temperatureC}°C` : `${living.temperatureC}°C`}
                  </div>
                  <div className="text-[11px] text-[#94A3B8] truncate">{living.weatherName}</div>
                </div>

                <div className="bg-[#0B0E17] border border-[#1E293B] rounded-lg p-2.5">
                  <div className="text-[#64748B] flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5 text-[#34D399]" /> Gravité
                  </div>
                  <div className="font-mono tabular-nums font-bold text-[#F1F5F9] mt-0.5">
                    {living.gravityG} G
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">Météo : {living.weatherHazard}</div>
                </div>

                <div className="bg-[#0B0E17] border border-[#1E293B] rounded-lg p-2.5">
                  <div className="text-[#64748B] flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#E5A93B]" /> Sentinelles
                  </div>
                  <div
                    className={`font-bold mt-0.5 ${
                      living.sentinelLevel === 'Agressif'
                        ? 'text-[#F87171]'
                        : living.sentinelLevel === 'Patrouilles'
                        ? 'text-[#E5A93B]'
                        : 'text-[#34D399]'
                    }`}
                  >
                    {living.sentinelLevel}
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">
                    {living.sentinelLevel === 'Agressif' ? 'Risque léger au scan' : 'Zone sûre'}
                  </div>
                </div>

                <div className="bg-[#0B0E17] border border-[#1E293B] rounded-lg p-2.5">
                  <div className="text-[#64748B] flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-[#F59E0B]" /> Potentiel
                  </div>
                  <div className="font-mono tabular-nums font-bold text-[#F1F5F9] mt-0.5">
                    Fert. {node.planet.fertility}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                    Min. {node.planet.minerals}
                  </div>
                </div>
              </div>

              {/* Atlas 100% Progress */}
              <div className="pt-1">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#CBD5E1] font-medium">
                    Catalogue Atlas : {scannedCount} / {totalCount} espèces & sites
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[#38BDF8]">{pct} %</span>
                </div>
                <div className="h-2 rounded-full bg-[#0B0E17] overflow-hidden border border-[#1E293B]">
                  <div
                    className="h-full bg-gradient-to-r from-[#38BDF8] to-[#34D399] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-[#94A3B8] mt-1">
                  {living.catalogBonusClaimed
                    ? 'Planète cataloguée à 100 % ! Prime Atlas versée et données transmises à la Bourse.'
                    : 'Scannez les 5 entrées pour encaisser la Prime Atlas (+1 Éclat, +160 XP, +950 CR et hausse Hélios Bio +14 %).'}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Visor Discoveries List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#F1F5F9] flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#38BDF8]" />
                Signaux détectés en surface
              </h3>
              <span className="text-xs font-mono tabular-nums text-[#94A3B8]">
                Énergie disponible : {officerEnergy} ÉN (6 ÉN / scan)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {living.discoveries.map((item) => {
                const label = item.customName || item.name;
                const isEditing = editingItemId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl p-3.5 border transition-colors ${
                      item.scanned
                        ? 'bg-[#121826] border-[#34D399]/40'
                        : 'bg-[#121826] border-[#243047] hover:border-[#38BDF8]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <DiscoveryIcon kind={item.kind} />
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#94A3B8]">
                            {KIND_LABELS[item.kind]} · {item.rarity}
                          </div>
                          {isEditing ? (
                            <div className="flex items-center gap-1.5 mt-1">
                              <input
                                value={itemDraft}
                                onChange={(e) => setItemDraft(e.target.value)}
                                maxLength={28}
                                className="w-36 bg-[#0B0E17] border border-[#38BDF8] rounded px-2 py-0.5 text-xs text-[#F1F5F9]"
                              />
                              <button
                                onClick={() => saveItemName(item.id)}
                                className="px-2 py-0.5 rounded bg-[#38BDF8] text-[#0B0E17] text-[11px] font-bold cursor-pointer"
                              >
                                OK
                              </button>
                            </div>
                          ) : (
                            <div className="font-semibold text-sm text-[#F1F5F9] truncate flex items-center gap-1.5">
                              <span>{item.scanned ? label : 'Signal non identifié'}</span>
                              {item.scanned && (
                                <button
                                  onClick={() => {
                                    setEditingItemId(item.id);
                                    setItemDraft(label);
                                  }}
                                  title="Baptiser cette découverte"
                                  className="text-[#64748B] hover:text-[#38BDF8] cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {item.scanned ? (
                        <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-1" />
                      ) : (
                        <button
                          onClick={() => onScanDiscovery(node.id, item.id)}
                          disabled={officerEnergy < 6}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 disabled:opacity-40 text-[#38BDF8] border border-[#38BDF8]/40 text-xs font-bold shrink-0 cursor-pointer"
                        >
                          Scanner (-6 ÉN)
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                      {item.scanned
                        ? item.description
                        : 'Utilisez votre Visière d’Analyse pour identifier ce spécimen et enregistrer ses données.'}
                    </p>

                    <div className="mt-2 pt-2 border-t border-[#1E293B] text-[11px] font-mono tabular-nums text-[#CBD5E1]">
                      +{item.rewardCredits} CR · +{item.rewardXp} XP
                      {item.resourceId && item.resourceQty
                        ? ` · +${item.resourceQty} ${getResourceLabel(item.resourceId)}`
                        : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-[#121826] border-t border-[#243047] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#94A3B8]">
            {node.planet.claimed
              ? 'Cette planète accueille déjà votre colonie.'
              : hasColonyAlready
              ? 'Vous gérez déjà une colonie capitale (fondez des avant-postes depuis la Carte).'
              : canFoundColony
              ? 'Planète prête à accueillir votre colonie capitale avec choix de site et charte.'
              : 'Accessible aux Capitaines Libres ou aux officiers Starfleet dès le grade de Capitaine.'}
          </div>
          <div className="flex items-center gap-2">
            {!node.planet.claimed && !hasColonyAlready && canFoundColony && (
              <button
                onClick={() => {
                  onClose();
                  onOpenFoundColony(node);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#E5A93B] hover:bg-[#F5BA4B] text-[#0B0E17] font-bold text-sm cursor-pointer"
              >
                Fonder une colonie ici
              </button>
            )}
            <button
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#182133] hover:bg-[#243047] text-[#F1F5F9] font-semibold text-sm cursor-pointer"
            >
              Retour en orbite
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
