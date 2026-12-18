import React, { useEffect, useRef, useState } from 'react';
import { Flame, Heart, Shield, ShieldAlert, Skull, Sparkles, Timer, Zap } from 'lucide-react';
import {
  CoOpMode,
  EquippedCosmetics,
  LevelDefinition,
  ProtagonistId,
  ThemeQuestion,
} from '../types/game';
import { CharacterPortrait } from './CharacterArt';
import { sound } from '../utils/sound';

export const FLASH_LIMIT_MS = 5000;

interface BossFlashBattleProps {
  level: LevelDefinition;
  bossQuestions: ThemeQuestion[];
  protagonistP1: ProtagonistId;
  boyName: string;
  girlName: string;
  coopMode: CoOpMode;
  onlineSlot: 'p1' | 'p2' | null;
  hearts: number;
  maxHearts: number;
  bossHp: number;
  roundIdx: number;
  stage: 'briefing' | 'choose' | 'guess' | 'feedback' | 'victory' | 'defeat';
  selectedIndex: number | null;
  guessedIndex: number | null;
  feedbackText: string;
  feedbackKind: 'hit' | 'shield' | 'hurt';
  combo: number;
  score: number;
  bossShields: number;
  bossPowerBoosts: number;
  equippedCosmetics: EquippedCosmetics;
  onStartBattle: () => void;
  onFlashChoose: (optionIndex: number) => void;
  onFlashGuess: (optionIndex: number) => void;
  onFlashTimeout: (phase: 'choose' | 'guess') => void;
  onRetryBoss: () => void;
  onNextLevel: () => void;
  onOpenShop: () => void;
  onOpenLevels: () => void;
  onBackMenu: () => void;
}

