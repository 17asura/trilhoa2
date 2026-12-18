import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Flame,
  Footprints,
  MessageCircleHeart,
  Timer,
} from 'lucide-react';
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
      badge: 'Passo 1 de 4 · O Trilho e Obstáculos',
      title: 'Caminhem juntos e derrotem obstáculos',
      icon: <Footprints size={20} className="text-[#5B8E2D]" />,
      description:
        `${boyName} e ${girlName} sobem o caminho verde na floresta até à clareira do Boss. Pelo trilho aparecem obstáculos com bónus — ataquem juntos (tecla E, clique no obstáculo ou botão no ecrã) para ganhar Pontos, Corações extras ou Escudos!`,
      visual: (
        <div className="bg-[#46B62C] border-2 border-[#3B2313] rounded-2xl p-4 flex items-center justify-around relative overflow-hidden">
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#F6F0D8] border border-[#3B2313]">
              ↑ WASD / Toque
            </span>
            <CharacterPortrait who="boy" mood="determined" size={72} />
            <span className="text-xs font-extrabold text-[#FFFDF5]">{boyName}</span>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-[#FEF08A] border-2 border-[#3B2313] text-center">
            <div className="text-[11px] font-extrabold text-[#3B2313]">⚡ Obstáculo</div>
            <div className="text-[10px] font-bold text-[#6E421B]">Dá Bónus!</div>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#F6F0D8] border border-[#3B2313]">
              ↑ Setas / Espaço
            </span>
            <CharacterPortrait who="girl" mood="determined" size={72} />
            <span className="text-xs font-extrabold text-[#FFFDF5]">{girlName}</span>
          </div>
        </div>
      ),
      tip: 'Podem jogar lado a lado no mesmo ecrã ou à distância em Multiplayer Online com link de convite!',
    },
    {
      badge: 'Passo 2 de 4 · Adivinha a Escolha do Par',
      title: 'Um escolhe, o outro tenta adivinhar',
      icon: <MessageCircleHeart size={20} className="text-[#C9332B]" />,
      description:
        'Em cada marco aparece uma pergunta de escolha múltipla sobre o tema do nível. Um elemento escolhe secretamente a sua resposta; logo a seguir, o parceiro tenta adivinhar qual foi a opção escolhida!',
      visual: (
        <div className="grid grid-cols-2 gap-3 bg-[#E9DFBC] border-2 border-[#3B2313] rounded-2xl p-3.5">
          <div className="bg-[#FFFDF5] border-2 border-[#3B2313] rounded-xl p-2.5 text-center">
            <span className="inline-block text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#E5A024] border border-[#3B2313] mb-1">
              1. Escolhe
            </span>
            <p className="text-xs font-bold text-[#3B2313]">
              Responde em segredo entre 4 opções reais.
            </p>
          </div>
          <div className="bg-[#FFFDF5] border-2 border-[#3B2313] rounded-xl p-2.5 text-center">
            <span className="inline-block text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] border border-[#3B2313] mb-1">
              2. Adivinha
            </span>
            <p className="text-xs font-bold text-[#3B2313]">
              Se acertares na resposta do teu par, ganham pontos e sintonia!
            </p>
          </div>
        </div>
      ),
      tip: 'A cada início de jogo as perguntas são sorteadas de forma diferente dentro do tema do nível!',
    },
    {
      badge: 'Passo 3 de 4 · Batalha com o Boss (5s)',
      title: 'Escolha múltipla rápida em 5 segundos!',
      icon: <Timer size={20} className="text-[#E5A024]" />,
      description:
        'Na clareira final enfrentam o Boss em Flash Round: 5 segundos para o Respondedor escolher uma das 4 opções e 5 segundos para o par adivinhar! Acertar dá golpe crítico no Boss; errar ou esgotar o tempo faz perder 1 coração.',
      visual: (
        <div className="bg-[#3B2313] text-[#F6F0D8] border-2 border-[#3B2313] rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="flex items-center gap-1.5 text-[#FACC15]">
              <Flame size={15} /> FLASH BOSS (4 OPÇÕES)
            </span>
            <span className="px-2 py-0.5 rounded bg-[#C9332B] text-[#FFFDF5]">Máx 5.0s</span>
          </div>
          <div className="h-3 rounded-full bg-[#24140A] overflow-hidden border border-[#F6F0D8]/30">
            <div className="h-full w-3/4 bg-gradient-to-r from-[#5B8E2D] via-[#FACC15] to-[#C9332B]" />
          </div>
          <p className="text-xs text-[#E8DCB8] font-semibold">
            Os escudos e aumentos de dano ganhos nos obstáculos do trilho ajudam a derrotar o Boss!
          </p>
        </div>
      ),
      tip: 'No teclado podem usar rapidamente as teclas 1, 2, 3 e 4 durante a batalha contra o Boss!',
    },
    {
      badge: 'Passo 4 de 4 · 20 Temas & Loja Cosmética',
      title: 'Gasta pontos na Loja e muda de bioma',
      icon: <Coins size={20} className="text-[#E5A024]" />,
      description:
        'Todos os pontos ganhos nos marcos, obstáculos e Bosses acumulam na carteira da dupla! Passem pela Loja Cosmética no menu para comprar e equipar chapéus, trajes, companheiros e rastos visíveis no mapa.',
      visual: (
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { name: 'Chapéus', theme: 'Cogumelo & Coroa', bg: '#FDE2E1' },
            { name: 'Companheiros', theme: 'Raposa & Pirilampo', bg: '#FEF3C7' },
            { name: '20 Níveis', theme: 'Biomas & Temas', bg: '#DCECC3' },
          ].map((item) => (
            <div
              key={item.name}
              style={{ backgroundColor: item.bg }}
              className="p-2.5 rounded-xl border-2 border-[#3B2313]"
            >
              <div className="text-xs font-extrabold text-[#3B2313]">{item.name}</div>
              <div className="text-[10px] font-bold text-[#492A0F] mt-0.5">{item.theme}</div>
            </div>
          ))}
        </div>
      ),
      tip: 'Tudo pronto! Podem rever este tour ou visitar a Loja a qualquer momento pelo menu.',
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
