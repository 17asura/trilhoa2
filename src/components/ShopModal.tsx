import React, { useState } from 'react';
import { ArrowLeft, Check, Coins, Crown, Footprints, Lock, Shirt, Sparkles } from 'lucide-react';
import { COSMETIC_CATALOG } from '../data/cosmetics';
import {
  CompanionId,
  CosmeticCategory,
  CosmeticItem,
  EquippedCosmetics,
  HatId,
  OutfitId,
  TrailEffectId,
  UserProgress,
} from '../types/game';
import { CharacterPortrait } from './CharacterArt';
import { sound } from '../utils/sound';

interface ShopModalProps {
  progress: UserProgress;
  onBuyItem: (item: CosmeticItem) => void;
  onEquipCosmetics: (patch: Partial<EquippedCosmetics>) => void;
  onBack: () => void;
}

const CATEGORIES: Array<{ id: CosmeticCategory; label: string; icon: React.ReactNode }> = [
  { id: 'hat', label: 'Chapéus', icon: <Crown size={15} /> },
  { id: 'outfit', label: 'Trajes', icon: <Shirt size={15} /> },
  { id: 'companion', label: 'Companheiros', icon: <Sparkles size={15} /> },
  { id: 'trail', label: 'Rastos', icon: <Footprints size={15} /> },
];

