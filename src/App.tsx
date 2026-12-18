import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Copy,
  Globe,
  Heart,
  HelpCircle,
  Home,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CoOpMode,
  GameScreen,
  ProtagonistId,
  RoomState,
  UserProfile,
  UserProgress,
} from './types/game';
import { getLevelById } from './data/levels';
import {
  fetchSessionUser,
  loadLocalFallbackUser,
  logoutAccount,
  persistProgress,
  saveLocalFallbackUser,
} from './utils/api';
import { sound } from './utils/sound';
import { ForestBackdrop } from './components/ForestBackdrop';
import { LoginScreen } from './components/LoginScreen';
import { MainMenu } from './components/MainMenu';
import { ProtagonistSelect } from './components/ProtagonistSelect';
import { TourModal } from './components/TourModal';
import { LevelSelect } from './components/LevelSelect';
import { CanvasVisualPulse, ForestCanvas } from './engine/ForestCanvas';
import { PathEncounterOverlay } from './components/PathEncounterOverlay';
import { BossFlashBattle } from './components/BossFlashBattle';

interface ActivePathState {
  index: number;
  phase: 'answer' | 'analyze' | 'resolved';
  selectedOptionId: 'a' | 'b' | 'c' | null;
  personalNote: string;
  rejectionFeedback: string;
}

interface BossBattleState {
  stage: 'briefing' | 'answer' | 'analyze' | 'feedback' | 'victory' | 'defeat';
  bossHp: number;
  hearts: number;
  roundIdx: number;
  selectedOptionId: 'a' | 'b' | 'c' | null;
  feedbackText: string;
  feedbackKind: 'hit' | 'block' | 'miss' | 'hurt';
  combo: number;
}

const MAX_HEARTS = 4;