export const BossFlashBattle: React.FC<BossFlashBattleProps> = ({
  level,
  bossQuestions,
  protagonistP1,
  boyName,
  girlName,
  coopMode,
  onlineSlot,
  hearts,
  maxHearts,
  bossHp,
  roundIdx,
  stage,
  selectedIndex,
  guessedIndex,
  feedbackText,
  feedbackKind,
  combo,
  score,
  bossShields,
  bossPowerBoosts,
  equippedCosmetics,
  onStartBattle,
  onFlashChoose,
  onFlashGuess,
  onFlashTimeout,
  onRetryBoss,
  onNextLevel,
  onOpenShop,
  onOpenLevels,
  onBackMenu,
}) => {
  const [timeLeftMs, setTimeLeftMs] = useState(FLASH_LIMIT_MS);
  const timeoutFiredRef = useRef(false);
  const lastSecondTickRef = useRef<number>(5);

  const activeQuestion: ThemeQuestion =
    bossQuestions[roundIdx % bossQuestions.length] || level.questionPool[0];

  const responderSlot: 'p1' | 'p2' = roundIdx % 2 === 0 ? 'p1' : 'p2';
  const guesserSlot: 'p1' | 'p2' = responderSlot === 'p1' ? 'p2' : 'p1';

  const slotToWho = (slot: 'p1' | 'p2'): ProtagonistId => {
    if (slot === 'p1') return protagonistP1;
    return protagonistP1 === 'boy' ? 'girl' : 'boy';
  };
  const slotToName = (slot: 'p1' | 'p2') =>
    slotToWho(slot) === 'boy' ? boyName : girlName;

  const responderWho = slotToWho(responderSlot);
  const responderName = slotToName(responderSlot);
  const guesserWho = slotToWho(guesserSlot);
  const guesserName = slotToName(guesserSlot);

  const canChoose = coopMode === 'local' || onlineSlot === responderSlot;
  const canGuess = coopMode === 'local' || onlineSlot === guesserSlot;

  // Strict 5.0-second Flash Timer for Choose & Guess stages
  useEffect(() => {
    if (stage !== 'choose' && stage !== 'guess') {
      setTimeLeftMs(FLASH_LIMIT_MS);
      timeoutFiredRef.current = false;
      return;
    }

    const startTime = performance.now();
    timeoutFiredRef.current = false;
    lastSecondTickRef.current = 5;
    setTimeLeftMs(FLASH_LIMIT_MS);

    const interval = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const remaining = Math.max(0, FLASH_LIMIT_MS - elapsed);
      setTimeLeftMs(remaining);

      const secCeil = Math.ceil(remaining / 1000);
      if (secCeil < lastSecondTickRef.current && secCeil > 0) {
        lastSecondTickRef.current = secCeil;
        sound.playTick(secCeil <= 2);
      }

      if (remaining <= 0 && !timeoutFiredRef.current) {
        timeoutFiredRef.current = true;
        window.clearInterval(interval);
        const isAuthoritative =
          coopMode === 'local' ||
          (stage === 'choose' ? onlineSlot === responderSlot : onlineSlot === guesserSlot);
        if (isAuthoritative) {
          onFlashTimeout(stage);
        }
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [stage, roundIdx, coopMode, onlineSlot, responderSlot, guesserSlot, onFlashTimeout]);

  // Keyboard hotkeys 1, 2, 3, 4 for 5s Flash Round
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const keyMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 };
      if (!(e.key in keyMap)) return;
      const idx = keyMap[e.key];
      if (stage === 'choose' && canChoose) {
        onFlashChoose(idx);
      } else if (stage === 'guess' && canGuess) {
        onFlashGuess(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, canChoose, canGuess, onFlashChoose, onFlashGuess]);

  const timePct = Math.max(0, Math.min(100, (timeLeftMs / FLASH_LIMIT_MS) * 100));
  const timeSecDisplay = (timeLeftMs / 1000).toFixed(1);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-5 bg-[#120F16]/65 backdrop-blur-[2px]">
      <div className="storybook-card modal-enter w-full max-w-2xl p-4 sm:p-6 max-h-[94dvh] overflow-y-auto forest-scroll">
        {/* Top Boss Arena Status Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#DFD2AC]">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#C9332B]">
              <Skull size={15} />
              <span>BOSS DO NÍVEL {level.id} · {level.title}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#3B2313] leading-tight">
              {level.mainBossName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {bossShields > 0 && (
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#DBEAFE] border border-[#2563EB] text-[#1E3A8A] inline-flex items-center gap-1">
                <Shield size={12} /> {bossShields}
              </span>
            )}
            {bossPowerBoosts > 0 && (
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#D97706] text-[#92400E] inline-flex items-center gap-1">
                <Zap size={12} /> +{bossPowerBoosts * 15}%
              </span>
            )}
            {combo > 1 && (
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#E5A024] border border-[#3B2313] text-[#3B2313]">
                Combo ×{combo}
              </span>
            )}
            <div className="flex items-center gap-1 bg-[#FAF5E4] border-2 border-[#3B2313] px-2.5 py-1 rounded-full">
              {Array.from({ length: maxHearts }).map((_, idx) => (
                <Heart
                  key={idx}
                  size={15}
                  className={idx < hearts ? 'text-[#C9332B] fill-[#C9332B]' : 'text-[#C4B796]'}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Boss HP Bar */}
        {stage !== 'briefing' && stage !== 'victory' && stage !== 'defeat' && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#3B2313] mb-1">
              <span>Vida do Boss: {bossHp}%</span>
              <span className="text-[#6E421B] truncate ml-2">{activeQuestion.bossName}</span>
            </div>
            <div className="h-3.5 rounded-full bg-[#DED3AE] border-2 border-[#3B2313] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#C9332B] to-[#E5A024] transition-all duration-300"
                style={{ width: `${Math.max(0, bossHp)}%` }}
              />
            </div>
          </div>
        )}

        {/* STAGE 1: BRIEFING */}
        {stage === 'briefing' && (
          <div className="mt-4 space-y-4">
            <div className="p-4 rounded-2xl bg-[#3B2313] text-[#F6F0D8] border-2 border-[#3B2313]">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#FACC15] mb-1">
                <Flame size={15} />
                Batalha Flash Round · Adivinhação em 5 Segundos!
              </div>
              <p className="text-sm font-bold leading-relaxed text-[#F5ECD2]">
                {level.mainBossTitle} ergue-se em <strong>{level.biomeName}</strong>!
              </p>
              <ul className="mt-2.5 space-y-1 text-xs font-semibold text-[#E8DCB8]">
                <li>
                  • <strong>5.0s para escolher:</strong> um elemento escolhe rapidamente 1 das 4 respostas (teclas{' '}
                  <kbd className="px-1 bg-[#5C3A21] rounded">1</kbd>-<kbd className="px-1 bg-[#5C3A21] rounded">4</kbd> ou toque).
                </li>
                <li>
                  • <strong>5.0s para adivinhar:</strong> o parceiro tenta adivinhar qual opção o par acabou de escolher!
                </li>
                <li>
                  • Acertar causa <strong>dano crítico</strong> ao Boss; errar ou esgotar o tempo faz o Boss atacar!
                </li>
              </ul>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  sound.playApprove();
                  onStartBattle();
                }}
                className="wood-btn wood-btn-crimson px-6 py-3 text-base w-full sm:w-auto"
              >
                <Flame size={18} />
                Começar Batalha Flash!
              </button>
            </div>
          </div>
        )}

        {/* STAGE 2 & 3: LIVE 5-SECOND CHOOSE & GUESS */}
        {(stage === 'choose' || stage === 'guess') && (
          <div className="mt-3.5 space-y-3">
            {/* Strict 5.0s Countdown Bar */}
            <div className="p-3 rounded-2xl bg-[#2F1B0E] text-[#FFFDF5] border-2 border-[#3B2313]">
              <div className="flex items-center justify-between text-xs font-extrabold mb-1.5">
                <span className="flex items-center gap-1.5 text-[#FACC15]">
                  <Timer size={15} />
                  {stage === 'choose'
                    ? `${responderName} ESCOLHE RÁPIDO!`
                    : `${guesserName} ADIVINHA O PAR!`}
                </span>
                <span
                  className={`text-sm px-2 py-0.5 rounded font-extrabold ${
                    timeLeftMs <= 2000 ? 'bg-[#C9332B] text-white' : 'bg-[#5B8E2D] text-white'
                  }`}
                >
                  {timeSecDisplay}s / 5.0s
                </span>
              </div>
              <div className="h-3 rounded-full bg-[#190D06] overflow-hidden">
                <div
                  className={`h-full transition-none ${
                    timeLeftMs <= 1800 ? 'bg-[#EF4444]' : timeLeftMs <= 3200 ? 'bg-[#FACC15]' : 'bg-[#84CC16]'
                  }`}
                  style={{ width: `${timePct}%` }}
                />
              </div>
            </div>

            {/* Question Prompt */}
            <div className="p-3 rounded-2xl bg-[#EFE5C3] border-2 border-[#3B2313]/40">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold text-[#6E421B] mb-1">
                <span>Ambiente: {activeQuestion.environment}</span>
                {stage === 'guess' && (
                  <span className="text-[#255918]">🔒 {responderName} já escolheu!</span>
                )}
              </div>
              <p className="text-sm sm:text-base font-extrabold text-[#3B2313] leading-snug">
                {activeQuestion.prompt}
              </p>
            </div>

            {/* Active Actor & 4 Multiple Choice Buttons */}
            <div className="flex items-center gap-2.5 text-xs font-extrabold text-[#492A0F]">
              <CharacterPortrait
                who={stage === 'choose' ? responderWho : guesserWho}
                mood="determined"
                size={40}
                hatId={
                  (stage === 'choose' ? responderWho : guesserWho) === 'boy'
                    ? equippedCosmetics.boyHat
                    : equippedCosmetics.girlHat
                }
                outfitId={
                  (stage === 'choose' ? responderWho : guesserWho) === 'boy'
                    ? equippedCosmetics.boyOutfit
                    : equippedCosmetics.girlOutfit
                }
              />
              <span>
                {stage === 'choose'
                  ? canChoose
                    ? `${responderName}, escolhe rápido (1 a 4):`
                    : `${responderName} está a escolher...`
                  : canGuess
                  ? `${guesserName}, o que escolheu ${responderName}?`
                  : `${guesserName} está a tentar adivinhar...`}
              </span>
            </div>

            {((stage === 'choose' && canChoose) || (stage === 'guess' && canGuess)) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeQuestion.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (stage === 'choose') {
                        sound.playClick();
                        onFlashChoose(idx);
                      } else {
                        onFlashGuess(idx);
                      }
                    }}
                    className="wood-btn wood-btn-cream justify-start text-left px-3 py-2.5 text-xs sm:text-sm"
                  >
                    <span
                      className={`w-6 h-6 rounded-full border border-[#3B2313] font-extrabold text-xs flex items-center justify-center shrink-0 ${
                        stage === 'choose'
                          ? 'bg-[#E5A024] text-[#3B2313]'
                          : 'bg-[#5B8E2D] text-[#FFFDF5]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STAGE 4: ROUND FEEDBACK */}
        {stage === 'feedback' && (
          <div
            className={`mt-4 p-4 sm:p-5 rounded-2xl border-2 text-center space-y-2.5 ${
              feedbackKind === 'hit'
                ? 'bg-[#E1F1CE] border-[#5B8E2D] text-[#224215]'
                : feedbackKind === 'shield'
                ? 'bg-[#DBEAFE] border-[#2563EB] text-[#1E3A8A]'
                : 'bg-[#FDE2E1] border-[#C9332B] text-[#7F1D1D]'
            }`}
          >
            <div className="flex justify-center">
              {feedbackKind === 'hit' ? (
                <Sparkles size={26} />
              ) : feedbackKind === 'shield' ? (
                <Shield size={26} />
              ) : (
                <ShieldAlert size={26} />
              )}
            </div>
            <p className="text-base sm:text-lg font-extrabold">{feedbackText}</p>
            {selectedIndex !== null && (
              <div className="text-xs font-bold bg-white/65 rounded-xl p-2.5 border border-black/10 text-left space-y-1">
                <div>
                  <strong>{responderName} escolheu:</strong> {activeQuestion.options[selectedIndex]}
                </div>
                {guessedIndex !== null && (
                  <div>
                    <strong>{guesserName} palpitou:</strong> {activeQuestion.options[guessedIndex]}
                  </div>
                )}
              </div>
            )}
            <p className="text-xs font-bold opacity-85">A preparar próxima ronda relâmpago...</p>
          </div>
        )}

        {/* STAGE 5: VICTORY */}
        {stage === 'victory' && (
          <div className="mt-4 space-y-4 text-center">
            <div className="flex items-center justify-center gap-4">
              <CharacterPortrait
                who="boy"
                mood="celebrate"
                size={82}
                hatId={equippedCosmetics.boyHat}
                outfitId={equippedCosmetics.boyOutfit}
              />
              <CharacterPortrait
                who="girl"
                mood="celebrate"
                size={82}
                hatId={equippedCosmetics.girlHat}
                outfitId={equippedCosmetics.girlOutfit}
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#E1F1CE] border-2 border-[#5B8E2D]">
              <span className="inline-block text-xs font-extrabold px-3 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] mb-1.5">
                Boss Derrotado! · +{score} Pontos para a Loja
              </span>
              <h3 className="text-2xl font-extrabold text-[#253D1B]">
                Nível {level.id} Concluído!
              </h3>
              <p className="text-sm font-bold text-[#2E4D20] mt-2 leading-relaxed">
                {level.storyOutro}
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5">
              {level.id < 20 && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playApprove();
                    onNextLevel();
                  }}
                  className="wood-btn wood-btn-primary px-5 py-2.5 text-sm"
                >
                  Nível {level.id + 1}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenShop();
                }}
                className="wood-btn wood-btn-amber px-4 py-2.5 text-sm"
              >
                Loja Cosmética
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenLevels();
                }}
                className="wood-btn wood-btn-cream px-4 py-2.5 text-sm"
              >
                20 Níveis
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onBackMenu();
                }}
                className="wood-btn wood-btn-cream px-4 py-2.5 text-sm"
              >
                Menu
              </button>
            </div>
          </div>
        )}

        {/* STAGE 6: DEFEAT */}
        {stage === 'defeat' && (
          <div className="mt-4 space-y-4 text-center">
            <div className="p-4 rounded-2xl bg-[#FDE2E1] border-2 border-[#C9332B]">
              <h3 className="text-xl font-extrabold text-[#8F1D17]">
                Os corações esgotaram-se nesta batalha!
              </h3>
              <p className="text-sm font-bold text-[#7F1D1D] mt-1.5">
                Não perderam os marcos anteriores — tentem derrotar o Boss novamente!
              </p>
            </div>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.playApprove();
                  onRetryBoss();
                }}
                className="wood-btn wood-btn-crimson px-6 py-3 text-sm"
              >
                Tentar Novamente o Boss
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onBackMenu();
                }}
                className="wood-btn wood-btn-cream px-5 py-3 text-sm"
              >
                Menu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
