import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Coins,
  Globe,
  Heart,
  HelpCircle,
  Home,
  Shield,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  CoOpMode,
  CosmeticItem,
  EquippedCosmetics,
  GameScreen,
  ProtagonistId,
  RoomState,
  ThemeQuestion,
  TrailObstacle,
  UserProfile,
  UserProgress,
} from './types/game';
import {
  drawLevelQuestions,
  generateLevelObstacles,
  getLevelById,
} from './data/levels';
import { DEFAULT_EQUIPPED } from './data/cosmetics';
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
import { ShopModal } from './components/ShopModal';
import {
  CanvasVisualPulse,
  ForestCanvas,
  getTrailCenterX,
} from './engine/ForestCanvas';
import { PathEncounterOverlay } from './components/PathEncounterOverlay';
import { BossFlashBattle } from './components/BossFlashBattle';

interface ActivePathState {
  index: number;
  phase: 'choose' | 'handoff' | 'guess' | 'reveal';
  selectedIndex: number | null;
  guessedIndex: number | null;
}

interface BossBattleState {
  stage: 'briefing' | 'choose' | 'guess' | 'feedback' | 'victory' | 'defeat';
  bossHp: number;
  roundIdx: number;
  selectedIndex: number | null;
  guessedIndex: number | null;
  feedbackText: string;
  feedbackKind: 'hit' | 'shield' | 'hurt';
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
  const [runPathQuestions, setRunPathQuestions] = useState<ThemeQuestion[]>([]);
  const [runBossQuestions, setRunBossQuestions] = useState<ThemeQuestion[]>([]);
  const [obstacles, setObstacles] = useState<TrailObstacle[]>([]);
  const [obstacleHpMap, setObstacleHpMap] = useState<Record<string, number>>({});
  const [defeatedObstacleIds, setDefeatedObstacleIds] = useState<string[]>([]);
  const [nearObstacle, setNearObstacle] = useState<TrailObstacle | null>(null);
  const [bonusToast, setBonusToast] = useState<string>('');

  const [clearedCheckpoints, setClearedCheckpoints] = useState<number[]>([]);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [bossShields, setBossShields] = useState(0);
  const [bossPowerBoosts, setBossPowerBoosts] = useState(0);
  const [levelScore, setLevelScore] = useState(0);
  const [storyBannerOpen, setStoryBannerOpen] = useState(true);
  const [pathDefeatOpen, setPathDefeatOpen] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const [autoAdvancePressed, setAutoAdvancePressed] = useState(false);
  const [visualPulse, setVisualPulse] = useState<CanvasVisualPulse | null>(null);
  const [inGameTourOpen, setInGameTourOpen] = useState(false);

  const [pathEncounter, setPathEncounter] = useState<ActivePathState | null>(null);
  const [bossBattle, setBossBattle] = useState<BossBattleState | null>(null);

  const bossFeedbackTimerRef = useRef<number | null>(null);
  const bonusToastTimerRef = useRef<number | null>(null);
  const coinsRef = useRef<number>(0);
  const totalSyncRef = useRef<number>(0);

  coinsRef.current = user?.progress.coins ?? 0;
  totalSyncRef.current = user?.progress.totalSyncPoints ?? 0;

  const triggerPulse = useCallback(
    (kind: CanvasVisualPulse['kind'], x?: number, y?: number) => {
      setVisualPulse({ id: Date.now() + Math.random(), kind, x, y });
    },
    []
  );

  const showBonusToast = useCallback((msg: string) => {
    setBonusToast(msg);
    if (bonusToastTimerRef.current) window.clearTimeout(bonusToastTimerRef.current);
    bonusToastTimerRef.current = window.setTimeout(() => setBonusToast(''), 2800);
  }, []);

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
        if (cached) saveLocalFallbackUser(null);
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

  const awardCoins = useCallback(
    (delta: number, extraPatch: Partial<UserProgress> = {}) => {
      const nextCoins = Math.max(0, coinsRef.current + delta);
      const nextTotal = Math.max(0, totalSyncRef.current + Math.max(0, delta));
      coinsRef.current = nextCoins;
      totalSyncRef.current = nextTotal;
      updateProgress({
        coins: nextCoins,
        totalSyncPoints: nextTotal,
        ...extraPatch,
      });
    },
    [updateProgress]
  );

