import {
  AlertTriangle,
  Compass,
  DoorOpen,
  Gem,
  Heart,
  LogOut,
  Package,
  Pickaxe,
  Skull,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import { RESOURCES } from '../game/data';
import { DungeonCell, ResourceId, SpaceDungeonState } from '../game/types';

interface SpaceDungeonModalProps {
  dungeon: SpaceDungeonState | null;
  open: boolean;
  onMove: (row: number, col: number) => void;
  onDescendDepth: () => void;
  onResolveRoomChoice: (choiceId: string) => void;
  onExtract: () => void;
  onClose: () => void;
}

export function SpaceDungeonModal({
  dungeon,
  open,
  onMove,
  onDescendDepth,
  onResolveRoomChoice,
  onExtract,
  onClose,
}: SpaceDungeonModalProps) {
  if (!open || !dungeon) return null;

  const isActive = dungeon.status === 'active';
  const depth = dungeon.depth || 1;
  const atEntrance = dungeon.playerRow === 0 && dungeon.playerCol === 0;
  const fullExtract = atEntrance || dungeon.bossDefeated;
  const hasPendingChoice = Boolean(dungeon.pendingRoomChoice);
  const resEntries = Object.entries(dungeon.lootResources).filter(([, v]) => (v || 0) > 0);

  const renderCellIcon = (cell: DungeonCell, isPlayer: boolean) => {
    if (isPlayer) {
      return <Compass className="w-5 h-5 text-[#38BDF8]" />;
    }
    if (!cell.revealed) {
      return <span className="text-xs font-mono text-[#475569]">?</span>;
    }
    switch (cell.kind) {
      case 'entrance':
        return <DoorOpen className="w-4 h-4 text-[#34D399]" />;
      case 'loot':
        return <Package className="w-4 h-4 text-[#E5A93B]" />;
      case 'ore':
        return <Pickaxe className="w-4 h-4 text-[#38BDF8]" />;
      case 'oxygen':
        return <Wind className="w-4 h-4 text-[#34D399]" />;
      case 'secret':
        return <Gem className="w-4 h-4 text-[#A78BFA]" />;
      case 'trap':
        return <AlertTriangle className="w-4 h-4 text-[#F87171]" />;
      case 'boss':
        return <Skull className="w-5 h-5 text-[#F87171]" />;
      default:
        return <span className="text-[10px] text-[#64748B]">·</span>;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#2C3A57] bg-[#121826] p-5 space-y-4 my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-[#243047] pb-3">
          <div>
            <p className="text-xs font-mono text-[#E5A93B]">
              Donjon Spatial 5×5 · Profondeur {depth}/3 · Difficulté {dungeon.difficulty}/5
            </p>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">{dungeon.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la carte du donjon"
            className="p-2 rounded-lg border border-[#243047] text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* HUD O2 + PV Escouade + Butin cumulé */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
          <div className="p-2.5 rounded-lg border border-[#243047] bg-[#0B0E17]">
            <span className="text-[#94A3B8] flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-[#38BDF8]" /> Oxygène
            </span>
            <p className="text-base font-bold text-[#38BDF8] mt-0.5">
              {dungeon.oxygen} / {dungeon.maxOxygen}
            </p>
          </div>
          <div className="p-2.5 rounded-lg border border-[#243047] bg-[#0B0E17]">
            <span className="text-[#94A3B8] flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-[#34D399]" /> Escouade
            </span>
            <p className="text-base font-bold text-[#34D399] mt-0.5">
              {dungeon.squadHp} / {dungeon.maxSquadHp}
            </p>
          </div>
          <div className="p-2.5 rounded-lg border border-[#243047] bg-[#0B0E17]">
            <span className="text-[#94A3B8]">Butin CR / XP</span>
            <p className="text-sm font-bold text-[#E5A93B] mt-1">
              +{dungeon.lootCredits.toLocaleString('fr-FR')} CR · +{dungeon.lootXp} XP
            </p>
          </div>
          <div className="p-2.5 rounded-lg border border-[#243047] bg-[#0B0E17]">
            <span className="text-[#94A3B8]">Rares</span>
            <p className="text-sm font-bold text-[#A78BFA] mt-1">
              {dungeon.lootCrates} caisse(s) · {dungeon.lootShards} éclat(s)
            </p>
          </div>
        </div>

        {/* Choix Tactique de Salle (chambre secrète / relique) */}
        {dungeon.pendingRoomChoice && (
          <div className="rounded-xl border border-[#A78BFA]/60 bg-[#1B142C] p-4 space-y-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-bold text-[#C4B5FD]">
                Choix Tactique de Salle
              </p>
              <h3 className="text-sm font-bold text-[#F8FAFC] mt-0.5">
                {dungeon.pendingRoomChoice.title}
              </h3>
              <p className="text-xs text-[#CBD5E1] mt-1">{dungeon.pendingRoomChoice.prompt}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {dungeon.pendingRoomChoice.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onResolveRoomChoice(opt.id)}
                  className="text-left p-3 rounded-lg border border-[#3B2E5E] hover:border-[#E5A93B] bg-[#121826] cursor-pointer"
                >
                  <p className="text-xs font-bold text-[#F8FAFC]">{opt.label}</p>
                  <p className="text-[11px] text-[#38BDF8] mt-0.5">{opt.hint}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Grille 5×5 interactive */}
        <div className="grid grid-cols-5 gap-2 p-3 rounded-xl border border-[#243047] bg-[#080B13]">
          {dungeon.cells.map((cell) => {
            const isPlayer = cell.row === dungeon.playerRow && cell.col === dungeon.playerCol;
            const dist =
              Math.abs(cell.row - dungeon.playerRow) + Math.abs(cell.col - dungeon.playerCol);
            const canStep = isActive && !hasPendingChoice && dist === 1;
            const isBossCorner = cell.row === dungeon.rows - 1 && cell.col === dungeon.cols - 1;

            return (
              <button
                key={`${cell.row}-${cell.col}`}
                type="button"
                disabled={!canStep}
                onClick={() => canStep && onMove(cell.row, cell.col)}
                className={`min-h-[58px] rounded-lg border p-1.5 flex flex-col items-center justify-center gap-1 transition-all ${
                  isPlayer
                    ? 'border-[#38BDF8] bg-[#13293F] ring-1 ring-[#38BDF8]'
                    : canStep
                    ? 'border-[#E5A93B]/75 bg-[#1B1912] hover:bg-[#262216] cursor-pointer active:scale-95'
                    : cell.revealed
                    ? 'border-[#243047] bg-[#121826]'
                    : isBossCorner
                    ? 'border-[#F87171]/40 bg-[#1B1115]'
                    : 'border-[#1A2438] bg-[#0D1220]'
                }`}
              >
                {renderCellIcon(cell, isPlayer)}
                <span className="text-[10px] leading-tight text-center text-[#94A3B8] truncate w-full">
                  {isPlayer
                    ? 'Escouade'
                    : cell.revealed
                    ? cell.kind === 'entrance'
                      ? 'Sas'
                      : cell.kind === 'boss'
                      ? 'Boss'
                      : cell.kind === 'loot'
                      ? 'Coffre'
                      : cell.kind === 'ore'
                      ? 'Minerai'
                      : cell.kind === 'oxygen'
                      ? 'O2/Soin'
                      : cell.kind === 'secret'
                      ? 'Secret'
                      : cell.kind === 'trap'
                      ? 'Piège'
                      : 'Vide'
                    : isBossCorner
                    ? 'Boss ?'
                    : canStep
                    ? 'Explorer'
                    : 'Inconnu'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Journal de la dernière salle */}
        <div className="p-3 rounded-lg border border-[#243047] bg-[#0F1422] space-y-1">
          <p className="text-xs text-[#E6ECF5] leading-relaxed">{dungeon.lastLog}</p>
          {resEntries.length > 0 && (
            <p className="text-[11px] font-mono text-[#38BDF8]">
              Minerais collectés :{' '}
              {resEntries
                .map(([id, qty]) => `+${qty} ${RESOURCES[id as ResourceId].name}`)
                .join(' · ')}
            </p>
          )}
        </div>

        {/* Actions d’extraction */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {isActive ? (
            <>
              <p className="text-xs text-[#94A3B8]">
                {fullExtract
                  ? 'Extraction complète (100 % du butin garanti) !'
                  : 'Revenez au Sas (haut-gauche) ou battez le Boss (bas-droite) pour 100 % du butin (sinon 85 %).'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {dungeon.bossDefeated && depth < 3 && (
                  <button
                    type="button"
                    onClick={onDescendDepth}
                    className="px-4 py-2.5 rounded-lg bg-[#A78BFA] text-[#0B0E17] text-xs font-bold hover:bg-[#C4B5FD] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Descendre Profondeur {depth + 1}/3 (+O2 &amp; Butin ×1,5)
                  </button>
                )}
                <button
                  type="button"
                  onClick={onExtract}
                  className="px-4 py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  {fullExtract ? 'Extraire 100 % du butin' : 'Extraction rapide (85 %)'}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onExtract}
              className="w-full py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-bold hover:bg-[#F0BA52] flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Finaliser l’évacuation et récupérer le butin sauvé (30 %)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