export const ShopModal: React.FC<ShopModalProps> = ({
  progress,
  onBuyItem,
  onEquipCosmetics,
  onBack,
}) => {
  const [activeCat, setActiveCat] = useState<CosmeticCategory>('hat');
  const { coins, unlockedCosmetics, equippedCosmetics, boyName, girlName } = progress;

  const items = COSMETIC_CATALOG.filter((item) => item.category === activeCat);

  const isEquippedOnBoy = (item: CosmeticItem) =>
    item.category === 'hat'
      ? equippedCosmetics.boyHat === item.id
      : item.category === 'outfit'
      ? equippedCosmetics.boyOutfit === item.id
      : false;

  const isEquippedOnGirl = (item: CosmeticItem) =>
    item.category === 'hat'
      ? equippedCosmetics.girlHat === item.id
      : item.category === 'outfit'
      ? equippedCosmetics.girlOutfit === item.id
      : false;

  const isEquippedShared = (item: CosmeticItem) =>
    item.category === 'companion'
      ? equippedCosmetics.companion === item.id
      : item.category === 'trail'
      ? equippedCosmetics.trail === item.id
      : false;

  const handleEquipTarget = (item: CosmeticItem, target: 'boy' | 'girl' | 'both' | 'shared') => {
    sound.playApprove();
    if (item.category === 'hat') {
      const id = item.id as HatId;
      if (target === 'boy') onEquipCosmetics({ boyHat: id });
      else if (target === 'girl') onEquipCosmetics({ girlHat: id });
      else onEquipCosmetics({ boyHat: id, girlHat: id });
    } else if (item.category === 'outfit') {
      const id = item.id as OutfitId;
      if (target === 'boy') onEquipCosmetics({ boyOutfit: id });
      else if (target === 'girl') onEquipCosmetics({ girlOutfit: id });
      else onEquipCosmetics({ boyOutfit: id, girlOutfit: id });
    } else if (item.category === 'companion') {
      const current = equippedCosmetics.companion;
      onEquipCosmetics({
        companion: current === item.id ? 'none' : (item.id as CompanionId),
      });
    } else if (item.category === 'trail') {
      const current = equippedCosmetics.trail;
      onEquipCosmetics({
        trail: current === item.id ? 'classic' : (item.id as TrailEffectId),
      });
    }
  };

  return (
    <div className="storybook-card modal-enter w-full max-w-4xl p-4 sm:p-7 max-h-[92dvh] flex flex-col my-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b-2 border-[#DFD2AC]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onBack();
            }}
            className="wood-btn wood-btn-cream px-3 py-2 text-xs"
          >
            <ArrowLeft size={15} />
            Menu
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#3B2313]">
              Loja Cosmética da Floresta
            </h2>
            <p className="text-xs font-bold text-[#5C4028]">
              Usa os teus pontos ganhos em desafios e obstáculos para personalizar o par!
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FEF08A] border-2 border-[#3B2313] font-extrabold text-sm text-[#3B2313]">
          <Coins size={17} className="text-[#B45309]" />
          <span>{coins} pontos</span>
        </div>
      </div>

      {/* Live Preview Strip */}
      <div className="mt-3 p-3 rounded-2xl bg-[#E1F1CE] border-2 border-[#3B2313] flex flex-wrap items-center justify-around gap-3">
        <div className="flex items-center gap-2.5">
          <CharacterPortrait
            who="boy"
            mood="celebrate"
            size={68}
            hatId={equippedCosmetics.boyHat}
            outfitId={equippedCosmetics.boyOutfit}
          />
          <div>
            <div className="text-sm font-extrabold text-[#253D1B]">{boyName}</div>
            <div className="text-[11px] font-bold text-[#3E5C2A]">
              Equipado em tempo real
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <CharacterPortrait
            who="girl"
            mood="celebrate"
            size={68}
            hatId={equippedCosmetics.girlHat}
            outfitId={equippedCosmetics.girlOutfit}
          />
          <div>
            <div className="text-sm font-extrabold text-[#253D1B]">{girlName}</div>
            <div className="text-[11px] font-bold text-[#3E5C2A]">
              {equippedCosmetics.companion !== 'none'
                ? `Companheiro ativo`
                : 'Sem companheiro'}
              {' · '}
              {equippedCosmetics.trail !== 'classic' ? `Rasto especial` : 'Rasto clássico'}
            </div>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="mt-3 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveCat(cat.id);
            }}
            className={`wood-btn px-3.5 py-2 text-xs sm:text-sm ${
              activeCat === cat.id ? 'wood-btn-primary' : 'wood-btn-cream'
            }`}
          >
            {cat.icon}
            {cat.label}
          </button>
        ))}
      </div>

      {/* Catalog Grid */}
      <div className="forest-scroll overflow-y-auto mt-3 pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map((item) => {
          const owned = item.price === 0 || unlockedCosmetics.includes(item.id);
          const canAfford = coins >= item.price;
          const boyEq = isEquippedOnBoy(item);
          const girlEq = isEquippedOnGirl(item);
          const sharedEq = isEquippedShared(item);

          return (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-[#FAF5E4] border-2 border-[#3B2313] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-10 h-10 rounded-xl border-2 border-[#3B2313] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: item.previewColor }}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-[#3B2313]"
                      style={{ backgroundColor: item.accentColor }}
                    />
                  </div>
                  <span
                    className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                      owned
                        ? 'bg-[#DCFCE7] border-[#166534] text-[#166534]'
                        : 'bg-[#FEF3C7] border-[#92400E] text-[#92400E]'
                    }`}
                  >
                    {owned ? 'Desbloqueado' : `${item.price} pts`}
                  </span>
                </div>

                <h3 className="text-base font-extrabold text-[#3B2313] mt-2.5">{item.name}</h3>
                <p className="text-xs font-semibold text-[#5C4028] mt-1 leading-snug">
                  {item.description}
                </p>
              </div>

              {!owned ? (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    sound.playApprove();
                    onBuyItem(item);
                  }}
                  className={`wood-btn w-full py-2 text-xs ${
                    canAfford ? 'wood-btn-amber' : 'wood-btn-cream'
                  }`}
                >
                  {canAfford ? (
                    <>
                      <Coins size={14} /> Comprar ({item.price} pts)
                    </>
                  ) : (
                    <>
                      <Lock size={14} /> Faltam {item.price - coins} pts
                    </>
                  )}
                </button>
              ) : item.category === 'hat' || item.category === 'outfit' ? (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEquipTarget(item, 'boy')}
                      className={`wood-btn py-1.5 px-2 text-[11px] ${
                        boyEq ? 'wood-btn-primary' : 'wood-btn-cream'
                      }`}
                    >
                      {boyEq && <Check size={12} />}
                      {boyName}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEquipTarget(item, 'girl')}
                      className={`wood-btn py-1.5 px-2 text-[11px] ${
                        girlEq ? 'wood-btn-primary' : 'wood-btn-cream'
                      }`}
                    >
                      {girlEq && <Check size={12} />}
                      {girlName}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleEquipTarget(item, 'both')}
                    className={`wood-btn w-full py-1.5 text-[11px] ${
                      boyEq && girlEq ? 'wood-btn-amber' : 'wood-btn-cream'
                    }`}
                  >
                    {boyEq && girlEq ? 'Equipado nos Dois ✓' : 'Equipar nos Dois'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleEquipTarget(item, 'shared')}
                  className={`wood-btn w-full py-2 text-xs ${
                    sharedEq ? 'wood-btn-primary' : 'wood-btn-amber'
                  }`}
                >
                  {sharedEq ? (
                    <>
                      <Check size={14} /> Equipado (Tocar para tirar)
                    </>
                  ) : (
                    'Equipar na Equipa'
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