  const startLevel = useCallback(
    (
      levelId: number,
      broadcast = true,
      remotePayload?: {
        pathQuestions?: ThemeQuestion[];
        bossQuestions?: ThemeQuestion[];
        obstacles?: TrailObstacle[];
      }
    ) => {
      if (bossFeedbackTimerRef.current) window.clearTimeout(bossFeedbackTimerRef.current);
      const lvl = getLevelById(levelId);

      let chosenPath: ThemeQuestion[];
      let chosenBoss: ThemeQuestion[];
      let chosenObstacles: TrailObstacle[];

      if (
        remotePayload?.pathQuestions &&
        remotePayload?.bossQuestions &&
        remotePayload?.obstacles
      ) {
        chosenPath = remotePayload.pathQuestions;
        chosenBoss = remotePayload.bossQuestions;
        chosenObstacles = remotePayload.obstacles;
      } else {
        const recentForLvl = user?.progress.recentQuestionIds?.[String(levelId)] || [];
        const drawn = drawLevelQuestions(lvl, recentForLvl);
        chosenPath = drawn.pathQuestions;
        chosenBoss = drawn.bossQuestions;
        chosenObstacles = generateLevelObstacles(lvl);

        // Remember used question IDs so next game start prioritizes fresh ones
        const nextRecent = Array.from(
          new Set([...drawn.usedIds, ...recentForLvl])
        ).slice(0, 10);
        updateProgress({
          recentQuestionIds: {
            ...(user?.progress.recentQuestionIds || {}),
            [String(levelId)]: nextRecent,
          },
        });
      }

      const initialHpMap: Record<string, number> = {};
      for (const obs of chosenObstacles) initialHpMap[obs.id] = obs.maxHp;

      setActiveLevelId(levelId);
      setRunPathQuestions(chosenPath);
      setRunBossQuestions(chosenBoss);
      setObstacles(chosenObstacles);
      setObstacleHpMap(initialHpMap);
      setDefeatedObstacleIds([]);
      setNearObstacle(null);
      setClearedCheckpoints([]);
      setHearts(MAX_HEARTS);
      setBossShields(0);
      setBossPowerBoosts(0);
      setLevelScore(0);
      setPathEncounter(null);
      setBossBattle(null);
      setPathDefeatOpen(false);
      setStoryBannerOpen(true);
      setResetToken((t) => t + 1);
      setScreen('playing');

      if (broadcast && coopMode === 'online' && wsRef.current?.readyState === 1) {
        wsRef.current.send(
          JSON.stringify({
            type: 'game_event',
            event: 'start_level',
            levelId,
            pathQuestions: chosenPath,
            bossQuestions: chosenBoss,
            obstacles: chosenObstacles,
          })
        );
      }
    },
    [coopMode, updateProgress, user?.progress.recentQuestionIds]
  );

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

  const equippedCosmetics: EquippedCosmetics =
    coopMode === 'online' && roomState?.setup.equippedCosmetics
      ? roomState.setup.equippedCosmetics
      : user?.progress.equippedCosmetics || DEFAULT_EQUIPPED;

  const onlineSlot = coopMode === 'online' && roomState ? roomState.slot : null;

  const slotToWho = (slot: 'p1' | 'p2'): ProtagonistId => {
    if (slot === 'p1') return protagonistP1;
    return protagonistP1 === 'boy' ? 'girl' : 'boy';
  };
  const slotToName = (slot: 'p1' | 'p2') =>
    slotToWho(slot) === 'boy' ? boyName : girlName;

