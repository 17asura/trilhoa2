import React from 'react';
import { EyeOff, HeartCrack, MessageCircleHeart, Sparkles, Trees } from 'lucide-react';
import { CoOpMode, EquippedCosmetics, ProtagonistId, ThemeQuestion } from '../types/game';
import { CharacterPortrait } from './CharacterArt';
import { sound } from '../utils/sound';

interface PathEncounterOverlayProps {
  encounterIndex: number; // 0..4
  question: ThemeQuestion;
  responderWho: ProtagonistId;
  responderName: string;
  guesserWho: ProtagonistId;
  guesserName: string;
  coopMode: CoOpMode;
  onlineSlot: 'p1' | 'p2' | null;
  responderSlot: 'p1' | 'p2';
  guesserSlot: 'p1' | 'p2';
  phase: 'choose' | 'handoff' | 'guess' | 'reveal';
  selectedIndex: number | null;
  guessedIndex: number | null;
  equippedCosmetics: EquippedCosmetics;
  onResponderPick: (optionIndex: number) => void;
  onConfirmHandoff: () => void;
  onGuesserPick: (optionIndex: number) => void;
  onContinueTrail: () => void;
}

export const PathEncounterOverlay: React.FC<PathEncounterOverlayProps> = ({
  encounterIndex,
  question,
  responderWho,
  responderName,
  guesserWho,
  guesserName,
  coopMode,
  onlineSlot,
  responderSlot,
  guesserSlot,
  phase,
  selectedIndex,
  guessedIndex,
  equippedCosmetics,
  onResponderPick,
  onConfirmHandoff,
  onGuesserPick,
  onContinueTrail,
}) => {
  const canChoose = coopMode === 'local' || onlineSlot === responderSlot;
  const canGuess = coopMode === 'local' || onlineSlot === guesserSlot;
  const isMatch =
    selectedIndex !== null && guessedIndex !== null && selectedIndex === guessedIndex;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-5 bg-[#11200E]/60 backdrop-blur-[2px]">
      <div className="storybook-card modal-enter w-full max-w-2xl p-4 sm:p-5 max-h-[94dvh] overflow-y-auto forest-scroll">
        {/* Header Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b-2 border-[#DFD2AC]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold px-3 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] border border-[#3B2313]">
              Marco {encounterIndex + 1} de 5
            </span>
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#E9DFBC] border border-[#3B2313]/30 text-[#492A0F] inline-flex items-center gap-1">
              <Trees size={13} />
              {question.environment}
            </span>
          </div>
          <span className="text-xs font-extrabold text-[#6E421B]">{question.bossName}</span>
        </div>

        {/* Story & Question Prompt */}
        <div className="mt-2.5 bg-[#EFE5C3] border-2 border-[#3B2313]/35 rounded-2xl p-3">
          <p className="text-xs font-bold text-[#6E421B] italic">{question.storyLine}</p>
          <p className="text-base sm:text-lg font-extrabold text-[#3B2313] mt-1 leading-snug">
            {question.prompt}
          </p>
        </div>

        {/* Active Turn Banner */}
        <div className="mt-3 flex items-center gap-3 p-2.5 rounded-2xl bg-[#FAF5E4] border-2 border-[#3B2313]">
          <CharacterPortrait
            who={phase === 'guess' ? guesserWho : responderWho}
            mood={phase === 'reveal' ? (isMatch ? 'celebrate' : 'happy') : 'thinking'}
            size={52}
            hatId={
              (phase === 'guess' ? guesserWho : responderWho) === 'boy'
                ? equippedCosmetics.boyHat
                : equippedCosmetics.girlHat
            }
            outfitId={
              (phase === 'guess' ? guesserWho : responderWho) === 'boy'
                ? equippedCosmetics.boyOutfit
                : equippedCosmetics.girlOutfit
            }
          />
          <div className="flex-1 min-w-0">
            {phase === 'choose' && (
              <>
                <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#E5A024] text-[#3B2313] border border-[#3B2313] mb-0.5">
                  1. Responde · {responderName}
                </span>
                <p className="text-xs sm:text-sm font-extrabold text-[#3B2313]">
                  {coopMode === 'local'
                    ? `${guesserName} desvia o olhar! ${responderName}, escolhe a tua resposta secreta:`
                    : `${responderName}, escolhe a tua resposta (o teu par não vê):`}
                </p>
              </>
            )}

            {phase === 'handoff' && (
              <>
                <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#3B2313] text-[#FFFDF5] mb-0.5">
                  Escolha Secreta Guardada
                </span>
                <p className="text-xs sm:text-sm font-extrabold text-[#3B2313]">
                  Passa a vez a {guesserName} para tentar adivinhar!
                </p>
              </>
            )}

            {phase === 'guess' && (
              <>
                <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] border border-[#3B2313] mb-0.5">
                  2. Adivinha · {guesserName}
                </span>
                <p className="text-xs sm:text-sm font-extrabold text-[#3B2313]">
                  {guesserName}, qual opção achas que {responderName} escolheu?
                </p>
              </>
            )}

            {phase === 'reveal' && (
              <>
                <span
                  className={`inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border border-[#3B2313] mb-0.5 ${
                    isMatch ? 'bg-[#5B8E2D] text-[#FFFDF5]' : 'bg-[#C9332B] text-[#FFFDF5]'
                  }`}
                >
                  {isMatch ? 'Sintonia Perfeita! +150 pts' : 'Resposta Diferente! -1 Coração (+30 pts)'}
                </span>
                <p className="text-xs sm:text-sm font-extrabold text-[#3B2313]">
                  {isMatch
                    ? `Acertaste em cheio no que ${responderName} respondeu!`
                    : `Conversaram sobre diferenças — vejam o que cada um escolheu:`}
                </p>
              </>
            )}
          </div>
        </div>

        {/* PHASE 1: RESPONDER CHOOSES SECRETLY */}
        {phase === 'choose' && (
          <div className="mt-3 space-y-2">
            {!canChoose ? (
              <div className="p-5 text-center rounded-2xl bg-[#EDE3BE] border-2 border-[#3B2313]/30">
                <p className="text-sm font-extrabold text-[#3B2313]">
                  {responderName} está a escolher secretamente a sua resposta...
                </p>
                <p className="text-xs font-bold text-[#5C4028] mt-1">
                  Prepara-te: logo de seguida vais tentar adivinhar o que escolheu!
                </p>
              </div>
            ) : (
              question.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onResponderPick(idx);
                  }}
                  className="wood-btn wood-btn-cream w-full justify-start text-left p-3 text-xs sm:text-sm"
                >
                  <span className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-extrabold border border-[#3B2313] bg-[#E5A024] text-[#3B2313]">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              ))
            )}
          </div>
        )}

        {/* LOCAL PRIVACY HANDOFF */}
        {phase === 'handoff' && (
          <div className="mt-4 p-5 rounded-2xl bg-[#3B2313] text-[#FFFDF5] text-center space-y-3">
            <div className="flex justify-center text-[#FACC15]">
              <EyeOff size={32} />
            </div>
            <p className="text-base font-extrabold">
              A escolha de {responderName} está bloqueada e escondida!
            </p>
            <p className="text-xs font-semibold text-[#EADCB8]">
              Agora é a vez de {guesserName} olhar para o ecrã e tentar adivinhar.
            </p>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onConfirmHandoff();
              }}
              className="wood-btn wood-btn-amber px-6 py-2.5 text-sm"
            >
              Sou {guesserName}, quero adivinhar!
            </button>
          </div>
        )}

        {/* PHASE 2: GUESSER TRIES TO GUESS RESPONDER'S CHOICE */}
        {phase === 'guess' && (
          <div className="mt-3 space-y-2">
            {!canGuess ? (
              <div className="p-5 text-center rounded-2xl bg-[#EDE3BE] border-2 border-[#3B2313]/30">
                <p className="text-sm font-extrabold text-[#3B2313]">
                  A aguardar que {guesserName} tente adivinhar a tua escolha...
                </p>
              </div>
            ) : (
              question.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onGuesserPick(idx)}
                  className="wood-btn wood-btn-cream w-full justify-start text-left p-3 text-xs sm:text-sm"
                >
                  <span className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-extrabold border border-[#3B2313] bg-[#5B8E2D] text-[#FFFDF5]">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              ))
            )}
          </div>
        )}

        {/* PHASE 3: REVEAL & DISCUSSION TIP */}
        {phase === 'reveal' && selectedIndex !== null && guessedIndex !== null && (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#FFFDF5] border-2 border-[#3B2313]">
                <div className="text-[11px] font-extrabold text-[#6E421B] mb-0.5">
                  {responderName} escolheu:
                </div>
                <p className="text-xs sm:text-sm font-extrabold text-[#3B2313]">
                  {String.fromCharCode(65 + selectedIndex)}) {question.options[selectedIndex]}
                </p>
              </div>

              <div
                className={`p-3 rounded-xl border-2 ${
                  isMatch
                    ? 'bg-[#E1F1CE] border-[#5B8E2D]'
                    : 'bg-[#FDE2E1] border-[#C9332B]'
                }`}
              >
                <div className="text-[11px] font-extrabold text-[#3B2313] mb-0.5 flex items-center gap-1">
                  {isMatch ? (
                    <Sparkles size={13} className="text-[#3E7A26]" />
                  ) : (
                    <HeartCrack size={13} className="text-[#C9332B]" />
                  )}
                  Palpite de {guesserName}:
                </div>
                <p className="text-xs sm:text-sm font-extrabold text-[#3B2313]">
                  {String.fromCharCode(65 + guessedIndex)}) {question.options[guessedIndex]}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#E1F1CE] border-2 border-[#5B8E2D]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B5918] mb-0.5">
                <MessageCircleHeart size={14} />
                Dica de Sintonia
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#253D1B]">
                {question.discussionTip}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onContinueTrail();
                }}
                className="wood-btn wood-btn-amber px-6 py-2.5 text-sm"
              >
                Continuar pelo Trilho
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
