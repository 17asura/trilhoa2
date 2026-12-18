import React, { useState } from 'react';
import { Check, MessageSquareHeart, RotateCcw, Send, Sparkles, Trees } from 'lucide-react';
import { CoOpMode, PathEncounter, PathOption, ProtagonistId } from '../types/game';
import { CharacterPortrait } from './CharacterArt';
import { sound } from '../utils/sound';

interface PathEncounterOverlayProps {
  encounterIndex: number; // 0..4
  encounter: PathEncounter;
  responderWho: ProtagonistId;
  responderName: string;
  analyzerWho: ProtagonistId;
  analyzerName: string;
  coopMode: CoOpMode;
  onlineSlot: 'p1' | 'p2' | null;
  responderSlot: 'p1' | 'p2';
  analyzerSlot: 'p1' | 'p2';
  phase: 'answer' | 'analyze' | 'resolved';
  selectedOptionId: 'a' | 'b' | 'c' | null;
  personalNote: string;
  rejectionFeedback: string;
  onSelectAndSend: (optionId: 'a' | 'b' | 'c', note: string) => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
  onContinueTrail: () => void;
}

export const PathEncounterOverlay: React.FC<PathEncounterOverlayProps> = ({
  encounterIndex,
  encounter,
  responderWho,
  responderName,
  analyzerWho,
  analyzerName,
  coopMode,
  onlineSlot,
  responderSlot,
  analyzerSlot,
  phase,
  selectedOptionId,
  personalNote,
  rejectionFeedback,
  onSelectAndSend,
  onApprove,
  onReject,
  onContinueTrail,
}) => {
  const [draftOption, setDraftOption] = useState<'a' | 'b' | 'c' | null>(selectedOptionId);
  const [draftNote, setDraftNote] = useState(personalNote);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);

  const canAnswer = coopMode === 'local' || onlineSlot === responderSlot;
  const canAnalyze = coopMode === 'local' || onlineSlot === analyzerSlot;

  const chosenOption: PathOption | undefined = encounter.options.find(
    (o) => o.id === selectedOptionId
  );

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftOption || !canAnswer) return;
    sound.playClick();
    onSelectAndSend(draftOption, draftNote.trim());
  };

  const handleRejectConfirm = () => {
    if (!canAnalyze) return;
    sound.playReject();
    onReject(rejectReason.trim() || 'Vamos tentar outra abordagem que funcione para os dois.');
    setShowRejectBox(false);
    setRejectReason('');
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-5 bg-[#11200E]/55 backdrop-blur-[2px]">
      <div className="storybook-card modal-enter w-full max-w-2xl p-4 sm:p-5 max-h-[94dvh] overflow-y-auto forest-scroll">
        {/* Header Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b-2 border-[#DFD2AC]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold px-3 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] border border-[#3B2313]">
              Marco {encounterIndex + 1} de 5
            </span>
            <span className="text-xs font-extrabold px-3 py-0.5 rounded-full bg-[#E9DFBC] border border-[#3B2313]/30 text-[#492A0F] inline-flex items-center gap-1">
              <Trees size={13} />
              Ambiente: {encounter.environment}
            </span>
          </div>
          <span className="text-xs font-extrabold text-[#6E421B]">
            Desafio: {encounter.bossName}
          </span>
        </div>

        {/* Story Context & Real Relationship Problem */}
        <div className="mt-2.5 bg-[#EFE5C3] border-2 border-[#3B2313]/35 rounded-2xl p-3">
          <p className="text-xs font-bold text-[#6E421B] italic">{encounter.storyLine}</p>
          <p className="text-sm font-extrabold text-[#3B2313] mt-1">{encounter.problemText}</p>
          <p className="text-[11px] font-bold text-[#5C4028] mt-0.5">
            Efeito no trilho: {encounter.mechanicDesc}
          </p>
        </div>

        {/* Active Turn Banner */}
        <div className="mt-3 flex items-center gap-3 p-2.5 rounded-2xl bg-[#FAF5E4] border-2 border-[#3B2313]">
          <CharacterPortrait
            who={phase === 'analyze' ? analyzerWho : responderWho}
            mood={phase === 'resolved' ? 'celebrate' : 'thinking'}
            size={52}
          />
          <div className="flex-1 min-w-0">
            {phase === 'answer' && (
              <>
                <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#E5A024] text-[#3B2313] border border-[#3B2313] mb-0.5">
                  Turno de Responder · {responderName}
                </span>
                <p className="text-sm font-extrabold text-[#3B2313]">{encounter.question}</p>
              </>
            )}
            {phase === 'analyze' && (
              <>
                <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] border border-[#3B2313] mb-0.5">
                  Turno de Analisar · {analyzerName}
                </span>
                <p className="text-sm font-extrabold text-[#3B2313]">
                  {responderName} respondeu. Analisas e aprovas esta escolha para avançar?
                </p>
              </>
            )}
            {phase === 'resolved' && (
              <>
                <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] border border-[#3B2313] mb-0.5">
                  Aprovado em Sintonia!
                </span>
                <p className="text-sm font-extrabold text-[#3B2313]">
                  A barreira abriu! Podem avançar pelo trilho juntos.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Rejection Notice if Responder needs to adjust */}
        {phase === 'answer' && rejectionFeedback && (
          <div className="mt-3 p-3 rounded-xl bg-[#FDE2E1] border-2 border-[#C9332B] text-xs font-bold text-[#7F1D1D]">
            {analyzerName} pediu nova resposta: &ldquo;{rejectionFeedback}&rdquo;
          </div>
        )}

        {/* PHASE 1: RESPONDER ANSWERS */}
        {phase === 'answer' && (
          <form onSubmit={handleSend} className="mt-4 space-y-2.5">
            {!canAnswer ? (
              <div className="p-5 text-center rounded-2xl bg-[#EDE3BE] border-2 border-[#3B2313]/30">
                <p className="text-sm font-extrabold text-[#3B2313]">
                  A aguardar que {responderName} escolha a resposta...
                </p>
                <p className="text-xs font-bold text-[#5C4028] mt-1">
                  Logo de seguida serás tu a analisar e decidir se aprovas!
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {encounter.options.map((opt, idx) => {
                    const active = draftOption === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setDraftOption(opt.id);
                        }}
                        className={`w-full text-left p-3.5 rounded-xl border-2 transition-colors cursor-pointer flex items-start gap-3 ${
                          active
                            ? 'bg-[#DCECC3] border-[#3E7A26] ring-2 ring-[#5B8E2D]/35'
                            : 'bg-[#FFFDF5] border-[#3B2313]/35 hover:border-[#3B2313]'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-extrabold border border-[#3B2313] ${
                            active ? 'bg-[#5B8E2D] text-[#FFFDF5]' : 'bg-[#E9DFBC] text-[#3B2313]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="text-sm font-bold text-[#3B2313] leading-snug">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label
                    htmlFor="personal-note"
                    className="block text-xs font-extrabold text-[#5C4028] mt-3 mb-1"
                  >
                    Nota pessoal para {analyzerName} (opcional):
                  </label>
                  <input
                    id="personal-note"
                    type="text"
                    maxLength={120}
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder={`ex: "Quero tentar fazer isto mais vezes contigo"`}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FFFDF5] border-2 border-[#3B2313]/50 text-xs font-bold text-[#3B2313] focus:outline-none focus:border-[#5B8E2D]"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={!draftOption}
                    className="wood-btn wood-btn-primary px-6 py-2.5 text-sm"
                  >
                    <Send size={15} />
                    Enviar para {analyzerName} Analisar
                  </button>
                </div>
              </>
            )}
          </form>
        )}

        {/* PHASE 2: ANALYZER REVIEWS & APPROVES OR REJECTS */}
        {phase === 'analyze' && chosenOption && (
          <div className="mt-4 space-y-3.5">
            <div className="p-4 rounded-2xl bg-[#FFFDF5] border-2 border-[#3B2313]">
              <div className="text-[11px] font-extrabold text-[#6E421B] mb-1">
                Resposta escolhida por {responderName}:
              </div>
              <p className="text-base font-extrabold text-[#3B2313] leading-snug">
                &ldquo;{chosenOption.label}&rdquo;
              </p>
              {personalNote && (
                <div className="mt-2.5 pt-2 border-t border-[#E6DCB8] text-xs font-bold text-[#492A0F] flex items-center gap-1.5">
                  <MessageSquareHeart size={14} className="text-[#C9332B] shrink-0" />
                  Nota de {responderName}: &ldquo;{personalNote}&rdquo;
                </div>
              )}
            </div>

            {!canAnalyze ? (
              <div className="p-4 text-center rounded-2xl bg-[#EDE3BE] border-2 border-[#3B2313]/30">
                <p className="text-sm font-extrabold text-[#3B2313]">
                  {analyzerName} está a analisar a tua resposta...
                </p>
              </div>
            ) : (
              <>
                {showRejectBox && (
                  <div className="p-3 rounded-xl bg-[#FDE2E1]/80 border-2 border-[#C9332B] space-y-2">
                    <label
                      htmlFor="reject-reason"
                      className="block text-xs font-extrabold text-[#7F1D1D]"
                    >
                      Explica brevemente porque preferes outra resposta (opcional):
                    </label>
                    <input
                      id="reject-reason"
                      type="text"
                      maxLength={100}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="ex: Precisamos de conversar mais abertamente sobre isto"
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF5] border border-[#C9332B] text-xs font-bold text-[#3B2313]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowRejectBox(false)}
                        className="wood-btn wood-btn-cream px-3 py-1.5 text-xs"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleRejectConfirm}
                        className="wood-btn wood-btn-crimson px-4 py-1.5 text-xs"
                      >
                        Confirmar Pedido de Revisão
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setShowRejectBox(true);
                    }}
                    className="wood-btn wood-btn-crimson py-3 px-4 text-sm"
                  >
                    <RotateCcw size={16} />
                    Não Aprovar (Pedir Nova)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playApprove();
                      onApprove();
                    }}
                    className="wood-btn wood-btn-primary py-3 px-4 text-sm"
                  >
                    <Check size={17} />
                    Aprovar e Progredir
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* PHASE 3: RESOLVED INSIGHT */}
        {phase === 'resolved' && chosenOption && (
          <div className="mt-4 space-y-4">
            <div className="p-4 rounded-2xl bg-[#E1F1CE] border-2 border-[#5B8E2D]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B5918] mb-1">
                <Sparkles size={15} />
                Reflexão de Sintonia
              </div>
              <p className="text-sm font-bold text-[#253D1B] leading-relaxed">
                {chosenOption.insight}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onContinueTrail();
                }}
                className="wood-btn wood-btn-amber px-6 py-3 text-sm"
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
