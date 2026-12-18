import React, { useEffect, useRef, useState } from 'react';
import { Check, Flame, Heart, ShieldAlert, Skull, Sparkles, Timer, X } from 'lucide-react';
import { BossFlashRound, CoOpMode, LevelDefinition, ProtagonistId } from '../types/game';
import { CharacterPortrait } from './CharacterArt';
import { sound } from '../utils/sound';

export const FLASH_LIMIT_MS = 5000;

interface BossFlashBattleProps {
  level: LevelDefinition;
  protagonistP1: ProtagonistId;
  boyName: string;
  girlName: string;
  coopMode: CoOpMode;
  onlineSlot: 'p1' | 'p2' | null;
  hearts: number;
  maxHearts: number;
  bossHp: number;
  roundIdx: number;
  stage: 'briefing' | 'answer' | 'analyze' | 'feedback' | 'victory' | 'defeat';
  selectedOptionId: 'a' | 'b' | 'c' | null;
  feedbackText: string;
  feedbackKind: 'hit' | 'block' | 'miss' | 'hurt';
  combo: number;
  score: number;
  onStartBattle: () => void;
  onFlashAnswer: (optionId: 'a' | 'b' | 'c') => void;
  onFlashDecision: (approved: boolean) => void;
  onFlashTimeout: (phase: 'answer' | 'analyze') => void;
  onRetryBoss: () => void;
  onNextLevel: () => void;
  onOpenLevels: () => void;
  onBackMenu: () => void;
}

