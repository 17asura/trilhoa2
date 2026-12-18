import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Flame, Footprints, MessageCircleHeart, Timer } from 'lucide-react';
import { ProtagonistId } from '../types/game';
import { CharacterPortrait } from './CharacterArt';
import { sound } from '../utils/sound';

interface TourModalProps {
  boyName: string;
  girlName: string;
  protagonistP1: ProtagonistId;
  onFinish: () => void;
}

export const TourModal: React.FC<TourModalProps> = ({
  boyName,
  girlName,
  onFinish,
}) => {
  const [step, setStep] = useState(0);

  const slides = [
    {
      badge: 'Passo 1 de 4 · O Trilho da Floresta',
      title: 'Caminhem lado a lado vista de cima',
      icon: <Footprints size={22} className="text-[#5B8E2D]" />,
      description:
        `${boyName} e ${girlName} avançam para cima ao longo do caminho verde na floresta. Em cada marco de pedra, o par junta-se para enfrentar um desafio real da vida a dois.`,
      visual: (
        <div className="bg-[#5B8E2D] border-2 border-[#3B2313] rounded-2xl p-4 flex items-center justify-around relative overflow-hidden">
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#F6F0D8] border border-[#3B2313]">
              ↑ WASD / Clique
            </span>
            <CharacterPortrait who="boy" mood="determined" size={76} />
            <span className="text-xs font-extrabold text-[#FFFDF5]">{boyName}</span>
          </div>
          <div className="h-24 w-0.5 border-l-2 border-dashed border-[#FFFDF5]/50" />
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#F6F0D8] border border-[#3B2313]">
              ↑ Setas / Espaço
            </span>
            <CharacterPortrait who="girl" mood="determined" size={76} />
            <span className="text-xs font-extrabold text-[#FFFDF5]">{girlName}</span>
          </div>
        </div>
      ),
      tip: 'Podem usar teclas separadas (WASD + Setas), segurar Espaço para caminhar juntos ou clicar no caminho!',
    },
    {
      badge: 'Passo 2 de 4 · Responder e Analisar',
      title: 'Um responde, o outro aprova para progredir',
      icon: <MessageCircleHeart size={22} className="text-[#C9332B]" />,
      description:
        'Em cada obstáculo do trilho, um dos elementos escolhe como reagir ao dilema (e pode escrever uma nota pessoal). O outro analisa com calma: se aprovar, a barreira abre-se e ambos avançam!',
      visual: (
        <div className="grid grid-cols-2 gap-3 bg-[#E9DFBC] border-2 border-[#3B2313] rounded-2xl p-3.5">
          <div className="bg-[#FFFDF5] border-2 border-[#3B2313] rounded-xl p-2.5 text-center">
            <span className="inline-block text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#E5A024] border border-[#3B2313] mb-1">
              1. Responde
            </span>
            <p className="text-xs font-bold text-[#3B2313]">
              Escolhe a abordagem para o problema e envia ao parceiro.
            </p>
          </div>
          <div className="bg-[#FFFDF5] border-2 border-[#3B2313] rounded-xl p-2.5 text-center">
            <span className="inline-block text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] border border-[#3B2313] mb-1">
              2. Analisa & Aprova
            </span>
            <p className="text-xs font-bold text-[#3B2313]">
              Aprova para abrir o caminho ou pede revisão se discordar.
            </p>
          </div>
        </div>
      ),
      tip: 'Os papéis de Respondedor e Analisador alternam automaticamente a cada marco da história.',
    },
    {
      badge: 'Passo 3 de 4 · Batalha com o Boss (Flash Round)',
      title: '5 segundos para responder e 5 para aprovar!',
      icon: <Timer size={22} className="text-[#E5A024]" />,
      description:
        'No topo da floresta espera o Boss do Tema! A batalha é um Flash Round intenso: o Respondedor tem no máximo 5 segundos para agir e o parceiro tem 5 segundos para aprovar boas respostas ou bloquear armadilhas!',
      visual: (
        <div className="bg-[#3B2313] text-[#F6F0D8] border-2 border-[#3B2313] rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="flex items-center gap-1.5 text-[#FACC15]">
              <Flame size={15} /> MODO FLASH RELÂMPAGO
            </span>
            <span className="px-2 py-0.5 rounded bg-[#C9332B] text-[#FFFDF5]">Máx 5.0s</span>
          </div>
          <div className="h-3 rounded-full bg-[#24140A] overflow-hidden border border-[#F6F0D8]/30">
            <div className="h-full w-3/4 bg-gradient-to-r from-[#5B8E2D] via-[#FACC15] to-[#C9332B]" />
          </div>
          <p className="text-xs text-[#E8DCB8] font-semibold">
            Aprovar resposta saudável = Golpe Crítico no Boss · Bloquear armadilha = Escudo Perfeito!
          </p>
        </div>
      ),
      tip: 'Atenção às respostas armadilha: na batalha com o Boss, o Analisador deve recusá-las antes de o tempo acabar!',
    },
    {
      badge: 'Passo 4 de 4 · 20 Níveis e Biomas',
      title: 'Cada nível traz um novo tema e cenário',
      icon: <CheckCircle2 size={22} className="text-[#5B8E2D]" />,
      description:
        'De Comunicação e Finanças até Rotina, Família, Tecnologia e Futuro: são 20 Temas completos com 200 desafios reais e Bosses inspirados em cada bioma. Podem jogar no mesmo ecrã ou ligar dois dispositivos via sala online.',
      visual: (
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { name: 'Nível 1', theme: 'Comunicação', bg: '#DCECC3' },
            { name: 'Nível 2', theme: 'Finanças', bg: '#FDE68A' },
            { name: 'Nível 3+', theme: '18 Novos Mundos', bg: '#E0F2FE' },
          ].map((item) => (
            <div
              key={item.name}
              style={{ backgroundColor: item.bg }}
              className="p-2.5 rounded-xl border-2 border-[#3B2313]"
            >
              <div className="text-xs font-extrabold text-[#3B2313]">{item.name}</div>
              <div className="text-[11px] font-bold text-[#492A0F] mt-0.5">{item.theme}</div>
            </div>
          ))}
        </div>
      ),
      tip: 'Tudo pronto! Podem rever este tour a qualquer altura no menu principal.',
    },
  ];

  const current = slides[step];

  return (
    <div className="storybook-card modal-enter w-full max-w-xl p-4 sm:p-8 my-auto">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-[#E5DDA8] border border-[#3B2313]/35 text-[#3B2313]">
          {current.icon}
          {current.badge}
        </span>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onFinish();
          }}
          className="text-xs font-extrabold text-[#6E421B] underline hover:text-[#3B2313] cursor-pointer"
        >
          Saltar tour
        </button>
      </div>

      <h2 className="text-2xl font-extrabold text-[#3B2313] leading-snug">{current.title}</h2>
      <p className="text-sm text-[#4D341F] font-semibold mt-2 mb-4 leading-relaxed">
        {current.description}
      </p>

      <div className="mb-4">{current.visual}</div>

      <p className="text-xs font-bold text-[#5C4028] bg-[#EDE3BE] border border-[#3B2313]/25 rounded-xl px-3.5 py-2.5 mb-5">
        Dica: {current.tip}
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {slides.map((_, i) => (
            <span
              key={i}
              className={`h-2.5 rounded-full transition-all ${
                i === step ? 'w-7 bg-[#5B8E2D]' : 'w-2.5 bg-[#CBBF96]'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 w-full sm:w-auto">
          {step > 0 && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setStep((s) => s - 1);
              }}
              className="wood-btn wood-btn-cream px-3.5 sm:px-4 py-2 text-xs sm:text-sm flex-1 sm:flex-initial"
            >
              <ArrowLeft size={15} />
              Anterior
            </button>
          )}
          {step < slides.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setStep((s) => s + 1);
              }}
              className="wood-btn wood-btn-primary px-4 sm:px-5 py-2 text-xs sm:text-sm flex-1 sm:flex-initial"
            >
              Seguinte
              <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                sound.playApprove();
                onFinish();
              }}
              className="wood-btn wood-btn-amber px-4 sm:px-5 py-2 text-xs sm:text-sm whitespace-nowrap flex-1 sm:flex-initial"
            >
              Começar Aventura
              <CheckCircle2 size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
