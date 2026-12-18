import React, { useState } from 'react';
import { ArrowLeft, Compass, ShieldCheck } from 'lucide-react';
import { EquippedCosmetics, ProtagonistId } from '../types/game';
import { CharacterPortrait } from './CharacterArt';
import { sound } from '../utils/sound';

interface ProtagonistSelectProps {
  initialP1: ProtagonistId;
  initialBoyName: string;
  initialGirlName: string;
  equippedCosmetics?: EquippedCosmetics;
  onConfirm: (data: {
    protagonistP1: ProtagonistId;
    boyName: string;
    girlName: string;
  }) => void;
  onBack?: () => void;
}

export const ProtagonistSelect: React.FC<ProtagonistSelectProps> = ({
  initialP1,
  initialBoyName,
  initialGirlName,
  equippedCosmetics,
  onConfirm,
  onBack,
}) => {
  const [p1, setP1] = useState<ProtagonistId>(initialP1);
  const [boyName, setBoyName] = useState(initialBoyName || 'Lucas');
  const [girlName, setGirlName] = useState(initialGirlName || 'Clara');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playApprove();
    onConfirm({
      protagonistP1: p1,
      boyName: boyName.trim() || 'Lucas',
      girlName: girlName.trim() || 'Clara',
    });
  };

  return (
    <form
      onSubmit={handleSave}
      className="storybook-card modal-enter w-full max-w-2xl p-4 sm:p-8 my-auto"
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        {onBack ? (
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onBack();
            }}
            className="wood-btn wood-btn-cream px-3 py-1.5 text-xs"
          >
            <ArrowLeft size={14} />
            Voltar
          </button>
        ) : (
          <span />
        )}
        <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#E5A024]/25 border border-[#3B2313]/30 text-[#492A0F]">
          Preparação da Dupla
        </span>
      </div>

      <h2 className="text-2xl sm:text-3xl font-extrabold text-center text-[#3B2313]">
        Escolham os Protagonistas
      </h2>
      <p className="text-center text-sm text-[#5C4028] font-semibold mt-1 mb-6">
        O Jogador 1 escolhe quem controla no trilho da esquerda (<kbd className="px-1.5 py-0.5 bg-[#E6DCB8] rounded border border-[#3B2313]/30 text-xs">WASD</kbd>); o Jogador 2 assume o par à direita (<kbd className="px-1.5 py-0.5 bg-[#E6DCB8] rounded border border-[#3B2313]/30 text-xs">Setas</kbd>).
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        {/* O Menino */}
        <div
          onClick={() => {
            sound.playClick();
            setP1('boy');
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setP1('boy');
            }
          }}
          className={`p-4 rounded-2xl border-[3px] transition-all cursor-pointer flex flex-col items-center text-center ${
            p1 === 'boy'
              ? 'bg-[#E5F0D2] border-[#3E7A26] shadow-md ring-2 ring-[#5B8E2D]/40'
              : 'bg-[#FAF5E4] border-[#3B2313]/40 hover:border-[#3B2313]'
          }`}
        >
          <span
            className={`text-xs font-extrabold px-3 py-0.5 rounded-full mb-2 border ${
              p1 === 'boy'
                ? 'bg-[#5B8E2D] text-[#FFFDF5] border-[#3B2313]'
                : 'bg-[#E5A024] text-[#3B2313] border-[#3B2313]'
            }`}
          >
            {p1 === 'boy' ? 'Jogador 1 (WASD)' : 'Jogador 2 (Setas)'}
          </span>

          <CharacterPortrait
            who="boy"
            mood={p1 === 'boy' ? 'celebrate' : 'happy'}
            size={108}
            hatId={equippedCosmetics?.boyHat}
            outfitId={equippedCosmetics?.boyOutfit}
          />

          <h3 className="text-xl font-extrabold text-[#3B2313] mt-2">O Menino</h3>
          <p className="text-xs text-[#5C4028] font-semibold mt-0.5 mb-3">
            Explorador da bússola dourada — atento aos detalhes e pronto para avançar em equipa.
          </p>

          <div
            className="w-full text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <label htmlFor="boy-name" className="block text-[11px] font-extrabold text-[#492A0F] mb-1">
              Nome do Menino
            </label>
            <input
              id="boy-name"
              type="text"
              maxLength={20}
              value={boyName}
              onChange={(e) => setBoyName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-[#FFFDF5] border-2 border-[#3B2313] text-sm font-bold text-[#3B2313]"
            />
          </div>
        </div>

        {/* A Menina */}
        <div
          onClick={() => {
            sound.playClick();
            setP1('girl');
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setP1('girl');
            }
          }}
          className={`p-4 rounded-2xl border-[3px] transition-all cursor-pointer flex flex-col items-center text-center ${
            p1 === 'girl'
              ? 'bg-[#FCE5D8] border-[#C94B38] shadow-md ring-2 ring-[#C94B38]/35'
              : 'bg-[#FAF5E4] border-[#3B2313]/40 hover:border-[#3B2313]'
          }`}
        >
          <span
            className={`text-xs font-extrabold px-3 py-0.5 rounded-full mb-2 border ${
              p1 === 'girl'
                ? 'bg-[#5B8E2D] text-[#FFFDF5] border-[#3B2313]'
                : 'bg-[#E5A024] text-[#3B2313] border-[#3B2313]'
            }`}
          >
            {p1 === 'girl' ? 'Jogador 1 (WASD)' : 'Jogador 2 (Setas)'}
          </span>

          <CharacterPortrait
            who="girl"
            mood={p1 === 'girl' ? 'celebrate' : 'happy'}
            size={108}
            hatId={equippedCosmetics?.girlHat}
            outfitId={equippedCosmetics?.girlOutfit}
          />

          <h3 className="text-xl font-extrabold text-[#3B2313] mt-2">A Menina</h3>
          <p className="text-xs text-[#5C4028] font-semibold mt-0.5 mb-3">
            Guardiã da flor silvestre — corajosa, empática e firme nas decisões a dois.
          </p>

          <div
            className="w-full text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <label htmlFor="girl-name" className="block text-[11px] font-extrabold text-[#492A0F] mb-1">
              Nome da Menina
            </label>
            <input
              id="girl-name"
              type="text"
              maxLength={20}
              value={girlName}
              onChange={(e) => setGirlName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-[#FFFDF5] border-2 border-[#3B2313] text-sm font-bold text-[#3B2313]"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t-2 border-[#DDD0A6]">
        <div className="flex items-center gap-2 text-xs font-bold text-[#5C4028]">
          <ShieldCheck size={16} className="text-[#5B8E2D] shrink-0" />
          <span>Em cada desafio, um escolhe a resposta e o outro tenta adivinhar para avançarem!</span>
        </div>
        <button type="submit" className="wood-btn wood-btn-primary px-6 py-3 text-base w-full sm:w-auto">
          <Compass size={18} />
          Confirmar Protagonistas
        </button>
      </div>
    </form>
  );
};