export const BossFlashBattle: React.FC<BossFlashBattleProps> = ({
  level,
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
  selectedOptionId,
  feedbackText,
  feedbackKind,
  combo,
  score,
  onStartBattle,
  onFlashAnswer,
  onFlashDecision,
  onFlashTimeout,
  onRetryBoss,
  onNextLevel,
  onOpenLevels,
  onBackMenu,
}) => {
  const [timeLeftMs, setTimeLeftMs] = useState(FLASH_LIMIT_MS);
  const timeoutFiredRef = useRef(false);
  const lastSecondTickRef = useRef<number>(5);

  const flashRound: BossFlashRound =
    level.bossFlashRounds[roundIdx % level.bossFlashRounds.length];

  // Alternate Responder / Analyzer each flash round!
  const responderSlot: 'p1' | 'p2' = roundIdx % 2 === 0 ? 'p1' : 'p2';
  const analyzerSlot: 'p1' | 'p2' = responderSlot === 'p1' ? 'p2' : 'p1';

  const slotToWho = (slot: 'p1' | 'p2'): ProtagonistId => {
    if (slot === 'p1') return protagonistP1;
    return protagonistP1 === 'boy' ? 'girl' : 'boy';
  };
  const slotToName = (slot: 'p1' | 'p2') =>
    slotToWho(slot) === 'boy' ? boyName : girlName;

  const responderWho = slotToWho(responderSlot);
  const responderName = slotToName(responderSlot);
  const analyzerWho = slotToWho(analyzerSlot);
  const analyzerName = slotToName(analyzerSlot);

  const canAnswer = coopMode === 'local' || onlineSlot === responderSlot;
  const canAnalyze = coopMode === 'local' || onlineSlot === analyzerSlot;

  // Strict 5-second Flash Timer for Answer & Analyze stages!
  useEffect(() => {
    if (stage !== 'answer' && stage !== 'analyze') {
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
        // Only the active actor (or local host) emits timeout so online stays synced cleanly
        const isAuthoritative =
          coopMode === 'local' ||
          (stage === 'answer' ? onlineSlot === responderSlot : onlineSlot === analyzerSlot);
        if (isAuthoritative) {
          onFlashTimeout(stage);
        }
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [stage, roundIdx, coopMode, onlineSlot, responderSlot, analyzerSlot, onFlashTimeout]);

  // Keyboard hotkeys for ultra-snappy 5s Flash Round play!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stage === 'answer' && canAnswer) {
        if (e.key === '1') onFlashAnswer('a');
        else if (e.key === '2') onFlashAnswer('b');
        else if (e.key === '3') onFlashAnswer('c');
      } else if (stage === 'analyze' && canAnalyze) {
        if (e.key === 'Enter' || e.key.toLowerCase() === 'e') {
          e.preventDefault();
          onFlashDecision(true);
        } else if (e.key === 'Backspace' || e.key.toLowerCase() === 'q') {
          e.preventDefault();
          onFlashDecision(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, canAnswer, canAnalyze, onFlashAnswer, onFlashDecision]);

  const timePct = Math.max(0, Math.min(100, (timeLeftMs / FLASH_LIMIT_MS) * 100));
  const timeSecDisplay = (timeLeftMs / 1000).toFixed(1);
  const chosenOpt = flashRound.options.find((o) => o.id === selectedOptionId);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-5 bg-[#120F16]/65 backdrop-blur-[2px]">
      <div className="storybook-card modal-enter w-full max-w-2xl p-4 sm:p-6 max-h-[94dvh] overflow-y-auto forest-scroll">
        {/* Top Boss Arena Status Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-[#DFD2AC]">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#C9332B]">
              <Skull size={15} />
              <span>BOSS DO NÍVEL {level.id} · {level.title}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#3B2313] leading-tight">
              {level.mainBossName}
            </h2>
          </div>

          {/* Hearts & Combo */}
          <div className="flex items-center gap-3">
            {combo > 1 && (
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#E5A024] border border-[#3B2313] text-[#3B2313]">
                Combo ×{combo}
              </span>
            )}
            <div className="flex items-center gap-1 bg-[#FAF5E4] border-2 border-[#3B2313] px-2.5 py-1 rounded-full">
              {Array.from({ length: maxHearts }).map((_, idx) => (
                <Heart
                  key={idx}
                  size={16}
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
              <span className="text-[#6E421B]">Forma atual: {flashRound.bossForm}</span>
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
                Batalha Flash Round · Máximo 5 Segundos por Etapa!
              </div>
              <p className="text-sm font-bold leading-relaxed text-[#F5ECD2]">
                {level.mainBossTitle} ergue-se no coração de <strong>{level.biomeName}</strong>!
              </p>
              <ul className="mt-2.5 space-y-1 text-xs font-semibold text-[#E8DCB8]">
                <li>• <strong>5.0s para responder</strong> (teclas <kbd className="px-1 bg-[#5C3A21] rounded">1</kbd> <kbd className="px-1 bg-[#5C3A21] rounded">2</kbd> <kbd className="px-1 bg-[#5C3A21] rounded">3</kbd> ou clique).</li>
                <li>• <strong>5.0s para o par aprovar ou bloquear</strong> (<kbd className="px-1 bg-[#5C3A21] rounded">Enter</kbd> Aprova · <kbd className="px-1 bg-[#5C3A21] rounded">Backspace</kbd> Bloqueia).</li>
                <li>• Aprovar resposta saudável causa dano crítico! Se o par escolher uma armadilha, bloqueia antes do golpe!</li>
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

        {/* STAGE 2 & 3: LIVE 5-SECOND FLASH ROUND */}
        {(stage === 'answer' || stage === 'analyze') && (
          <div className="mt-4 space-y-3.5">
            {/* Strict 5.0s Countdown Bar */}
            <div className="p-3 rounded-2xl bg-[#2F1B0E] text-[#FFFDF5] border-2 border-[#3B2313]">
              <div className="flex items-center justify-between text-xs font-extrabold mb-1.5">
                <span className="flex items-center gap-1.5 text-[#FACC15]">
                  <Timer size={15} />
                  {stage === 'answer'
                    ? `${responderName} RESPONDE RÁPIDO!`
                    : `${analyzerName} ANALISA E DECIDE!`}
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

            {/* Boss Attack Prompt */}
            <div className="p-3.5 rounded-2xl bg-[#EFE5C3] border-2 border-[#3B2313]/40">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold text-[#6E421B] mb-1">
                <span>Ataque: {flashRound.bossForm}</span>
                <span>Ambiente: {flashRound.environment}</span>
              </div>
              <p className="text-base font-extrabold text-[#3B2313]">{flashRound.flashPrompt}</p>
            </div>

            {/* Answer Options OR Partner Approval */}
            {stage === 'answer' ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#492A0F]">
                  <CharacterPortrait who={responderWho} mood="determined" size={38} />
                  <span>
                    {canAnswer
                      ? `${responderName}, escolhe rápido (1, 2 ou 3):`
                      : `A aguardar resposta relâmpago de ${responderName}...`}
                  </span>
                </div>

                {canAnswer && (
                  <div className="grid grid-cols-1 gap-2">
                    {flashRound.options.map((opt, idx) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onFlashAnswer(opt.id);
                        }}
                        className="wood-btn wood-btn-cream justify-start text-left px-4 py-3 text-sm"
                      >
                        <span className="w-6 h-6 rounded-full bg-[#E5A024] border border-[#3B2313] text-[#3B2313] font-extrabold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-[#FFFDF5] border-2 border-[#3B2313] flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <CharacterPortrait who={responderWho} mood="determined" size={44} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-extrabold text-[#6E421B]">
                      {responderName} escolheu:
                    </div>
                    <div className="text-sm sm:text-base font-extrabold text-[#3B2313] break-words">
                      &ldquo;{chosenOpt?.label || '...'}&rdquo;
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 sm:pl-2 sm:border-l border-[#E6DCB8]">
                    <CharacterPortrait who={analyzerWho} mood="thinking" size={34} />
                    <span className="text-[11px] font-extrabold text-[#3E7A26]">
                      {analyzerName} decide
                    </span>
                  </div>
                </div>

                {!canAnalyze ? (
                  <p className="text-center text-sm font-extrabold text-[#492A0F] p-3 bg-[#EDE3BE] rounded-xl">
                    {analyzerName} está a decidir se aprova ou bloqueia...
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => onFlashDecision(false)}
                      className="wood-btn wood-btn-crimson py-3.5 px-2.5 sm:px-4 text-xs sm:text-sm"
                    >
                      <X size={17} />
                      <span>Bloquear</span>
                      <span className="hidden sm:inline">(Armadilha!)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onFlashDecision(true)}
                      className="wood-btn wood-btn-primary py-3.5 px-2.5 sm:px-4 text-xs sm:text-sm"
                    >
                      <Check size={17} />
                      <span>Aprovar</span>
                      <span className="hidden sm:inline">e Atacar!</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* STAGE 4: ROUND FEEDBACK */}
        {stage === 'feedback' && (
          <div
            className={`mt-4 p-5 rounded-2xl border-2 text-center space-y-2 ${
              feedbackKind === 'hit' || feedbackKind === 'block'
                ? 'bg-[#E1F1CE] border-[#5B8E2D] text-[#224215]'
                : feedbackKind === 'miss'
                ? 'bg-[#FEF3C7] border-[#D97706] text-[#78350F]'
                : 'bg-[#FDE2E1] border-[#C9332B] text-[#7F1D1D]'
            }`}
          >
            <div className="flex justify-center">
              {feedbackKind === 'hit' || feedbackKind === 'block' ? (
                <Sparkles size={28} />
              ) : (
                <ShieldAlert size={28} />
              )}
            </div>
            <p className="text-lg font-extrabold">{feedbackText}</p>
            <p className="text-xs font-bold opacity-85">A preparar próxima ronda relâmpago...</p>
          </div>
        )}

        {/* STAGE 5: VICTORY */}
        {stage === 'victory' && (
          <div className="mt-4 space-y-4 text-center">
            <div className="flex items-center justify-center gap-4">
              <CharacterPortrait who="boy" mood="celebrate" size={82} />
              <CharacterPortrait who="girl" mood="celebrate" size={82} />
            </div>

            <div className="p-4 rounded-2xl bg-[#E1F1CE] border-2 border-[#5B8E2D]">
              <span className="inline-block text-xs font-extrabold px-3 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] mb-1.5">
                Boss Derrotado! · {score} Pontos de Sintonia
              </span>
              <h3 className="text-2xl font-extrabold text-[#253D1B]">
                Nível {level.id} Concluído!
              </h3>
              <p className="text-sm font-bold text-[#2E4D20] mt-2 leading-relaxed">
                {level.storyOutro}
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              {level.id < 20 && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playApprove();
                    onNextLevel();
                  }}
                  className="wood-btn wood-btn-primary px-6 py-3 text-sm"
                >
                  Avançar para Nível {level.id + 1}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenLevels();
                }}
                className="wood-btn wood-btn-amber px-5 py-3 text-sm"
              >
                Mapa de Níveis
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

        {/* STAGE 6: DEFEAT */}
        {stage === 'defeat' && (
          <div className="mt-4 space-y-4 text-center">
            <div className="p-4 rounded-2xl bg-[#FDE2E1] border-2 border-[#C9332B]">
              <h3 className="text-xl font-extrabold text-[#8F1D17]">
                Os corações esgotaram-se nesta batalha!
              </h3>
              <p className="text-sm font-bold text-[#7F1D1D] mt-1.5">
                Não perderam o progresso do caminho — respirem fundo e enfrentem o Boss de novo com sintonia!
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
