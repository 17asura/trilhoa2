import React, { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Compass,
  Copy,
  Globe,
  HelpCircle,
  Link2,
  LockOpen,
  LogOut,
  Map,
  Play,
  ShoppingBag,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CoOpMode, RoomState, UserProfile } from '../types/game';
import { getLevelById } from '../data/levels';
import { CharacterPortrait } from './CharacterArt';
import { sound } from '../utils/sound';

interface MainMenuProps {
  user: UserProfile;
  coopMode: CoOpMode;
  roomState: RoomState | null;
  roomError: string;
  muted: boolean;
  onToggleMute: () => void;
  onChangeCoopMode: (mode: CoOpMode) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onUpdateRoomNames: (boyName: string, girlName: string) => void;
  onPlayLevel: (levelId: number) => void;
  onOpenLevels: () => void;
  onOpenShop: () => void;
  onOpenProtagonist: () => void;
  onOpenTour: () => void;
  onToggleUnlockAll: (val: boolean) => void;
  onLogout: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  user,
  coopMode,
  roomState,
  roomError,
  muted,
  onToggleMute,
  onChangeCoopMode,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onUpdateRoomNames,
  onPlayLevel,
  onOpenLevels,
  onOpenShop,
  onOpenProtagonist,
  onOpenTour,
  onToggleUnlockAll,
  onLogout,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [lanIps, setLanIps] = useState<string[]>([]);
  const [guestPartnerName, setGuestPartnerName] = useState('');

  const { progress } = user;
  const nextLevelId = Math.min(20, progress.unlockedLevel || 1);
  const nextLevel = getLevelById(nextLevelId);
  const completedCount = progress.completedLevels.length;

  useEffect(() => {
    fetch('/api/network-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.lanIps) setLanIps(d.lanIps);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (roomState) {
      const p2IsBoy = roomState.setup.protagonistP1 !== 'boy';
      setGuestPartnerName(p2IsBoy ? roomState.setup.boyName : roomState.setup.girlName);
    }
  }, [roomState]);

  const isOnlineGuest = coopMode === 'online' && roomState?.slot === 'p2';
  const onlinePartnerReady =
    coopMode === 'online' && roomState && roomState.hostConnected && roomState.guestConnected;

  const getInviteUrl = (code: string) => {
    const isLocalhost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const origin =
      isLocalhost && lanIps.length > 0
        ? `${window.location.protocol}//${lanIps[0]}:${window.location.port || '3000'}`
        : window.location.origin;
    return `${origin}/?sala=${code}`;
  };

  const handleCopyInvite = async (code: string) => {
    const url = getInviteUrl(code);
    try {
      await navigator.clipboard.writeText(url);
      sound.playApprove();
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      sound.playClick();
    }
  };

  const p1Name =
    (roomState ? roomState.setup.protagonistP1 : progress.protagonistP1) === 'boy'
      ? roomState?.setup.boyName || progress.boyName
      : roomState?.setup.girlName || progress.girlName;
  const p2Name =
    (roomState ? roomState.setup.protagonistP1 : progress.protagonistP1) === 'boy'
      ? roomState?.setup.girlName || progress.girlName
      : roomState?.setup.boyName || progress.boyName;