  // Obstacle Cooperative Attack & Bonus Granting (pure, StrictMode-safe)
  const handleAttackObstacle = useCallback(
    (obstacleId: string, fromRemote = false) => {
      const obs = obstacles.find((o) => o.id === obstacleId);
      if (!obs || defeatedObstacleIds.includes(obstacleId)) return;

      const curHp = obstacleHpMap[obstacleId] ?? obs.maxHp;
      if (curHp <= 0) return;
      const nextHp = Math.max(0, curHp - 1);

      const ox = getTrailCenterX(obs.y) + obs.laneOffset;
      triggerPulse('obstacle_hit', ox, obs.y);
      sound.playClick();

      setObstacleHpMap((prev) => ({ ...prev, [obstacleId]: nextHp }));

      if (nextHp === 0) {
        setDefeatedObstacleIds((def) =>
          def.includes(obstacleId) ? def : [...def, obstacleId]
        );
        setNearObstacle((cur) => (cur?.id === obstacleId ? null : cur));
        sound.playApprove();

        if (obs.bonusType === 'points') {
          setLevelScore((s) => s + 150);
          if (user) awardCoins(150);
          showBonusToast('Obstáculo derrotado! +150 pontos ganhos para a Loja!');
        } else if (obs.bonusType === 'heart') {
          setHearts((h) => Math.min(5, h + 1));
          showBonusToast('Obstáculo derrotado! +1 Coração extra recuperado!');
        } else if (obs.bonusType === 'shield') {
          setBossShields((s) => s + 1);
          showBonusToast('Obstáculo derrotado! +1 Escudo contra o Boss!');
        } else if (obs.bonusType === 'power') {
          setBossPowerBoosts((p) => p + 1);
          showBonusToast('Obstáculo derrotado! +15% Dano extra contra o Boss!');
        }
      }

      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('obstacle_hit', { obstacleId });
      }
    },
    [awardCoins, coopMode, defeatedObstacleIds, obstacleHpMap, obstacles, sendGameEvent, showBonusToast, triggerPulse, user]
  );

  // Path Encounter Handlers (Choose -> Handoff/Guess -> Reveal)
  const handleReachCheckpoint = useCallback(
    (idx: number, fromRemote = false) => {
      setStoryBannerOpen(false);
      setPathEncounter((prev) => {
        if (prev && prev.index === idx) return prev;
        return {
          index: idx,
          phase: 'choose',
          selectedIndex: null,
          guessedIndex: null,
        };
      });
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('reach_checkpoint', { idx });
      }
    },
    [coopMode, sendGameEvent]
  );

  const handlePathChoose = useCallback(
    (optionIndex: number, fromRemote = false) => {
      setPathEncounter((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          phase: coopMode === 'local' && !fromRemote ? 'handoff' : 'guess',
          selectedIndex: optionIndex,
        };
      });
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('path_choose', { optionIndex });
      }
    },
    [coopMode, sendGameEvent]
  );

  const handlePathHandoff = useCallback(() => {
    setPathEncounter((prev) => (prev ? { ...prev, phase: 'guess' } : prev));
  }, []);

  const handlePathGuess = useCallback(
    (optionIndex: number, fromRemote = false) => {
      if (!pathEncounter || pathEncounter.phase !== 'guess') return;
      const isMatch = pathEncounter.selectedIndex === optionIndex;
      const ptsDelta = isMatch ? 150 : 30;
      const encIndex = pathEncounter.index;

      setPathEncounter({
        ...pathEncounter,
        phase: 'reveal',
        guessedIndex: optionIndex,
      });
      setClearedCheckpoints((cp) => (cp.includes(encIndex) ? cp : [...cp, encIndex]));
      setLevelScore((s) => s + ptsDelta);

      if (user) awardCoins(ptsDelta);

      if (isMatch) {
        sound.playApprove();
        triggerPulse('approve');
      } else {
        sound.playPlayerHurt();
        triggerPulse('player_hurt');
        setHearts((h) => Math.max(0, h - 1));
      }

      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('path_guess', { optionIndex });
      }
    },
    [awardCoins, coopMode, pathEncounter, sendGameEvent, triggerPulse, user]
  );

  const handlePathContinue = useCallback(
    (fromRemote = false) => {
      setPathEncounter(null);
      if (hearts <= 0) {
        setPathDefeatOpen(true);
      }
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('path_continue');
      }
    },
    [coopMode, hearts, sendGameEvent]
  );

  // Boss Battle Handlers (5s Flash Choose + 5s Flash Guess)
  const handleReachBoss = useCallback(
    (fromRemote = false) => {
      setStoryBannerOpen(false);
      setBossBattle((prev) =>
        prev
          ? prev
          : {
              stage: 'briefing',
              bossHp: 100,
              roundIdx: 0,
              selectedIndex: null,
              guessedIndex: null,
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
      setHearts((h) => Math.max(h, MAX_HEARTS));
      setBossBattle({
        stage: 'choose',
        bossHp: 100,
        roundIdx: 0,
        selectedIndex: null,
        guessedIndex: null,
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
    (nextHp: number, nextHearts: number, scoreDelta: number) => {
      if (bossFeedbackTimerRef.current) window.clearTimeout(bossFeedbackTimerRef.current);

      const finalScore = levelScore + scoreDelta;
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
            const bonusClearCoins = 200;
            awardCoins(bonusClearCoins, {
              unlockedLevel: nextUnlocked,
              completedLevels: completed,
              bestScores: {
                ...user.progress.bestScores,
                [String(activeLevelId)]: Math.max(prevBest, finalScore),
              },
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
                  stage: 'choose',
                  roundIdx: prev.roundIdx + 1,
                  selectedIndex: null,
                  guessedIndex: null,
                }
              : prev
          );
        }
      }, 1600);
    },
    [activeLevelId, awardCoins, levelScore, updateProgress, user]
  );

  const handleBossChoose = useCallback(
    (optionIndex: number, fromRemote = false) => {
      setBossBattle((prev) => {
        if (!prev || prev.stage !== 'choose') return prev;
        return {
          ...prev,
          stage: 'guess',
          selectedIndex: optionIndex,
        };
      });
      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('boss_choose', { optionIndex });
      }
    },
    [coopMode, sendGameEvent]
  );

  const handleBossGuess = useCallback(
    (optionIndex: number, fromRemote = false) => {
      if (!bossBattle || bossBattle.stage !== 'guess') return;
      const isMatch = bossBattle.selectedIndex === optionIndex;

      let nextHp = bossBattle.bossHp;
      let nextHearts = hearts;
      let nextCombo = bossBattle.combo;
      let feedbackText = '';
      let feedbackKind: BossBattleState['feedbackKind'] = 'hit';
      let scoreDelta = 0;

      if (isMatch) {
        const dmg = Math.min(100, 25 + bossPowerBoosts * 15);
        nextHp = Math.max(0, bossBattle.bossHp - dmg);
        nextCombo += 1;
        scoreDelta = 150 + nextCombo * 25;
        feedbackKind = 'hit';
        feedbackText = `Sintonia Perfeita! Adivinhaste o teu par (-${dmg}% Boss)!`;
        sound.playBossHit();
        triggerPulse('boss_hit');
      } else if (bossShields > 0) {
        setBossShields((s) => Math.max(0, s - 1));
        nextCombo = 0;
        feedbackKind = 'shield';
        feedbackText = 'Palpite diferente, mas o teu Escudo de Obstáculo bloqueou o ataque!';
        sound.playApprove();
      } else {
        nextHearts = Math.max(0, hearts - 1);
        setHearts(nextHearts);
        nextCombo = 0;
        feedbackKind = 'hurt';
        feedbackText = 'Palpite diferente! O Boss aproveitou (-1 Coração).';
        sound.playPlayerHurt();
        triggerPulse('player_hurt');
      }

      if (scoreDelta > 0) {
        setLevelScore((s) => s + scoreDelta);
        if (user) awardCoins(scoreDelta);
      }

      setBossBattle({
        ...bossBattle,
        stage: 'feedback',
        bossHp: nextHp,
        guessedIndex: optionIndex,
        combo: nextCombo,
        feedbackText,
        feedbackKind,
      });

      advanceBossAfterFeedback(nextHp, nextHearts, scoreDelta);

      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('boss_guess', { optionIndex });
      }
    },
    [
      advanceBossAfterFeedback,
      awardCoins,
      bossBattle,
      bossPowerBoosts,
      bossShields,
      coopMode,
      hearts,
      sendGameEvent,
      triggerPulse,
      user,
    ]
  );

  const handleBossTimeout = useCallback(
    (phase: 'choose' | 'guess', fromRemote = false) => {
      if (!bossBattle || bossBattle.stage !== phase) return;
      let nextHearts = hearts;
      let feedbackKind: BossBattleState['feedbackKind'] = 'hurt';
      let feedbackText =
        phase === 'choose'
          ? 'Tempo esgotado (5s)! Demorou a escolher (-1 Coração).'
          : 'Tempo esgotado (5s)! Demorou a adivinhar (-1 Coração).';

      if (bossShields > 0) {
        setBossShields((s) => Math.max(0, s - 1));
        feedbackKind = 'shield';
        feedbackText = 'Tempo esgotado (5s), mas o Escudo de Obstáculo protegeu a equipa!';
        sound.playApprove();
      } else {
        nextHearts = Math.max(0, hearts - 1);
        setHearts(nextHearts);
        sound.playPlayerHurt();
        triggerPulse('player_hurt');
      }

      setBossBattle({
        ...bossBattle,
        stage: 'feedback',
        combo: 0,
        feedbackKind,
        feedbackText,
      });

      advanceBossAfterFeedback(bossBattle.bossHp, nextHearts, 0);

      if (!fromRemote && coopMode === 'online') {
        sendGameEvent('boss_timeout', { phase });
      }
    },
    [advanceBossAfterFeedback, bossBattle, bossShields, coopMode, hearts, sendGameEvent, triggerPulse]
  );

  const snapshotRef = useRef({
    screen,
    activeLevelId,
    runPathQuestions,
    runBossQuestions,
    obstacles,
    obstacleHpMap,
    defeatedObstacleIds,
    clearedCheckpoints,
    hearts,
    bossShields,
    bossPowerBoosts,
    levelScore,
    pathEncounter,
    bossBattle,
    storyBannerOpen,
  });
  snapshotRef.current = {
    screen,
    activeLevelId,
    runPathQuestions,
    runBossQuestions,
    obstacles,
    obstacleHpMap,
    defeatedObstacleIds,
    clearedCheckpoints,
    hearts,
    bossShields,
    bossPowerBoosts,
    levelScore,
    pathEncounter,
    bossBattle,
    storyBannerOpen,
  };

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
        setRunPathQuestions(snap.runPathQuestions || []);
        setRunBossQuestions(snap.runBossQuestions || []);
        setObstacles(snap.obstacles || []);
        setObstacleHpMap(snap.obstacleHpMap || {});
        setDefeatedObstacleIds(snap.defeatedObstacleIds || []);
        setClearedCheckpoints(snap.clearedCheckpoints || []);
        setHearts(snap.hearts ?? MAX_HEARTS);
        setBossShields(snap.bossShields || 0);
        setBossPowerBoosts(snap.bossPowerBoosts || 0);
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
      if (ev === 'start_level') {
        startLevel(Number(msg.levelId), false, {
          pathQuestions: msg.pathQuestions as ThemeQuestion[],
          bossQuestions: msg.bossQuestions as ThemeQuestion[],
          obstacles: msg.obstacles as TrailObstacle[],
        });
      } else if (ev === 'obstacle_hit') {
        handleAttackObstacle(String(msg.obstacleId), true);
      } else if (ev === 'reach_checkpoint') {
        handleReachCheckpoint(Number(msg.idx), true);
      } else if (ev === 'path_choose') {
        handlePathChoose(Number(msg.optionIndex), true);
      } else if (ev === 'path_guess') {
        handlePathGuess(Number(msg.optionIndex), true);
      } else if (ev === 'path_continue') {
        handlePathContinue(true);
      } else if (ev === 'reach_boss') {
        handleReachBoss(true);
      } else if (ev === 'boss_start') {
        handleBossStart(true);
      } else if (ev === 'boss_choose') {
        handleBossChoose(Number(msg.optionIndex), true);
      } else if (ev === 'boss_guess') {
        handleBossGuess(Number(msg.optionIndex), true);
      } else if (ev === 'boss_timeout') {
        handleBossTimeout(msg.phase as 'choose' | 'guess', true);
      }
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
            equippedCosmetics: user?.progress.equippedCosmetics || DEFAULT_EQUIPPED,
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

  const handleBuyCosmetic = (item: CosmeticItem) => {
    if (!user) return;
    if (user.progress.unlockedCosmetics.includes(item.id)) return;
    if (user.progress.coins < item.price) return;

    const nextCoins = user.progress.coins - item.price;
    const nextUnlocked = Array.from(new Set([...user.progress.unlockedCosmetics, item.id]));
    const nextEquipped = { ...user.progress.equippedCosmetics };

    if (item.category === 'hat') {
      nextEquipped.boyHat = item.id as EquippedCosmetics['boyHat'];
      nextEquipped.girlHat = item.id as EquippedCosmetics['girlHat'];
    } else if (item.category === 'outfit') {
      nextEquipped.boyOutfit = item.id as EquippedCosmetics['boyOutfit'];
      nextEquipped.girlOutfit = item.id as EquippedCosmetics['girlOutfit'];
    } else if (item.category === 'companion') {
      nextEquipped.companion = item.id as EquippedCosmetics['companion'];
    } else if (item.category === 'trail') {
      nextEquipped.trail = item.id as EquippedCosmetics['trail'];
    }

    updateProgress({
      coins: nextCoins,
      unlockedCosmetics: nextUnlocked,
      equippedCosmetics: nextEquipped,
    });

    if (wsRef.current?.readyState === 1 && roomState) {
      wsRef.current.send(
        JSON.stringify({
          type: 'update_setup',
          setup: { ...roomState.setup, equippedCosmetics: nextEquipped },
        })
      );
    }
  };

  const handleEquipCosmetics = (patch: Partial<EquippedCosmetics>) => {
    if (!user) return;
    const nextEquipped = { ...user.progress.equippedCosmetics, ...patch };
    updateProgress({ equippedCosmetics: nextEquipped });

    if (wsRef.current?.readyState === 1 && roomState) {
      wsRef.current.send(
        JSON.stringify({
          type: 'update_setup',
          setup: { ...roomState.setup, equippedCosmetics: nextEquipped },
        })
      );
    }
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
          equippedCosmetics={user.progress.equippedCosmetics}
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

  if (screen === 'shop') {
    return (
      <ForestBackdrop>
        <ShopModal
          progress={user.progress}
          onBuyItem={handleBuyCosmetic}
          onEquipCosmetics={handleEquipCosmetics}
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
          onOpenShop={() => setScreen('shop')}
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

  const activeResponderSlot: 'p1' | 'p2' | null = pathEncounter
    ? pathEncounter.index % 2 === 0
      ? 'p1'
      : 'p2'
    : bossBattle && (bossBattle.stage === 'choose' || bossBattle.stage === 'guess')
    ? bossBattle.roundIdx % 2 === 0
      ? 'p1'
      : 'p2'
    : null;

  const activePhase: 'choose' | 'guess' | null = pathEncounter
    ? pathEncounter.phase === 'choose'
      ? 'choose'
      : pathEncounter.phase === 'guess'
      ? 'guess'
      : null
    : bossBattle && (bossBattle.stage === 'choose' || bossBattle.stage === 'guess')
    ? bossBattle.stage
    : null;

  const nextCheckpointIdx = [0, 1, 2, 3, 4].find((i) => !clearedCheckpoints.includes(i));
  const activePathQuestion =
    pathEncounter &&
    (runPathQuestions[pathEncounter.index] ||
      currentLevel.questionPool[pathEncounter.index]);

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-[#1b3014]">
      {/* Top Woodland HUD Bar */}
      <header className="relative z-20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-1.5 sm:py-2 bg-[#F6F0D8] border-b-[3px] border-[#3B2313] shadow-md">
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
                {copiedHudLink ? (
                  <Check size={13} className="text-[#5B8E2D]" />
                ) : (
                  <Globe size={13} className="text-[#2274A5]" />
                )}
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

          {bossShields > 0 && (
            <span
              title="Escudos ativos para o Boss"
              className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#DBEAFE] border border-[#2563EB] text-[#1E3A8A] inline-flex items-center gap-1"
            >
              <Shield size={12} /> {bossShields}
            </span>
          )}
          {bossPowerBoosts > 0 && (
            <span
              title="Bónus de Dano ao Boss"
              className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#D97706] text-[#92400E] inline-flex items-center gap-1"
            >
              <Zap size={12} /> +{bossPowerBoosts * 15}%
            </span>
          )}

          <div className="flex items-center gap-0.5 sm:gap-1 bg-[#FAF5E4] border-2 border-[#3B2313] px-2 py-0.5 sm:py-1 rounded-full shrink-0">
            {Array.from({ length: Math.max(MAX_HEARTS, hearts) }).map((_, idx) => (
              <Heart
                key={idx}
                size={13}
                className={
                  idx < hearts ? 'text-[#C9332B] fill-[#C9332B]' : 'text-[#C4B796]'
                }
              />
            ))}
          </div>

          <span className="text-[11px] sm:text-xs font-extrabold text-[#3B2313] bg-[#E5A024]/30 border border-[#3B2313]/40 px-2 py-0.5 sm:py-1 rounded-full shrink-0 inline-flex items-center gap-1">
            <Coins size={12} className="text-[#92400E]" />
            {user.progress.coins}
          </span>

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
                {copiedHudLink ? (
                  <Check size={14} className="text-[#5B8E2D]" />
                ) : (
                  <Globe size={14} className="text-[#2274A5]" />
                )}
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
          pathQuestions={runPathQuestions}
          obstacles={obstacles}
          obstacleHpMap={obstacleHpMap}
          defeatedObstacleIds={defeatedObstacleIds}
          equippedCosmetics={equippedCosmetics}
          protagonistP1={protagonistP1}
          boyName={boyName}
          girlName={girlName}
          coopMode={coopMode}
          onlineSlot={onlineSlot}
          clearedCheckpoints={clearedCheckpoints}
          bossDefeated={bossBattle?.stage === 'victory'}
          bossHpRatio={(bossBattle?.bossHp ?? 100) / 100}
          encounterActive={Boolean(pathEncounter || bossBattle || inGameTourOpen || pathDefeatOpen)}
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
          onAttackObstacle={(obsId) => handleAttackObstacle(obsId)}
          onNearObstacleChange={setNearObstacle}
          resetToken={resetToken}
        />

        {/* Bonus Earned Toast */}
        {bonusToast && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full bg-[#FEF08A] border-2 border-[#3B2313] shadow-lg text-xs sm:text-sm font-extrabold text-[#3B2313]">
            {bonusToast}
          </div>
        )}

        {/* Waiting for Remote Online Partner Banner */}
        {coopMode === 'online' &&
          roomState &&
          !roomState.guestConnected &&
          !pathEncounter &&
          !bossBattle && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-xl">
              <div className="storybook-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#E6F2FC] border-[#2274A5]">
                <div className="text-xs font-extrabold text-[#153E5C]">
                  Sala Online{' '}
                  <span className="px-1.5 py-0.5 rounded bg-[#FFFDF5] border border-[#3B2313]">
                    {roomState.code}
                  </span>{' '}
                  · À espera do par à distância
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
                  {copiedHudLink ? 'Copiado!' : 'Copiar Link de Convite'}
                </button>
              </div>
            </div>
          )}

        {/* Level Story Opening Card */}
        {storyBannerOpen &&
          !pathEncounter &&
          !bossBattle &&
          !(coopMode === 'online' && roomState && !roomState.guestConnected) && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-xl">
              <div className="storybook-card p-3.5 sm:p-4 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#5B8E2D]">
                    <Sparkles size={14} />
                    <span>
                      Nível {currentLevel.id} · Tema: {currentLevel.title}
                    </span>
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

        {/* Bottom Co-op Controls & Obstacle Attack */}
        {!pathEncounter && !bossBattle && !pathDefeatOpen && (
          <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 w-[95%] max-w-2xl flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#F6F0D8]/95 border-[2.5px] border-[#3B2313] shadow-lg">
            <div className="text-[11px] sm:text-xs font-bold text-[#3B2313] min-w-0 truncate">
              {nearObstacle ? (
                <span className="text-[#B45309] font-extrabold">
                  ⚡ Perto de {nearObstacle.name} ({nearObstacle.bonusLabel})!
                </span>
              ) : coopMode === 'local' ? (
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
                    <strong>Sala {roomState?.code}:</strong> Move com{' '}
                    <kbd className="px-1 bg-[#E5DAB7] border border-[#3B2313]/30 rounded">WASD</kbd> /{' '}
                    <kbd className="px-1 bg-[#E5DAB7] border border-[#3B2313]/30 rounded">Setas</kbd> ou clique!
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {nearObstacle && (
                <button
                  type="button"
                  onClick={() => handleAttackObstacle(nearObstacle.id)}
                  className="wood-btn wood-btn-crimson px-3 py-1.5 text-xs animate-pulse"
                >
                  <Zap size={14} />
                  Atacar ({obstacleHpMap[nearObstacle.id] ?? nearObstacle.maxHp})
                </button>
              )}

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
                  {nextCheckpointIdx !== undefined ? `Marco ${nextCheckpointIdx + 1}` : 'Boss'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Path Milestone Choose & Guess Overlay */}
        {pathEncounter && activePathQuestion && (
          <PathEncounterOverlay
            encounterIndex={pathEncounter.index}
            question={activePathQuestion}
            responderSlot={pathEncounter.index % 2 === 0 ? 'p1' : 'p2'}
            guesserSlot={pathEncounter.index % 2 === 0 ? 'p2' : 'p1'}
            responderWho={slotToWho(pathEncounter.index % 2 === 0 ? 'p1' : 'p2')}
            responderName={slotToName(pathEncounter.index % 2 === 0 ? 'p1' : 'p2')}
            guesserWho={slotToWho(pathEncounter.index % 2 === 0 ? 'p2' : 'p1')}
            guesserName={slotToName(pathEncounter.index % 2 === 0 ? 'p2' : 'p1')}
            coopMode={coopMode}
            onlineSlot={onlineSlot}
            phase={pathEncounter.phase}
            selectedIndex={pathEncounter.selectedIndex}
            guessedIndex={pathEncounter.guessedIndex}
            equippedCosmetics={equippedCosmetics}
            onResponderPick={(idx) => handlePathChoose(idx)}
            onConfirmHandoff={handlePathHandoff}
            onGuesserPick={(idx) => handlePathGuess(idx)}
            onContinueTrail={() => handlePathContinue()}
          />
        )}

        {/* Trail Hearts Depleted Modal */}
        {pathDefeatOpen && (
          <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#120F16]/65 backdrop-blur-[2px]">
            <div className="storybook-card modal-enter w-full max-w-md p-6 text-center space-y-4">
              <h2 className="text-2xl font-extrabold text-[#8F1D17]">
                Os corações esgotaram-se no trilho!
              </h2>
              <p className="text-sm font-bold text-[#4D341F]">
                Ao reiniciar o nível recebem um conjunto totalmente novo de perguntas e novos obstáculos com bónus!
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startLevel(currentLevel.id)}
                  className="wood-btn wood-btn-primary px-5 py-2.5 text-sm"
                >
                  Recomeçar com Novas Perguntas
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('menu')}
                  className="wood-btn wood-btn-cream px-4 py-2.5 text-sm"
                >
                  Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5-Second Flash Boss Battle (Choose + Guess) */}
        {bossBattle && (
          <BossFlashBattle
            level={currentLevel}
            bossQuestions={
              runBossQuestions.length > 0
                ? runBossQuestions
                : currentLevel.questionPool.slice(5, 10)
            }
            protagonistP1={protagonistP1}
            boyName={boyName}
            girlName={girlName}
            coopMode={coopMode}
            onlineSlot={onlineSlot}
            hearts={hearts}
            maxHearts={Math.max(MAX_HEARTS, hearts)}
            bossHp={bossBattle.bossHp}
            roundIdx={bossBattle.roundIdx}
            stage={bossBattle.stage}
            selectedIndex={bossBattle.selectedIndex}
            guessedIndex={bossBattle.guessedIndex}
            feedbackText={bossBattle.feedbackText}
            feedbackKind={bossBattle.feedbackKind}
            combo={bossBattle.combo}
            score={levelScore}
            bossShields={bossShields}
            bossPowerBoosts={bossPowerBoosts}
            equippedCosmetics={equippedCosmetics}
            onStartBattle={() => handleBossStart()}
            onFlashChoose={(idx) => handleBossChoose(idx)}
            onFlashGuess={(idx) => handleBossGuess(idx)}
            onFlashTimeout={(phase) => handleBossTimeout(phase)}
            onRetryBoss={() => handleBossStart()}
            onNextLevel={() => startLevel(Math.min(20, currentLevel.id + 1))}
            onOpenShop={() => {
              setBossBattle(null);
              setScreen('shop');
            }}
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