export function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [screen, setScreen] = useState<GameScreen>('login');
  const [pendingOnboarding, setPendingOnboarding] = useState(false);

  const [coopMode, setCoopMode] = useState<CoOpMode>('local');
  const [inviteRoomCode, setInviteRoomCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('sala') || '').trim().toUpperCase().slice(0, 4);
  });
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [roomError, setRoomError] = useState('');
  const [copiedHudLink, setCopiedHudLink] = useState(false);
  const [remoteP2Pos, setRemoteP2Pos] = useState<{
    x: number;
    y: number;
    facingAngle: number;
    isMoving: boolean;
  } | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const [muted, setMuted] = useState(false);
  const [activeLevelId, setActiveLevelId] = useState(1);
  const [clearedCheckpoints, setClearedCheckpoints] = useState<number[]>([]);
  const [levelScore, setLevelScore] = useState(0);
  const [storyBannerOpen, setStoryBannerOpen] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [autoAdvancePressed, setAutoAdvancePressed] = useState(false);
  const [visualPulse, setVisualPulse] = useState<CanvasVisualPulse | null>(null);
  const [inGameTourOpen, setInGameTourOpen] = useState(false);

  const [pathEncounter, setPathEncounter] = useState<ActivePathState | null>(null);
  const [bossBattle, setBossBattle] = useState<BossBattleState | null>(null);

  const bossFeedbackTimerRef = useRef<number | null>(null);

  const triggerPulse = useCallback((kind: CanvasVisualPulse['kind']) => {
    setVisualPulse({ id: Date.now() + Math.random(), kind });
  }, []);

  // Restore session on startup
  useEffect(() => {
    let active = true;
    (async () => {
      const remoteUser = await fetchSessionUser();
      if (!active) return;
      if (remoteUser) {
        setUser(remoteUser);
        setScreen(remoteUser.progress.tourCompleted ? 'menu' : 'protagonist');
        setPendingOnboarding(!remoteUser.progress.tourCompleted);
      } else {
        const cached = loadLocalFallbackUser();
        if (cached) {
          saveLocalFallbackUser(null);
        }
        setScreen('login');
      }
      setBooting(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const updateProgress = useCallback(async (patch: Partial<UserProgress>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated: UserProfile = {
        ...prev,
        progress: {
          ...prev.progress,
          ...patch,
        },
      };
      saveLocalFallbackUser(updated);
      return updated;
    });
    try {
      const serverUser = await persistProgress(patch);
      if (serverUser) {
        setUser(serverUser);
      }
    } catch {
      // Keep local progress if offline
    }
  }, []);

  const startLevel = useCallback(
    (levelId: number, broadcast = true) => {
      if (bossFeedbackTimerRef.current) {
        window.clearTimeout(bossFeedbackTimerRef.current);
      }
      setActiveLevelId(levelId);
      setClearedCheckpoints([]);
      setLevelScore(0);
      setPathEncounter(null);
      setBossBattle(null);
      setStoryBannerOpen(true);
      setResetToken((t) => t + 1);
      setScreen('playing');

      if (broadcast && coopMode === 'online' && wsRef.current?.readyState === 1) {
        wsRef.current.send(
          JSON.stringify({ type: 'game_event', event: 'start_level', levelId })
        );
      }
    },
    [coopMode]
  );

  // Ref for incoming WebSocket events to always see latest handlers
  const wsHandlerRef = useRef<(msg: Record<string, unknown>) => void>(() => {});

  const ensureSocket = useCallback((): Promise<WebSocket> => {
    if (wsRef.current && wsRef.current.readyState === 1) {
      return Promise.resolve(wsRef.current);
    }
    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;
      ws.onopen = () => resolve(ws);
      ws.onerror = () => reject(new Error('Falha ao ligar ao servidor de salas.'));
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          wsHandlerRef.current(msg);
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        setRoomState(null);
      };
    });
  }, []);

  const sendGameEvent = useCallback((event: string, payload: Record<string, unknown> = {}) => {
    if (wsRef.current && wsRef.current.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'game_event', event, ...payload }));
    }
  }, []);

  const currentLevel = getLevelById(activeLevelId);

  const protagonistP1: ProtagonistId =
    coopMode === 'online' && roomState
      ? roomState.setup.protagonistP1
      : user?.progress.protagonistP1 || 'boy';

  const boyName =
    coopMode === 'online' && roomState
      ? roomState.setup.boyName
      : user?.progress.boyName || 'Lucas';

  const girlName =
    coopMode === 'online' && roomState
      ? roomState.setup.girlName
      : user?.progress.girlName || 'Clara';

  const onlineSlot = coopMode === 'online' && roomState ? roomState.slot : null;

  const slotToWho = (slot: 'p1' | 'p2'): ProtagonistId => {
    if (slot === 'p1') return protagonistP1;
    return protagonistP1 === 'boy' ? 'girl' : 'boy';
  };
  const slotToName = (slot: 'p1' | 'p2') =>
    slotToWho(slot) === 'boy' ? boyName : girlName;

  // Path Encounter Handlers
  const handleReachCheckpoint = useCallback(
    (idx: number, fromRemote = false) => {
      setStoryBannerOpen(false);
      setPathEncounter((prev) => {
        if (prev && prev.index === idx) return prev;
        return {
          index: idx,
          phase: 'answer',
          selectedOptionId: null,
          personalNote: '',
          rejectionFeedback: '',
        };
      });
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('reach_checkpoint', { idx });
      }
    },
    [coopMode, sendGameEvent]
  );

  const handlePathSelectAndSend = useCallback(
    (optionId: 'a' | 'b' | 'c', note: string, fromRemote = false) => {
      setPathEncounter((prev) =>
        prev
          ? {
              ...prev,
              phase: 'analyze',
              selectedOptionId: optionId,
              personalNote: note,
              rejectionFeedback: '',
            }
          : prev
      );
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('path_answer', { optionId, note });
      }
    },
    [coopMode, sendGameEvent]
  );

  const handlePathApprove = useCallback(
    (fromRemote = false) => {
      setPathEncounter((prev) => {
        if (!prev) return prev;
        const idx = prev.index;
        setClearedCheckpoints((cp) => (cp.includes(idx) ? cp : [...cp, idx]));
        setLevelScore((s) => s + 100);
        triggerPulse('approve');
        sound.playApprove();
        return { ...prev, phase: 'resolved' };
      });
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('path_approve');
      }
    },
    [coopMode, sendGameEvent, triggerPulse]
  );

  const handlePathReject = useCallback(
    (reason: string, fromRemote = false) => {
      setPathEncounter((prev) =>
        prev
          ? {
              ...prev,
              phase: 'answer',
              rejectionFeedback: reason,
            }
          : prev
      );
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('path_reject', { reason });
      }
    },
    [coopMode, sendGameEvent]
  );

  const handlePathContinue = useCallback(
    (fromRemote = false) => {
      setPathEncounter(null);
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('path_continue');
      }
    },
    [coopMode, sendGameEvent]
  );

  // Boss Battle Handlers
  const handleReachBoss = useCallback(
    (fromRemote = false) => {
      setStoryBannerOpen(false);
      setBossBattle((prev) =>
        prev
          ? prev
          : {
              stage: 'briefing',
              bossHp: 100,
              hearts: MAX_HEARTS,
              roundIdx: 0,
              selectedOptionId: null,
              feedbackText: '',
              feedbackKind: 'hit',
              combo: 0,
            }
      );
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('reach_boss');
      }
    },
    [coopMode, sendGameEvent]
  );

  const handleBossStart = useCallback(
    (fromRemote = false) => {
      setBossBattle({
        stage: 'answer',
        bossHp: 100,
        hearts: MAX_HEARTS,
        roundIdx: 0,
        selectedOptionId: null,
        feedbackText: '',
        feedbackKind: 'hit',
        combo: 0,
      });
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('boss_start');
      }
    },
    [coopMode, sendGameEvent]
  );

  const advanceBossAfterFeedback = useCallback(
    (nextHp: number, nextHearts: number, nextScoreDelta: number) => {
      if (bossFeedbackTimerRef.current) window.clearTimeout(bossFeedbackTimerRef.current);

      const finalScore = levelScore + nextScoreDelta;
      bossFeedbackTimerRef.current = window.setTimeout(() => {
        if (nextHp <= 0) {
          sound.playVictory();
          setBossBattle((prev) => (prev ? { ...prev, stage: 'victory' } : prev));
          if (user) {
            const nextUnlocked = Math.min(
              20,
              Math.max(user.progress.unlockedLevel, activeLevelId + 1)
            );
            const completed = Array.from(
              new Set([...user.progress.completedLevels, activeLevelId])
            );
            const prevBest = user.progress.bestScores[String(activeLevelId)] || 0;
            const totalSyncPoints =
              user.progress.totalSyncPoints + Math.max(100, finalScore);
            updateProgress({
              unlockedLevel: nextUnlocked,
              completedLevels: completed,
              bestScores: {
                ...user.progress.bestScores,
                [String(activeLevelId)]: Math.max(prevBest, finalScore),
              },
              totalSyncPoints,
            });
          }
        } else if (nextHearts <= 0) {
          sound.playPlayerHurt();
          setBossBattle((prev) => (prev ? { ...prev, stage: 'defeat' } : prev));
        } else {
          setBossBattle((prev) =>
            prev
              ? {
                  ...prev,
                  stage: 'answer',
                  roundIdx: prev.roundIdx + 1,
                  selectedOptionId: null,
                }
              : prev
          );
        }
      }, 1350);
    },
    [activeLevelId, levelScore, updateProgress, user]
  );

  const handleBossFlashAnswer = useCallback(
    (optionId: 'a' | 'b' | 'c', fromRemote = false) => {
      setBossBattle((prev) => {
        if (!prev || prev.stage !== 'answer') return prev;
        return {
          ...prev,
          stage: 'analyze',
          selectedOptionId: optionId,
        };
      });
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('boss_answer', { optionId });
      }
    },
    [coopMode, sendGameEvent]
  );

  const handleBossFlashDecision = useCallback(
    (approved: boolean, fromRemote = false) => {
      setBossBattle((prev) => {
        if (!prev || prev.stage !== 'analyze') return prev;
        const round =
          currentLevel.bossFlashRounds[prev.roundIdx % currentLevel.bossFlashRounds.length];
        const opt = round.options.find((o) => o.id === prev.selectedOptionId);
        const isHealthy = Boolean(opt?.isHealthy);

        let nextHp = prev.bossHp;
        let nextHearts = prev.hearts;
        let nextCombo = prev.combo;
        let feedbackText = '';
        let feedbackKind: BossBattleState['feedbackKind'] = 'hit';
        let scoreDelta = 0;

        if (approved && isHealthy) {
          nextHp = Math.max(0, prev.bossHp - 25);
          nextCombo += 1;
          scoreDelta = 120 + nextCombo * 20;
          feedbackKind = 'hit';
          feedbackText = `Golpe de Sintonia! ${round.bossForm} sofreu 25% de dano!`;
          sound.playBossHit();
          triggerPulse('boss_hit');
        } else if (!approved && !isHealthy) {
          nextHp = Math.max(0, prev.bossHp - 20);
          nextCombo += 1;
          scoreDelta = 100 + nextCombo * 15;
          feedbackKind = 'block';
          feedbackText = 'Escudo Perfeito! Armadilha bloqueada com contra-ataque (-20% Boss)!';
          sound.playBossHit();
          triggerPulse('boss_hit');
        } else if (!approved && isHealthy) {
          nextCombo = 0;
          feedbackKind = 'miss';
          feedbackText = 'Desalinho! A resposta era saudável, mas faltou aprovação.';
          sound.playReject();
        } else {
          nextHearts = Math.max(0, prev.hearts - 1);
          nextCombo = 0;
          feedbackKind = 'hurt';
          feedbackText = 'Armadilha do Boss! Aprovaram uma armadilha (-1 Coração).';
          sound.playPlayerHurt();
          triggerPulse('player_hurt');
        }

        if (scoreDelta > 0) setLevelScore((s) => s + scoreDelta);
        advanceBossAfterFeedback(nextHp, nextHearts, scoreDelta);

        return {
          ...prev,
          stage: 'feedback',
          bossHp: nextHp,
          hearts: nextHearts,
          combo: nextCombo,
          feedbackText,
          feedbackKind,
        };
      });

      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('boss_decision', { approved });
      }
    },
    [advanceBossAfterFeedback, coopMode, currentLevel.bossFlashRounds, sendGameEvent, triggerPulse]
  );

  const handleBossTimeout = useCallback(
    (phase: 'answer' | 'analyze', fromRemote = false) => {
      setBossBattle((prev) => {
        if (!prev || prev.stage !== phase) return prev;
        const nextHearts = Math.max(0, prev.hearts - 1);
        sound.playPlayerHurt();
        triggerPulse('player_hurt');
        advanceBossAfterFeedback(prev.bossHp, nextHearts, 0);
        return {
          ...prev,
          stage: 'feedback',
          hearts: nextHearts,
          combo: 0,
          feedbackKind: 'hurt',
          feedbackText:
            phase === 'answer'
              ? 'Tempo esgotado (5s)! O Boss atacou antes da resposta!'
              : 'Tempo esgotado (5s)! Demorou demais para aprovar ou bloquear!',
        };
      });
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('boss_timeout', { phase });
      }
    },
    [advanceBossAfterFeedback, coopMode, sendGameEvent, triggerPulse]
  );

  // Sync snapshot ref so late-joining guests get live state
  const snapshotRef = useRef({
    screen,
    activeLevelId,
    clearedCheckpoints,
    levelScore,
    pathEncounter,
    bossBattle,
    storyBannerOpen,
  });
  snapshotRef.current = {
    screen,
    activeLevelId,
    clearedCheckpoints,
    levelScore,
    pathEncounter,
    bossBattle,
    storyBannerOpen,
  };

  // Wire WebSocket message listener
  wsHandlerRef.current = (msg) => {
    if (msg.type === 'room_error') {
      setRoomError(String(msg.message || 'Erro na sala.'));
    } else if (msg.type === 'room_joined') {
      setRoomError('');
      setInviteRoomCode('');
      setRoomState({
        code: String(msg.code),
        slot: msg.slot as 'p1' | 'p2',
        hostConnected: true,
        guestConnected: msg.slot === 'p2',
        setup: msg.setup as RoomState['setup'],
      });
    } else if (msg.type === 'room_state') {
      setRoomState((prev) => ({
        code: String(msg.code),
        slot: prev?.slot || 'p1',
        hostConnected: Boolean(msg.hostConnected),
        guestConnected: Boolean(msg.guestConnected),
        setup: msg.setup as RoomState['setup'],
      }));
    } else if (msg.type === 'request_snapshot') {
      if (wsRef.current?.readyState === 1 && snapshotRef.current.screen === 'playing') {
        wsRef.current.send(
          JSON.stringify({
            type: 'sync_snapshot',
            snapshot: snapshotRef.current,
          })
        );
      }
    } else if (msg.type === 'sync_snapshot' && msg.snapshot) {
      const snap = msg.snapshot as typeof snapshotRef.current;
      if (snap.screen === 'playing') {
        setActiveLevelId(snap.activeLevelId);
        setClearedCheckpoints(snap.clearedCheckpoints || []);
        setLevelScore(snap.levelScore || 0);
        setPathEncounter(snap.pathEncounter || null);
        setBossBattle(snap.bossBattle || null);
        setStoryBannerOpen(Boolean(snap.storyBannerOpen));
        setScreen('playing');
      }
    } else if (msg.type === 'partner_left') {
      setRoomError('O teu parceiro desligou-se da sala.');
    } else if (msg.type === 'player_move') {
      setRemoteP2Pos({
        x: Number(msg.x),
        y: Number(msg.y),
        facingAngle: Number(msg.facingAngle),
        isMoving: Boolean(msg.isMoving),
      });
    } else if (msg.type === 'game_event') {
      const ev = String(msg.event);
      if (ev === 'start_level') startLevel(Number(msg.levelId), false);
      else if (ev === 'reach_checkpoint') handleReachCheckpoint(Number(msg.idx), true);
      else if (ev === 'path_answer')
        handlePathSelectAndSend(msg.optionId as 'a' | 'b' | 'c', String(msg.note || ''), true);
      else if (ev === 'path_approve') handlePathApprove(true);
      else if (ev === 'path_reject') handlePathReject(String(msg.reason || ''), true);
      else if (ev === 'path_continue') handlePathContinue(true);
      else if (ev === 'reach_boss') handleReachBoss(true);
      else if (ev === 'boss_start') handleBossStart(true);
      else if (ev === 'boss_answer')
        handleBossFlashAnswer(msg.optionId as 'a' | 'b' | 'c', true);
      else if (ev === 'boss_decision')
        handleBossFlashDecision(Boolean(msg.approved), true);
      else if (ev === 'boss_timeout')
        handleBossTimeout(msg.phase as 'answer' | 'analyze', true);
    }
  };

  const handleCreateRoom = async () => {
    setRoomError('');
    try {
      const ws = await ensureSocket();
      ws.send(
        JSON.stringify({
          type: 'create_room',
          setup: {
            protagonistP1: user?.progress.protagonistP1 || 'boy',
            boyName: user?.progress.boyName || 'Lucas',
            girlName: user?.progress.girlName || 'Clara',
            levelId: activeLevelId,
          },
        })
      );
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Erro ao criar sala.');
    }
  };

  const handleJoinRoom = useCallback(
    async (code: string) => {
      setRoomError('');
      try {
        const ws = await ensureSocket();
        ws.send(JSON.stringify({ type: 'join_room', code }));
      } catch (err) {
        setRoomError(err instanceof Error ? err.message : 'Erro ao entrar na sala.');
      }
    },
    [ensureSocket]
  );

  // Auto-join room from ?sala=XXXX once authenticated
  useEffect(() => {
    if (user && inviteRoomCode.length === 4 && !roomState) {
      setCoopMode('online');
      setScreen('menu');
      setPendingOnboarding(false);
      handleJoinRoom(inviteRoomCode);
    }
  }, [user, inviteRoomCode, roomState, handleJoinRoom]);

  const handleLeaveRoom = () => {
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'leave_room' }));
    }
    setRoomState(null);
    setRoomError('');
  };

  const handleToggleMute = () => {
    const next = !muted;
    sound.muted = next;
    setMuted(next);
  };

  if (booting) {
    return (
      <ForestBackdrop>
        <div className="storybook-card px-8 py-6 text-center font-extrabold text-[#3B2313] my-auto">
          A preparar os trilhos da floresta...
        </div>
      </ForestBackdrop>
    );
  }

  // Non-playing full-screen storybook states
  if (screen === 'login' || !user) {
    return (
      <ForestBackdrop>
        <LoginScreen
          inviteRoomCode={inviteRoomCode}
          onAuthenticated={(authUser) => {
            setUser(authUser);
            if (inviteRoomCode.length === 4) {
              setCoopMode('online');
              setPendingOnboarding(false);
              setScreen('menu');
            } else if (!authUser.progress.tourCompleted) {
              setPendingOnboarding(true);
              setScreen('protagonist');
            } else {
              setPendingOnboarding(false);
              setScreen('menu');
            }
          }}
        />
      </ForestBackdrop>
    );
  }

  if (screen === 'protagonist') {
    return (
      <ForestBackdrop>
        <ProtagonistSelect
          initialP1={user.progress.protagonistP1}
          initialBoyName={user.progress.boyName}
          initialGirlName={user.progress.girlName}
          onBack={pendingOnboarding ? undefined : () => setScreen('menu')}
          onConfirm={(data) => {
            updateProgress(data);
            if (wsRef.current?.readyState === 1 && roomState) {
              wsRef.current.send(
                JSON.stringify({
                  type: 'update_setup',
                  setup: { ...roomState.setup, ...data },
                })
              );
            }
            if (pendingOnboarding) {
              setScreen('tour');
            } else {
              setScreen('menu');
            }
          }}
        />
      </ForestBackdrop>
    );
  }

  if (screen === 'tour') {
    return (
      <ForestBackdrop>
        <TourModal
          boyName={user.progress.boyName}
          girlName={user.progress.girlName}
          protagonistP1={user.progress.protagonistP1}
          onFinish={() => {
            updateProgress({ tourCompleted: true });
            setPendingOnboarding(false);
            setScreen('menu');
          }}
        />
      </ForestBackdrop>
    );
  }

  if (screen === 'levels') {
    return (
      <ForestBackdrop>
        <LevelSelect
          progress={user.progress}
          onToggleUnlockAll={(val) => updateProgress({ unlockAllMode: val })}
          onSelectLevel={(lvlId) => startLevel(lvlId)}
          onBack={() => setScreen('menu')}
        />
      </ForestBackdrop>
    );
  }

  if (screen === 'menu') {
    return (
      <ForestBackdrop>
        <MainMenu
          user={user}
          coopMode={coopMode}
          roomState={roomState}
          roomError={roomError}
          muted={muted}
          onToggleMute={handleToggleMute}
          onChangeCoopMode={(mode) => {
            setCoopMode(mode);
            if (mode === 'local') handleLeaveRoom();
          }}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onLeaveRoom={handleLeaveRoom}
          onUpdateRoomNames={(newBoy, newGirl) => {
            if (wsRef.current?.readyState === 1 && roomState) {
              wsRef.current.send(
                JSON.stringify({
                  type: 'update_setup',
                  setup: { ...roomState.setup, boyName: newBoy, girlName: newGirl },
                })
              );
            }
          }}
          onPlayLevel={(lvlId) => startLevel(lvlId)}
          onOpenLevels={() => setScreen('levels')}
          onOpenProtagonist={() => {
            setPendingOnboarding(false);
            setScreen('protagonist');
          }}
          onOpenTour={() => {
            setPendingOnboarding(false);
            setScreen('tour');
          }}
          onToggleUnlockAll={(val) => updateProgress({ unlockAllMode: val })}
          onLogout={async () => {
            handleLeaveRoom();
            await logoutAccount();
            setUser(null);
            setScreen('login');
          }}
        />
      </ForestBackdrop>
    );
  }

  // PLAYING SCREEN: Top-Down 2D Forest Game World
  const activeResponderSlot: 'p1' | 'p2' | null = pathEncounter
    ? pathEncounter.index % 2 === 0
      ? 'p1'
      : 'p2'
    : bossBattle && (bossBattle.stage === 'answer' || bossBattle.stage === 'analyze')
    ? bossBattle.roundIdx % 2 === 0
      ? 'p1'
      : 'p2'
    : null;

  const activePhase: 'answer' | 'analyze' | null = pathEncounter
    ? pathEncounter.phase === 'answer'
      ? 'answer'
      : pathEncounter.phase === 'analyze'
      ? 'analyze'
      : null
    : bossBattle && (bossBattle.stage === 'answer' || bossBattle.stage === 'analyze')
    ? bossBattle.stage
    : null;

  const nextCheckpointIdx = [0, 1, 2, 3, 4].find((i) => !clearedCheckpoints.includes(i));

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-[#1b3014]">
      {/* Top Woodland HUD Bar */}
      <header className="relative z-20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-1.5 sm:py-2 bg-[#F6F0D8] border-b-[3px] border-[#3B2313] shadow-md">
        {/* Top Row on Mobile / Left Group on Desktop */}
        <div className="flex items-center justify-between gap-2 min-w-0 sm:flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setScreen('menu');
              }}
              className="wood-btn wood-btn-cream px-2 sm:px-2.5 py-1.5 text-xs shrink-0"
              title="Voltar ao Menu"
            >
              <Home size={15} />
              <span className="hidden sm:inline">Menu</span>
            </button>

            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#5B8E2D] text-[#FFFDF5] border border-[#3B2313] shrink-0">
              Nv {currentLevel.id}/20
            </span>

            <div className="hidden sm:block min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-[#3B2313] truncate">
                {currentLevel.title}
              </h1>
              <p className="text-[11px] font-bold text-[#6E421B] truncate">
                {currentLevel.biomeName} · Boss: {currentLevel.mainBossName}
              </p>
            </div>
          </div>

          {/* Mobile-only right controls on row 1 */}
          <div className="flex sm:hidden items-center gap-1 shrink-0">
            {coopMode === 'online' && roomState ? (
              <button
                type="button"
                onClick={async () => {
                  const url = `${window.location.origin}/?sala=${roomState.code}`;
                  try {
                    await navigator.clipboard.writeText(url);
                    setCopiedHudLink(true);
                    setTimeout(() => setCopiedHudLink(false), 2000);
                  } catch {
                    // ignore
                  }
                }}
                className="wood-btn wood-btn-cream px-2 py-1 text-[11px]"
                title="Copiar link de convite"
              >
                {copiedHudLink ? <Check size={13} className="text-[#5B8E2D]" /> : <Globe size={13} className="text-[#2274A5]" />}
                <span>{copiedHudLink ? 'Copiado' : roomState.code}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  sound.playClick();
                  setCoopMode('online');
                  await handleCreateRoom();
                }}
                className="wood-btn wood-btn-cream px-2 py-1 text-xs"
                title="Convidar Online"
                aria-label="Convidar Online"
              >
                <Globe size={13} className="text-[#2274A5]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setInGameTourOpen(true);
              }}
              className="wood-btn wood-btn-cream px-2 py-1 text-xs"
              aria-label="Como jogar"
            >
              <HelpCircle size={13} />
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              className="wood-btn wood-btn-cream px-2 py-1 text-xs"
              aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
          </div>
        </div>

        {/* Second Row on Mobile (Full Title + Hearts + Pts) / Right Group on Desktop */}
        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 shrink-0">
          <div className="sm:hidden min-w-0 flex-1">
            <h1 className="text-xs font-extrabold text-[#3B2313] truncate">
              {currentLevel.title}
            </h1>
          </div>

          <div className="hidden md:flex items-center gap-1.5 bg-[#EAE0B8] border-2 border-[#3B2313] px-3 py-1 rounded-full">
            {[0, 1, 2, 3, 4].map((idx) => {
              const done = clearedCheckpoints.includes(idx);
              const current = nextCheckpointIdx === idx;
              return (
                <span
                  key={idx}
                  title={`Marco ${idx + 1}`}
                  className={`w-3.5 h-3.5 rounded-full border border-[#3B2313] ${
                    done ? 'bg-[#5B8E2D]' : current ? 'bg-[#FACC15]' : 'bg-[#D6CBA4]'
                  }`}
                />
              );
            })}
            <span className="mx-0.5 text-xs font-extrabold text-[#3B2313]">→</span>
            <Skull
              size={15}
              className={bossBattle?.stage === 'victory' ? 'text-[#5B8E2D]' : 'text-[#C9332B]'}
            />
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 bg-[#FAF5E4] border-2 border-[#3B2313] px-2 py-0.5 sm:py-1 rounded-full shrink-0">
            {Array.from({ length: MAX_HEARTS }).map((_, idx) => (
              <Heart
                key={idx}
                size={13}
                className={
                  idx < (bossBattle?.hearts ?? MAX_HEARTS)
                    ? 'text-[#C9332B] fill-[#C9332B]'
                    : 'text-[#C4B796]'
                }
              />
            ))}
          </div>

          <span className="text-[11px] sm:text-xs font-extrabold text-[#3B2313] bg-[#E5A024]/30 border border-[#3B2313]/40 px-2 py-0.5 sm:py-1 rounded-full shrink-0">
            {levelScore} pts
          </span>

          {/* Desktop-only action buttons */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {coopMode === 'online' && roomState ? (
              <button
                type="button"
                onClick={async () => {
                  const url = `${window.location.origin}/?sala=${roomState.code}`;
                  try {
                    await navigator.clipboard.writeText(url);
                    setCopiedHudLink(true);
                    setTimeout(() => setCopiedHudLink(false), 2000);
                  } catch {
                    // ignore
                  }
                }}
                className="wood-btn wood-btn-cream px-2.5 py-1.5 text-xs"
                title="Copiar link de convite desta sala online"
              >
                {copiedHudLink ? <Check size={14} className="text-[#5B8E2D]" /> : <Globe size={14} className="text-[#2274A5]" />}
                <span>
                  {copiedHudLink
                    ? 'Copiado!'
                    : `${roomState.code}${roomState.guestConnected && roomState.hostConnected ? ' ✓' : ''}`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  sound.playClick();
                  setCoopMode('online');
                  await handleCreateRoom();
                }}
                className="wood-btn wood-btn-cream px-2.5 py-1.5 text-xs"
                title="Convidar parceiro para jogar online à distância"
              >
                <Globe size={14} className="text-[#2274A5]" />
                <span className="hidden lg:inline">Convidar Online</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setInGameTourOpen(true);
              }}
              className="wood-btn wood-btn-cream px-2 py-1.5 text-xs"
              title="Como jogar"
              aria-label="Como jogar"
            >
              <HelpCircle size={14} />
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              className="wood-btn wood-btn-cream px-2 py-1.5 text-xs"
              aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Top-Down 2D Forest Viewport */}
      <main className="relative flex-1 min-h-0">
        <ForestCanvas
          level={currentLevel}
          protagonistP1={protagonistP1}
          boyName={boyName}
          girlName={girlName}
          coopMode={coopMode}
          onlineSlot={onlineSlot}
          clearedCheckpoints={clearedCheckpoints}
          bossDefeated={bossBattle?.stage === 'victory'}
          bossHpRatio={(bossBattle?.bossHp ?? 100) / 100}
          encounterActive={Boolean(pathEncounter || bossBattle || inGameTourOpen)}
          inBossFight={Boolean(bossBattle)}
          activeResponderSlot={activeResponderSlot}
          activePhase={activePhase}
          visualPulse={visualPulse}
          autoAdvancePressed={autoAdvancePressed}
          remoteP2Pos={remoteP2Pos}
          onLocalMoveBroadcast={(pos) => {
            if (wsRef.current?.readyState === 1) {
              wsRef.current.send(JSON.stringify({ type: 'player_move', ...pos }));
            }
          }}
          onReachCheckpoint={(idx) => handleReachCheckpoint(idx)}
          onReachBoss={() => handleReachBoss()}
          resetToken={resetToken}
        />

        {/* Waiting for Remote Online Partner Banner */}
        {coopMode === 'online' && roomState && !roomState.guestConnected && !pathEncounter && !bossBattle && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-xl">
            <div className="storybook-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#E6F2FC] border-[#2274A5]">
              <div className="text-xs font-extrabold text-[#153E5C]">
                Sala Online <span className="px-1.5 py-0.5 rounded bg-[#FFFDF5] border border-[#3B2313]">{roomState.code}</span> · À espera que o teu par entre à distância
              </div>
              <button
                type="button"
                onClick={async () => {
                  const url = `${window.location.origin}/?sala=${roomState.code}`;
                  try {
                    await navigator.clipboard.writeText(url);
                    setCopiedHudLink(true);
                    setTimeout(() => setCopiedHudLink(false), 2000);
                  } catch {
                    // ignore
                  }
                }}
                className="wood-btn wood-btn-amber px-3 py-1 text-xs"
              >
                {copiedHudLink ? <Check size={13} /> : <Copy size={13} />}
                {copiedHudLink ? 'Copiado!' : 'Copiar Link de Convite'}
              </button>
            </div>
          </div>
        )}

        {/* Level Story Opening Card */}
        {storyBannerOpen && !pathEncounter && !bossBattle && !(coopMode === 'online' && roomState && !roomState.guestConnected) && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-xl">
            <div className="storybook-card p-3.5 sm:p-4 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#5B8E2D]">
                  <Sparkles size={14} />
                  <span>História do Nível {currentLevel.id} · Tema: {currentLevel.title}</span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#3B2313] mt-1 leading-snug">
                  {currentLevel.storyIntro}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStoryBannerOpen(false)}
                className="wood-btn wood-btn-amber px-3 py-1.5 text-xs shrink-0"
              >
                Começar Caminhada
              </button>
            </div>
          </div>
        )}

        {/* Bottom Co-op Controls & Quick Action Ribbon */}
        {!pathEncounter && !bossBattle && (
          <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 w-[95%] max-w-2xl flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#F6F0D8]/95 border-[2.5px] border-[#3B2313] shadow-lg">
            <div className="text-[11px] sm:text-xs font-bold text-[#3B2313] min-w-0 truncate">
              {coopMode === 'local' ? (
                <>
                  <span className="sm:hidden">Toca no trilho ou segura Avançar</span>
                  <span className="hidden sm:inline">
                    <strong>{boyName}/{girlName}:</strong>{' '}
                    <kbd className="px-1 bg-[#E5DAB7] border border-[#3B2313]/30 rounded">WASD</kbd> +{' '}
                    <kbd className="px-1 bg-[#E5DAB7] border border-[#3B2313]/30 rounded">Setas</kbd> · ou cliquem / Espaço
                  </span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">Sala {roomState?.code} · Toca no trilho</span>
                  <span className="hidden sm:inline">
                    <strong>Sala {roomState?.code}:</strong> Move o teu explorador com{' '}
                    <kbd className="px-1 bg-[#E5DAB7] border border-[#3B2313]/30 rounded">WASD</kbd> /{' '}
                    <kbd className="px-1 bg-[#E5DAB7] border border-[#3B2313]/30 rounded">Setas</kbd> ou clique!
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onPointerDown={() => setAutoAdvancePressed(true)}
                onPointerUp={() => setAutoAdvancePressed(false)}
                onPointerLeave={() => setAutoAdvancePressed(false)}
                onPointerCancel={() => setAutoAdvancePressed(false)}
                className="wood-btn wood-btn-primary px-3 py-1.5 text-xs select-none"
              >
                <ArrowUp size={15} />
                Avançar
              </button>

              {coopMode === 'local' && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (nextCheckpointIdx !== undefined) {
                      handleReachCheckpoint(nextCheckpointIdx);
                    } else {
                      handleReachBoss();
                    }
                  }}
                  className="wood-btn wood-btn-amber px-2.5 sm:px-3 py-1.5 text-xs"
                >
                  {nextCheckpointIdx !== undefined
                    ? `Marco ${nextCheckpointIdx + 1}`
                    : 'Boss'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Path Milestone Co-op Question Overlay */}
        {pathEncounter && (
          <PathEncounterOverlay
            encounterIndex={pathEncounter.index}
            encounter={currentLevel.pathEncounters[pathEncounter.index]}
            responderSlot={pathEncounter.index % 2 === 0 ? 'p1' : 'p2'}
            analyzerSlot={pathEncounter.index % 2 === 0 ? 'p2' : 'p1'}
            responderWho={slotToWho(pathEncounter.index % 2 === 0 ? 'p1' : 'p2')}
            responderName={slotToName(pathEncounter.index % 2 === 0 ? 'p1' : 'p2')}
            analyzerWho={slotToWho(pathEncounter.index % 2 === 0 ? 'p2' : 'p1')}
            analyzerName={slotToName(pathEncounter.index % 2 === 0 ? 'p2' : 'p1')}
            coopMode={coopMode}
            onlineSlot={onlineSlot}
            phase={pathEncounter.phase}
            selectedOptionId={pathEncounter.selectedOptionId}
            personalNote={pathEncounter.personalNote}
            rejectionFeedback={pathEncounter.rejectionFeedback}
            onSelectAndSend={(opt, note) => handlePathSelectAndSend(opt, note)}
            onApprove={() => handlePathApprove()}
            onReject={(reason) => handlePathReject(reason)}
            onContinueTrail={() => handlePathContinue()}
          />
        )}

        {/* 5-Second Flash Boss Battle Overlay */}
        {bossBattle && (
          <BossFlashBattle
            level={currentLevel}
            protagonistP1={protagonistP1}
            boyName={boyName}
            girlName={girlName}
            coopMode={coopMode}
            onlineSlot={onlineSlot}
            hearts={bossBattle.hearts}
            maxHearts={MAX_HEARTS}
            bossHp={bossBattle.bossHp}
            roundIdx={bossBattle.roundIdx}
            stage={bossBattle.stage}
            selectedOptionId={bossBattle.selectedOptionId}
            feedbackText={bossBattle.feedbackText}
            feedbackKind={bossBattle.feedbackKind}
            combo={bossBattle.combo}
            score={levelScore}
            onStartBattle={() => handleBossStart()}
            onFlashAnswer={(opt) => handleBossFlashAnswer(opt)}
            onFlashDecision={(approved) => handleBossFlashDecision(approved)}
            onFlashTimeout={(phase) => handleBossTimeout(phase)}
            onRetryBoss={() => handleBossStart()}
            onNextLevel={() => startLevel(Math.min(20, currentLevel.id + 1))}
            onOpenLevels={() => {
              setBossBattle(null);
              setScreen('levels');
            }}
            onBackMenu={() => {
              setBossBattle(null);
              setScreen('menu');
            }}
          />
        )}

        {/* Optional In-Game Tour Replay Modal */}
        {inGameTourOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#11200E]/65 backdrop-blur-[2px]">
            <TourModal
              boyName={boyName}
              girlName={girlName}
              protagonistP1={protagonistP1}
              onFinish={() => setInGameTourOpen(false)}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