  return (
    <div className="storybook-card modal-enter w-full max-w-3xl p-4 sm:p-8 my-auto">
      {/* Top User Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-[#DFD2AC]">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-3">
            <CharacterPortrait
              who="boy"
              mood="happy"
              size={50}
              hatId={progress.equippedCosmetics.boyHat}
              outfitId={progress.equippedCosmetics.boyOutfit}
            />
            <CharacterPortrait
              who="girl"
              mood="happy"
              size={50}
              hatId={progress.equippedCosmetics.girlHat}
              outfitId={progress.equippedCosmetics.girlOutfit}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base text-[#3B2313]">{user.displayName}</span>
              {user.isGuest && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E5A024]/25 border border-[#3B2313]/25 text-[#5C4028]">
                  Convidado
                </span>
              )}
            </div>
            <div className="text-xs font-bold text-[#5C4028] flex flex-wrap items-center gap-x-1.5">
              <span>{p1Name} &amp; {p2Name}</span>
              <span>· {completedCount}/20 níveis</span>
              <span className="inline-flex items-center gap-1 text-[#92400E]">
                · <Coins size={12} /> {progress.coins} pts
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="wood-btn wood-btn-cream px-3 py-2 text-xs"
            title={muted ? 'Ativar som' : 'Silenciar som'}
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onLogout();
            }}
            className="wood-btn wood-btn-cream px-3 py-2 text-xs"
          >
            <LogOut size={15} />
            Sair
          </button>
        </div>
      </div>

      {/* Prominent Co-op Mode Selector (Local vs Remote Online) */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onChangeCoopMode('local');
          }}
          className={`p-3 rounded-2xl border-[2.5px] text-left transition-all cursor-pointer flex items-center gap-3 ${
            coopMode === 'local'
              ? 'bg-[#E1F1CE] border-[#3E7A26] shadow-sm'
              : 'bg-[#FAF5E4] border-[#3B2313]/35 hover:border-[#3B2313]'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl border-2 border-[#3B2313] flex items-center justify-center shrink-0 ${
              coopMode === 'local' ? 'bg-[#5B8E2D] text-[#FFFDF5]' : 'bg-[#EDE3BE] text-[#3B2313]'
            }`}
          >
            <Users size={20} />
          </div>
          <div>
            <div className="text-sm font-extrabold text-[#3B2313]">Mesmo Ecrã (Local)</div>
            <div className="text-[11px] font-bold text-[#5C4028]">
              2 pessoas juntas no mesmo dispositivo (WASD + Setas)
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onChangeCoopMode('online');
          }}
          className={`p-3 rounded-2xl border-[2.5px] text-left transition-all cursor-pointer flex items-center gap-3 ${
            coopMode === 'online'
              ? 'bg-[#DCEFFE] border-[#1D6396] shadow-sm'
              : 'bg-[#FAF5E4] border-[#3B2313]/35 hover:border-[#3B2313]'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl border-2 border-[#3B2313] flex items-center justify-center shrink-0 ${
              coopMode === 'online' ? 'bg-[#2274A5] text-[#FFFDF5]' : 'bg-[#EDE3BE] text-[#3B2313]'
            }`}
          >
            <Globe size={20} />
          </div>
          <div>
            <div className="text-sm font-extrabold text-[#3B2313]">Multiplayer Online (À Distância)</div>
            <div className="text-[11px] font-bold text-[#5C4028]">
              Cada um no seu telemóvel ou PC através de código ou link
            </div>
          </div>
        </button>
      </div>

      {/* Main Content Split: Chapter Card + Co-op / Online Room Card */}
      <div className="mt-4 mb-5 flex flex-col md:flex-row items-stretch gap-4">
        <div className="flex-1 bg-[#EAE0B8] border-2 border-[#3B2313] rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] border border-[#3B2313] mb-2">
              <Compass size={13} />
              Nível {nextLevel.id} de 20
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#3B2313] leading-tight">
              {nextLevel.title}
            </h1>
            <p className="text-xs font-extrabold text-[#6E421B] mt-1">
              Bioma: {nextLevel.biomeName} · Boss: {nextLevel.mainBossName}
            </p>
            <p className="text-sm text-[#4D341F] font-semibold mt-2 leading-relaxed">
              {nextLevel.storyIntro}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={Boolean(isOnlineGuest) || (coopMode === 'online' && !onlinePartnerReady)}
              onClick={() => {
                sound.playApprove();
                onPlayLevel(nextLevel.id);
              }}
              className="wood-btn wood-btn-primary px-5 py-3 text-sm sm:text-base flex-1 min-w-0 sm:min-w-[190px]"
            >
              <Play size={18} fill="currentColor" />
              {completedCount > 0 ? `Continuar Nível ${nextLevel.id}` : 'Iniciar Aventura'}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenLevels();
              }}
              className="wood-btn wood-btn-amber px-4 py-3 text-sm"
            >
              <Map size={17} />
              20 Níveis
            </button>
          </div>

          {coopMode === 'online' && !onlinePartnerReady && (
            <p className="text-xs font-bold text-[#8F1D17] mt-2">
              {isOnlineGuest
                ? 'Ligado à sala! A aguardar que o anfitrião inicie o nível...'
                : 'Cria uma sala ao lado e envia o link/código ao teu par para começarem.'}
            </p>
          )}
          {coopMode === 'online' && isOnlineGuest && onlinePartnerReady && (
            <p className="text-xs font-extrabold text-[#255918] mt-2">
              Ambos ligados! O anfitrião ({p1Name}) pode clicar em Iniciar Aventura.
            </p>
          )}
        </div>

        {/* Right Panel: Local Controls OR Remote Online Room Lobby */}
        <div className="w-full md:w-80 bg-[#FAF5E4] border-2 border-[#3B2313] rounded-2xl p-4 flex flex-col justify-between">
          {coopMode === 'local' ? (
            <div className="space-y-2.5 text-xs font-semibold text-[#5C4028]">
              <h2 className="text-base font-extrabold text-[#3B2313] flex items-center gap-1.5">
                <Users size={17} className="text-[#5B8E2D]" />
                Controlos no Mesmo Ecrã
              </h2>
              <p>
                <strong className="text-[#3B2313]">Jogador 1 ({p1Name}):</strong> teclas{' '}
                <kbd className="px-1.5 py-0.5 bg-[#E8DFC0] border border-[#3B2313]/30 rounded">
                  WASD
                </kbd>
              </p>
              <p>
                <strong className="text-[#3B2313]">Jogador 2 ({p2Name}):</strong> teclas{' '}
                <kbd className="px-1.5 py-0.5 bg-[#E8DFC0] border border-[#3B2313]/30 rounded">
                  Setas
                </kbd>
              </p>
              <p className="text-[11px] text-[#6E421B]">
                Também podem clicar no caminho ou segurar Espaço para caminharem juntos.
              </p>
              <div className="p-2.5 rounded-xl bg-[#E9F3FC] border border-[#2274A5]/40 text-[11px] text-[#184B6E] font-bold">
                Estão em sítios diferentes? Seleciona{' '}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onChangeCoopMode('online');
                  }}
                  className="underline font-extrabold cursor-pointer"
                >
                  Multiplayer Online (À Distância)
                </button>{' '}
                acima!
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              <h2 className="text-base font-extrabold text-[#3B2313] flex items-center gap-1.5">
                <Globe size={17} className="text-[#2274A5]" />
                Sala Multiplayer Online
              </h2>

              {!roomState ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onCreateRoom();
                    }}
                    className="wood-btn wood-btn-primary w-full py-2.5 text-xs"
                  >
                    Criar Sala e Gerar Convite
                  </button>
                  <div className="flex items-center gap-2 my-1">
                    <div className="flex-1 h-px bg-[#DFD2AC]" />
                    <span className="text-[11px] font-bold text-[#6E421B]">ou entrar numa sala</span>
                    <div className="flex-1 h-px bg-[#DFD2AC]" />
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      maxLength={4}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="Código (ex: A7K2)"
                      className="flex-1 min-w-0 px-2.5 py-2 rounded-xl bg-[#FFFDF5] border-2 border-[#3B2313] font-extrabold uppercase text-xs text-[#3B2313]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onJoinRoom(joinCode);
                      }}
                      disabled={joinCode.trim().length < 4}
                      className="wood-btn wood-btn-amber px-3.5 py-2 text-xs"
                    >
                      Entrar
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-3 rounded-xl bg-[#E6F2FC] border-2 border-[#2274A5] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#3B2313]">Código da Sala:</span>
                    <span className="font-extrabold text-base tracking-widest bg-[#FFFDF5] px-2.5 py-0.5 rounded-lg border-2 border-[#3B2313]">
                      {roomState.code}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyInvite(roomState.code)}
                    className="wood-btn wood-btn-amber w-full py-1.5 text-xs"
                  >
                    {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                    {copiedLink ? 'Link de convite copiado!' : 'Copiar Link de Convite'}
                  </button>

                  <div className="p-2 rounded-lg bg-[#FFFDF5]/80 border border-[#2274A5]/30 space-y-1 text-[11px] font-bold text-[#3B2313]">
                    <div className="flex items-center justify-between">
                      <span>Anfitrião ({p1Name}):</span>
                      <span className="text-[#3E7A26]">
                        {roomState.hostConnected ? 'Ligado ✓' : 'Offline'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Par à distância ({p2Name}):</span>
                      <span className={roomState.guestConnected ? 'text-[#3E7A26]' : 'text-[#B87312]'}>
                        {roomState.guestConnected ? 'Ligado ✓' : 'À espera...'}
                      </span>
                    </div>
                  </div>

                  {isOnlineGuest && (
                    <div className="flex gap-1.5 items-center pt-1">
                      <input
                        type="text"
                        maxLength={20}
                        value={guestPartnerName}
                        onChange={(e) => setGuestPartnerName(e.target.value)}
                        placeholder="Teu nome"
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#FFFDF5] border border-[#3B2313] text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const p1IsBoy = roomState.setup.protagonistP1 === 'boy';
                          onUpdateRoomNames(
                            p1IsBoy ? roomState.setup.boyName : guestPartnerName.trim() || 'Lucas',
                            p1IsBoy ? guestPartnerName.trim() || 'Clara' : roomState.setup.girlName
                          );
                        }}
                        className="wood-btn wood-btn-primary px-2.5 py-1 text-[11px]"
                      >
                        Guardar
                      </button>
                    </div>
                  )}

                  <div className="text-[10px] font-bold text-[#1B4A6B] flex items-start gap-1">
                    <Link2 size={12} className="shrink-0 mt-0.5" />
                    <span className="break-all">
                      {getInviteUrl(roomState.code)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onLeaveRoom}
                    className="text-[11px] font-extrabold text-[#C9332B] underline cursor-pointer"
                  >
                    Sair da sala
                  </button>
                </div>
              )}
              {roomError && <p className="text-[11px] font-bold text-[#C9332B]">{roomError}</p>}
            </div>
          )}

          <div className="mt-3 pt-2.5 border-t border-[#DFD2AC] flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5C4028] flex items-center gap-1">
              <LockOpen size={13} />
              Modo Livre (todos os níveis)
            </span>
            <input
              type="checkbox"
              aria-label="Desbloquear todos os 20 níveis"
              checked={progress.unlockAllMode}
              onChange={(e) => {
                sound.playClick();
                onToggleUnlockAll(e.target.checked);
              }}
              className="w-4 h-4 accent-[#5B8E2D] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Bottom Secondary Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenProtagonist();
          }}
          className="wood-btn wood-btn-cream py-2.5 px-4 text-sm"
        >
          <Sparkles size={16} className="text-[#E5A024]" />
          Protagonistas ({p1Name} &amp; {p2Name})
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenTour();
          }}
          className="wood-btn wood-btn-cream py-2.5 px-4 text-sm"
        >
          <HelpCircle size={16} className="text-[#5B8E2D]" />
          Tour Inicial (Como Jogar)
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenShop();
          }}
          className="wood-btn wood-btn-amber py-2.5 px-4 text-sm"
        >
          <ShoppingBag size={16} />
          Loja Cosmética ({progress.coins} pts)
        </button>
      </div>
    </div>
  );
};
