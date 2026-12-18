import React from 'react';
import { ArrowLeft, CheckCircle2, Lock, LockOpen, Play, Skull } from 'lucide-react';
import { LEVELS } from '../data/levels';
import { UserProgress } from '../types/game';
import { sound } from '../utils/sound';

interface LevelSelectProps {
  progress: UserProgress;
  onSelectLevel: (levelId: number) => void;
  onToggleUnlockAll: (val: boolean) => void;
  onBack: () => void;
}

export const LevelSelect: React.FC<LevelSelectProps> = ({
  progress,
  onSelectLevel,
  onToggleUnlockAll,
  onBack,
}) => {
  return (
    <div className="storybook-card modal-enter w-full max-w-5xl p-4 sm:p-7 max-h-[92dvh] flex flex-col my-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-[#DFD2AC]">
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
            <h2 className="text-2xl font-extrabold text-[#3B2313]">
              Mapa dos 20 Temas da Floresta
            </h2>
            <p className="text-xs font-bold text-[#5C4028]">
              200 desafios e encontros inspirados na vida a dois · 5 marcos + Batalha Flash por nível
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#3B2313] bg-[#EDE3BE] border-2 border-[#3B2313]/40 px-3 py-1.5 rounded-xl cursor-pointer">
          <LockOpen size={14} className="text-[#5B8E2D]" />
          Desbloquear todos os 20 níveis
          <input
            type="checkbox"
            checked={progress.unlockAllMode}
            onChange={(e) => {
              sound.playClick();
              onToggleUnlockAll(e.target.checked);
            }}
            className="w-4 h-4 accent-[#5B8E2D]"
          />
        </label>
      </div>

      <div className="forest-scroll overflow-y-auto pt-4 pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {LEVELS.map((lvl) => {
          const isUnlocked = progress.unlockAllMode || lvl.id <= progress.unlockedLevel;
          const isCompleted = progress.completedLevels.includes(lvl.id);
          const best = progress.bestScores[String(lvl.id)] || 0;

          return (
            <button
              key={lvl.id}
              type="button"
              disabled={!isUnlocked}
              onClick={() => {
                sound.playApprove();
                onSelectLevel(lvl.id);
              }}
              className={`level-card text-left p-3.5 sm:p-4 rounded-2xl border-[2.5px] transition-transform flex flex-col justify-between min-h-[160px] sm:min-h-[175px] ${
                isUnlocked
                  ? 'bg-[#FAF5E4] border-[#3B2313] cursor-pointer shadow-sm'
                  : 'bg-[#E1D8B8]/70 border-[#3B2313]/30 opacity-65 cursor-not-allowed'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    style={{
                      backgroundColor: isUnlocked ? lvl.palette.trailBg : '#8C846E',
                      color: '#FFFDF5',
                    }}
                    className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border border-[#3B2313]"
                  >
                    Nível {lvl.id}
                  </span>

                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#3E7A26]">
                      <CheckCircle2 size={14} />
                      Concluído
                    </span>
                  ) : !isUnlocked ? (
                    <Lock size={14} className="text-[#6E5C49]" />
                  ) : (
                    <span className="text-[11px] font-extrabold text-[#B87312]">Disponível</span>
                  )}
                </div>

                <h3 className="text-base font-extrabold text-[#3B2313] leading-snug">
                  {lvl.title}
                </h3>
                <p className="text-[11px] font-bold text-[#5C4028] mt-1">{lvl.biomeName}</p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#DFD2AC] flex items-center justify-between gap-2">
                <div className="text-[11px] font-bold text-[#6E421B] flex items-center gap-1 truncate">
                  <Skull size={12} className="shrink-0 text-[#C9332B]" />
                  <span className="truncate">{lvl.mainBossName}</span>
                </div>
                {isUnlocked && (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#3E7A26] shrink-0">
                    <Play size={12} fill="currentColor" />
                    {best > 0 ? `${best}pts` : 'Jogar'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
