import React, { useEffect, useRef } from 'react';
import {
  CoOpMode,
  EquippedCosmetics,
  LevelDefinition,
  ProtagonistId,
  ThemeQuestion,
  TrailObstacle,
} from '../types/game';
import {
  drawTopDownBoss,
  drawTopDownCompanion,
  drawTopDownProtagonist,
  drawTrailObstacle,
} from './sprites';

export interface PlayerPos {
  x: number;
  y: number;
  facingAngle: number;
  walkPhase: number;
  isMoving: boolean;
}

export interface CanvasVisualPulse {
  id: number;
  kind: 'approve' | 'boss_hit' | 'player_hurt' | 'obstacle_hit';
  x?: number;
  y?: number;
}

interface ForestCanvasProps {
  level: LevelDefinition;
  pathQuestions: ThemeQuestion[];
  obstacles: TrailObstacle[];
  obstacleHpMap: Record<string, number>;
  defeatedObstacleIds: string[];
  equippedCosmetics: EquippedCosmetics;
  protagonistP1: ProtagonistId;
  boyName: string;
  girlName: string;
  coopMode: CoOpMode;
  onlineSlot: 'p1' | 'p2' | null;
  clearedCheckpoints: number[];
  bossDefeated: boolean;
  bossHpRatio: number;
  encounterActive: boolean;
  inBossFight: boolean;
  activeResponderSlot: 'p1' | 'p2' | null;
  activePhase: 'choose' | 'guess' | null;
  visualPulse: CanvasVisualPulse | null;
  autoAdvancePressed: boolean;
  remoteP2Pos?: { x: number; y: number; facingAngle: number; isMoving: boolean } | null;
  onLocalMoveBroadcast?: (pos: { x: number; y: number; facingAngle: number; isMoving: boolean }) => void;
  onReachCheckpoint: (idx: number) => void;
  onReachBoss: () => void;
  onAttackObstacle: (obstacleId: string) => void;
  onNearObstacleChange: (obs: TrailObstacle | null) => void;
  resetToken: number;
}

export const WORLD_W = 960;
export const WORLD_H = 2500;
export const CHECKPOINT_YS = [1980, 1630, 1280, 930, 590];
export const BOSS_Y = 230;
export const START_Y = 2310;

export function getCanvasViewport(cssW: number, cssH: number, inBossFight: boolean) {
  const visibleWorldW =
    cssW < 520 ? (inBossFight ? 620 : 500) : cssW < 820 ? 700 : WORLD_W;
  const scale = Math.min(cssW / visibleWorldW, 1.15);
  const viewW = cssW / scale;
  const viewH = cssH / scale;
  const offsetX = (cssW - WORLD_W * scale) / 2;
  return { scale, offsetX, viewW, viewH };
}

export function getTrailCenterX(y: number): number {
  return 480 + Math.sin(y * 0.0042) * 62 + Math.cos(y * 0.0019) * 24;
}

export function getTrailHalfWidth(y: number): number {
  if (y < 360) {
    const t = Math.max(0, Math.min(1, (360 - y) / 140));
    return 155 + t * 145;
  }
  let extra = 0;
  for (const cy of CHECKPOINT_YS) {
    const d = Math.abs(y - cy);
    if (d < 90) {
      extra = Math.max(extra, (1 - d / 90) * 34);
    }
  }
  return 148 + extra;
}

interface SceneryProp {
  kind: 'tree' | 'mushroom' | 'rock' | 'bush' | 'vine' | 'flower';
  x: number;
  y: number;
  scale: number;
  variant: number;
}

interface Butterfly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  phase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateProps(levelId: number): SceneryProp[] {
  const rand = seededRand(levelId * 997 + 42);
  const props: SceneryProp[] = [];

  for (let y = 120; y <= 2420; y += 52) {
    const cx = getTrailCenterX(y);
    const hw = getTrailHalfWidth(y);

    for (const side of [-1, 1]) {
      const bankInner = cx + side * (hw + 32);
      const bankOuter = side === -1 ? 45 : WORLD_W - 45;

      if (rand() > 0.15) {
        const tx = bankInner + side * (28 + rand() * 140);
        const clampedX = Math.max(36, Math.min(WORLD_W - 36, tx));
        props.push({
          kind: 'tree',
          x: clampedX,
          y: y + (rand() - 0.5) * 32,
          scale: 0.85 + rand() * 0.45,
          variant: Math.floor(rand() * 3),
        });
      }

      if (rand() > 0.35) {
        props.push({
          kind: 'tree',
          x: bankOuter + (rand() - 0.5) * 45,
          y: y + (rand() - 0.5) * 36,
          scale: 0.95 + rand() * 0.4,
          variant: Math.floor(rand() * 3),
        });
      }

      if (rand() > 0.3) {
        props.push({
          kind: 'bush',
          x: cx + side * (hw + 12 + rand() * 24),
          y: y + (rand() - 0.5) * 28,
          scale: 0.75 + rand() * 0.45,
          variant: Math.floor(rand() * 2),
        });
      }

      if (rand() > 0.62) {
        props.push({
          kind: 'mushroom',
          x: cx + side * (hw - 4 + rand() * 30),
          y: y + (rand() - 0.5) * 24,
          scale: 0.85 + rand() * 0.4,
          variant: Math.floor(rand() * 2),
        });
      }

      if (rand() > 0.72) {
        props.push({
          kind: 'rock',
          x: cx + side * (hw + 8 + rand() * 38),
          y: y + (rand() - 0.5) * 24,
          scale: 0.8 + rand() * 0.5,
          variant: Math.floor(rand() * 2),
        });
      }

      if (rand() > 0.82) {
        props.push({
          kind: 'vine',
          x: cx + side * (hw + 18),
          y: y,
          scale: side,
          variant: Math.floor(rand() * 3),
        });
      }

      if (rand() > 0.5) {
        props.push({
          kind: 'flower',
          x: cx + side * (hw * 0.45 + rand() * (hw * 0.48)),
          y: y + (rand() - 0.5) * 32,
          scale: 0.9 + rand() * 0.35,
          variant: Math.floor(rand() * 3),
        });
      }
    }
  }

  const bossCx = getTrailCenterX(BOSS_Y);
  for (let i = 0; i <= 14; i++) {
    const angle = Math.PI + (i / 14) * Math.PI;
    const r = 305 + (rand() - 0.5) * 45;
    const tx = bossCx + Math.cos(angle) * r;
    const ty = BOSS_Y + 40 + Math.sin(angle) * (r * 0.72);
    props.push({
      kind: 'tree',
      x: Math.max(36, Math.min(WORLD_W - 36, tx)),
      y: Math.max(24, ty),
      scale: 0.9 + rand() * 0.4,
      variant: Math.floor(rand() * 3),
    });
    if (i % 2 === 0) {
      props.push({
        kind: rand() > 0.45 ? 'bush' : 'mushroom',
        x: bossCx + Math.cos(angle) * 265,
        y: BOSS_Y + 40 + Math.sin(angle) * 185,
        scale: 0.9,
        variant: i % 2,
      });
    }
  }

  return props;
}

export const ForestCanvas: React.FC<ForestCanvasProps> = ({
  level,
  pathQuestions,
  obstacles,
  obstacleHpMap,
  defeatedObstacleIds,
  equippedCosmetics,
  protagonistP1,
  boyName,
  girlName,
  coopMode,
  onlineSlot,
  clearedCheckpoints,
  bossDefeated,
  bossHpRatio,
  encounterActive,
  inBossFight,
  activeResponderSlot,
  activePhase,
  visualPulse,
  autoAdvancePressed,
  remoteP2Pos,
  onLocalMoveBroadcast,
  onReachCheckpoint,
  onReachBoss,
  onAttackObstacle,
  onNearObstacleChange,
  resetToken,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef<SceneryProp[]>([]);
  const keysRef = useRef<Record<string, boolean>>({});
  const pointerTargetRef = useRef<{ x: number; y: number } | null>(null);
  const pointerDraggingRef = useRef<boolean>(false);
  const particlesRef = useRef<Particle[]>([]);
  const butterfliesRef = useRef<Butterfly[]>([]);
  const lastNearObsIdRef = useRef<string | null>(null);
  const trailEmitTimerRef = useRef<number>(0);

  const p1Ref = useRef<PlayerPos>({
    x: getTrailCenterX(START_Y) - 48,
    y: START_Y,
    facingAngle: -Math.PI / 2,
    walkPhase: 0,
    isMoving: false,
  });
  const p2Ref = useRef<PlayerPos>({
    x: getTrailCenterX(START_Y) + 48,
    y: START_Y,
    facingAngle: -Math.PI / 2,
    walkPhase: 0,
    isMoving: false,
  });
  const camYRef = useRef<number>(START_Y - 220);
  const shakeRef = useRef<number>(0);
  const bossHurtFlashRef = useRef<number>(0);
  const beamTimerRef = useRef<number>(0);
  const lastBroadcastRef = useRef<number>(0);

  const latestRef = useRef({
    level,
    pathQuestions,
    obstacles,
    obstacleHpMap,
    defeatedObstacleIds,
    equippedCosmetics,
    protagonistP1,
    boyName,
    girlName,
    coopMode,
    onlineSlot,
    clearedCheckpoints,
    bossDefeated,
    bossHpRatio,
    encounterActive,
    inBossFight,
    activeResponderSlot,
    activePhase,
    autoAdvancePressed,
    remoteP2Pos,
    onLocalMoveBroadcast,
    onReachCheckpoint,
    onReachBoss,
    onAttackObstacle,
    onNearObstacleChange,
  });
  latestRef.current = {
    level,
    pathQuestions,
    obstacles,
    obstacleHpMap,
    defeatedObstacleIds,
    equippedCosmetics,
    protagonistP1,
    boyName,
    girlName,
    coopMode,
    onlineSlot,
    clearedCheckpoints,
    bossDefeated,
    bossHpRatio,
    encounterActive,
    inBossFight,
    activeResponderSlot,
    activePhase,
    autoAdvancePressed,
    remoteP2Pos,
    onLocalMoveBroadcast,
    onReachCheckpoint,
    onReachBoss,
    onAttackObstacle,
    onNearObstacleChange,
  };

  useEffect(() => {
    propsRef.current = generateProps(level.id);
    const colors = ['#FF4D9D', '#FF8A1D', '#FFE629', '#38BDF8'];
    const rand = seededRand(level.id * 313);
    butterfliesRef.current = Array.from({ length: 18 }, (_, i) => ({
      x: 140 + rand() * 680,
      y: 220 + rand() * 2100,
      vx: (rand() - 0.5) * 28,
      vy: (rand() - 0.5) * 18,
      color: colors[i % colors.length],
      phase: rand() * Math.PI * 2,
    }));
  }, [level.id, level.palette.accent]);

  useEffect(() => {
    const cx = getTrailCenterX(START_Y);
    p1Ref.current = {
      x: cx - 50,
      y: START_Y,
      facingAngle: -Math.PI / 2,
      walkPhase: 0,
      isMoving: false,
    };
    p2Ref.current = {
      x: cx + 50,
      y: START_Y,
      facingAngle: -Math.PI / 2,
      walkPhase: 0,
      isMoving: false,
    };
    camYRef.current = START_Y - 220;
    pointerTargetRef.current = null;
    particlesRef.current = [];
    lastNearObsIdRef.current = null;
  }, [level.id, resetToken]);

  useEffect(() => {
    if (inBossFight) {
      const cx = getTrailCenterX(BOSS_Y + 125);
      p1Ref.current.x = cx - 58;
      p1Ref.current.y = BOSS_Y + 125;
      p1Ref.current.facingAngle = -Math.PI / 2;
      p2Ref.current.x = cx + 58;
      p2Ref.current.y = BOSS_Y + 125;
      p2Ref.current.facingAngle = -Math.PI / 2;
      pointerTargetRef.current = null;
    }
  }, [inBossFight]);

  useEffect(() => {
    if (!visualPulse) return;
    if (visualPulse.kind === 'approve') {
      const midX = (p1Ref.current.x + p2Ref.current.x) / 2;
      const midY = (p1Ref.current.y + p2Ref.current.y) / 2 - 25;
      for (let i = 0; i < 26; i++) {
        const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
        const speed = 50 + Math.random() * 110;
        particlesRef.current.push({
          x: midX,
          y: midY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.4,
          color: i % 2 === 0 ? '#FACC15' : '#86EFAC',
          size: 3.5 + Math.random() * 3,
        });
      }
    } else if (visualPulse.kind === 'obstacle_hit') {
      const ox = visualPulse.x ?? (p1Ref.current.x + p2Ref.current.x) / 2;
      const oy = visualPulse.y ?? (p1Ref.current.y + p2Ref.current.y) / 2 - 30;
      shakeRef.current = 4;
      for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 55 + Math.random() * 110;
        particlesRef.current.push({
          x: ox,
          y: oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.3,
          color: i % 2 === 0 ? '#FFE033' : '#FB923C',
          size: 3.5 + Math.random() * 3,
        });
      }
    } else if (visualPulse.kind === 'boss_hit') {
      bossHurtFlashRef.current = 0.38;
      beamTimerRef.current = 0.45;
      shakeRef.current = 6;
      const bx = getTrailCenterX(BOSS_Y);
      for (let i = 0; i < 30; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 150;
        particlesRef.current.push({
          x: bx,
          y: BOSS_Y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.35,
          color: i % 2 === 0 ? '#FBBF24' : '#34D399',
          size: 4 + Math.random() * 3.5,
        });
      }
    } else if (visualPulse.kind === 'player_hurt') {
      shakeRef.current = 11;
      for (const p of [p1Ref.current, p2Ref.current]) {
        for (let i = 0; i < 14; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 45 + Math.random() * 90;
          particlesRef.current.push({
            x: p.x,
            y: p.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.3,
            color: '#EF4444',
            size: 3.5 + Math.random() * 2.5,
          });
        }
      }
    }
  }, [visualPulse]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      keysRef.current[e.code] = true;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) &&
        !latestRef.current.encounterActive
      ) {
        e.preventDefault();
      }
      // Keyboard shortcut E or Enter to attack nearby obstacle
      if (
        (e.code === 'KeyE' || e.code === 'Enter') &&
        !latestRef.current.encounterActive &&
        lastNearObsIdRef.current
      ) {
        latestRef.current.onAttackObstacle(lastNearObsIdRef.current);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let triggerCooldown = 0;

    const clampToTrail = (p: PlayerPos, maxProgressY: number) => {
      p.y = Math.max(maxProgressY, Math.min(WORLD_H - 95, p.y));
      const cx = getTrailCenterX(p.y);
      const hw = getTrailHalfWidth(p.y) - 22;
      p.x = Math.max(cx - hw, Math.min(cx + hw, p.x));
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const state = latestRef.current;

      if (triggerCooldown > 0) triggerCooldown -= dt;
      if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - dt * 26);
      if (bossHurtFlashRef.current > 0) bossHurtFlashRef.current = Math.max(0, bossHurtFlashRef.current - dt);
      if (beamTimerRef.current > 0) beamTimerRef.current = Math.max(0, beamTimerRef.current - dt);

      const nextCheckpointIdx = [0, 1, 2, 3, 4].find((idx) => !state.clearedCheckpoints.includes(idx));
      const barrierY =
        nextCheckpointIdx !== undefined ? CHECKPOINT_YS[nextCheckpointIdx] + 22 : BOSS_Y + 85;

      const speed = 215;
      const keys = keysRef.current;
      const p1 = p1Ref.current;
      const p2 = p2Ref.current;

      if (!state.encounterActive && !state.inBossFight) {
        if (state.coopMode === 'local') {
          let dx1 = 0;
          let dy1 = 0;
          if (keys['KeyA']) dx1 -= 1;
          if (keys['KeyD']) dx1 += 1;
          if (keys['KeyW']) dy1 -= 1;
          if (keys['KeyS']) dy1 += 1;

          let dx2 = 0;
          let dy2 = 0;
          if (keys['ArrowLeft']) dx2 -= 1;
          if (keys['ArrowRight']) dx2 += 1;
          if (keys['ArrowUp']) dy2 -= 1;
          if (keys['ArrowDown']) dy2 += 1;

          if (keys['Space'] || state.autoAdvancePressed) {
            const targetY = Math.max(barrierY - 12, Math.min(p1.y, p2.y) - 65);
            const tCx = getTrailCenterX(targetY);
            if (dx1 === 0 && dy1 === 0) {
              const tx = tCx - 48;
              const d = Math.hypot(tx - p1.x, targetY - p1.y);
              if (d > 6) {
                dx1 = (tx - p1.x) / d;
                dy1 = (targetY - p1.y) / d;
              }
            }
            if (dx2 === 0 && dy2 === 0) {
              const tx = tCx + 48;
              const d = Math.hypot(tx - p2.x, targetY - p2.y);
              if (d > 6) {
                dx2 = (tx - p2.x) / d;
                dy2 = (targetY - p2.y) / d;
              }
            }
          } else if (pointerTargetRef.current) {
            const pt = pointerTargetRef.current;
            const d1 = Math.hypot(pt.x - 42 - p1.x, pt.y - p1.y);
            const d2 = Math.hypot(pt.x + 42 - p2.x, pt.y - p2.y);
            if (d1 < 14 && d2 < 14) {
              pointerTargetRef.current = null;
            } else {
              if (dx1 === 0 && dy1 === 0 && d1 > 10) {
                dx1 = (pt.x - 42 - p1.x) / d1;
                dy1 = (pt.y - p1.y) / d1;
              }
              if (dx2 === 0 && dy2 === 0 && d2 > 10) {
                dx2 = (pt.x + 42 - p2.x) / d2;
                dy2 = (pt.y - p2.y) / d2;
              }
            }
          }

          if (dx1 !== 0 || dy1 !== 0) {
            const len = Math.hypot(dx1, dy1) || 1;
            p1.x += (dx1 / len) * speed * dt;
            p1.y += (dy1 / len) * speed * dt;
            p1.facingAngle = Math.atan2(dy1, dx1);
            p1.walkPhase += dt * 11;
            p1.isMoving = true;
          } else {
            p1.isMoving = false;
            p1.walkPhase += dt * 1.5;
          }

          if (dx2 !== 0 || dy2 !== 0) {
            const len = Math.hypot(dx2, dy2) || 1;
            p2.x += (dx2 / len) * speed * dt;
            p2.y += (dy2 / len) * speed * dt;
            p2.facingAngle = Math.atan2(dy2, dx2);
            p2.walkPhase += dt * 11;
            p2.isMoving = true;
          } else {
            p2.isMoving = false;
            p2.walkPhase += dt * 1.5;
          }

          clampToTrail(p1, barrierY - 10);
          clampToTrail(p2, barrierY - 10);
        } else {
          const mySlot = state.onlineSlot || 'p1';
          const myPlayer = mySlot === 'p1' ? p1 : p2;
          const peerPlayer = mySlot === 'p1' ? p2 : p1;

          let dx = 0;
          let dy = 0;
          if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
          if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
          if (keys['KeyW'] || keys['ArrowUp'] || keys['Space'] || state.autoAdvancePressed) dy -= 1;
          if (keys['KeyS'] || keys['ArrowDown']) dy += 1;

          if (dx === 0 && dy === 0 && pointerTargetRef.current) {
            const pt = pointerTargetRef.current;
            const offset = mySlot === 'p1' ? -42 : 42;
            const dist = Math.hypot(pt.x + offset - myPlayer.x, pt.y - myPlayer.y);
            if (dist < 12) {
              pointerTargetRef.current = null;
            } else {
              dx = (pt.x + offset - myPlayer.x) / dist;
              dy = (pt.y - myPlayer.y) / dist;
            }
          }

          if (dx !== 0 || dy !== 0) {
            const len = Math.hypot(dx, dy) || 1;
            myPlayer.x += (dx / len) * speed * dt;
            myPlayer.y += (dy / len) * speed * dt;
            myPlayer.facingAngle = Math.atan2(dy, dx);
            myPlayer.walkPhase += dt * 11;
            myPlayer.isMoving = true;
          } else {
            myPlayer.isMoving = false;
            myPlayer.walkPhase += dt * 1.5;
          }
          clampToTrail(myPlayer, barrierY - 10);

          if (state.remoteP2Pos) {
            peerPlayer.x += (state.remoteP2Pos.x - peerPlayer.x) * Math.min(1, dt * 14);
            peerPlayer.y += (state.remoteP2Pos.y - peerPlayer.y) * Math.min(1, dt * 14);
            peerPlayer.facingAngle = state.remoteP2Pos.facingAngle;
            peerPlayer.isMoving = state.remoteP2Pos.isMoving;
            peerPlayer.walkPhase += dt * (peerPlayer.isMoving ? 11 : 1.5);
          }

          if (state.onLocalMoveBroadcast && now - lastBroadcastRef.current > 45) {
            lastBroadcastRef.current = now;
            state.onLocalMoveBroadcast({
              x: myPlayer.x,
              y: myPlayer.y,
              facingAngle: myPlayer.facingAngle,
              isMoving: myPlayer.isMoving,
            });
          }
        }

        // Check nearby obstacle proximity
        let foundNear: TrailObstacle | null = null;
        for (const obs of state.obstacles) {
          if (state.defeatedObstacleIds.includes(obs.id)) continue;
          const ox = getTrailCenterX(obs.y) + obs.laneOffset;
          const d1 = Math.hypot(p1.x - ox, p1.y - obs.y);
          const d2 = Math.hypot(p2.x - ox, p2.y - obs.y);
          if (Math.min(d1, d2) < 96) {
            foundNear = obs;
            break;
          }
        }
        const nextNearId = foundNear ? foundNear.id : null;
        if (nextNearId !== lastNearObsIdRef.current) {
          lastNearObsIdRef.current = nextNearId;
          state.onNearObstacleChange(foundNear);
        }

        if (triggerCooldown <= 0) {
          if (nextCheckpointIdx !== undefined) {
            const cy = CHECKPOINT_YS[nextCheckpointIdx];
            if (p1.y <= cy + 48 && p2.y <= cy + 48) {
              triggerCooldown = 1.2;
              pointerTargetRef.current = null;
              state.onReachCheckpoint(nextCheckpointIdx);
            }
          } else if (!state.bossDefeated) {
            if (p1.y <= BOSS_Y + 135 && p2.y <= BOSS_Y + 135) {
              triggerCooldown = 1.2;
              pointerTargetRef.current = null;
              state.onReachBoss();
            }
          }
        }
      } else {
        p1.isMoving = false;
        p2.isMoving = false;
        p1.walkPhase += dt * 1.5;
        p2.walkPhase += dt * 1.5;
      }

      // Cosmetic Trail FX particles when moving
      const trailFx = state.equippedCosmetics.trail;
      if (trailFx !== 'classic' && (p1.isMoving || p2.isMoving)) {
        trailEmitTimerRef.current += dt;
        if (trailEmitTimerRef.current >= 0.08) {
          trailEmitTimerRef.current = 0;
          for (const p of [p1, p2]) {
            if (!p.isMoving) continue;
            particlesRef.current.push({
              x: p.x + (Math.random() - 0.5) * 14,
              y: p.y + 12,
              vx: (Math.random() - 0.5) * 18,
              vy: 14 + Math.random() * 14,
              life: 0,
              maxLife: 0.65,
              color:
                trailFx === 'petal_trail'
                  ? Math.random() > 0.5
                    ? '#FF5EA8'
                    : '#FFE033'
                  : Math.random() > 0.5
                  ? '#FACC15'
                  : '#FFFFFF',
              size: trailFx === 'petal_trail' ? 3.8 : 3.2,
            });
          }
        }
      }

      for (const b of butterfliesRef.current) {
        b.phase += dt * 7;
        b.x += b.vx * dt + Math.sin(b.phase * 0.25) * 14 * dt;
        b.y += b.vy * dt + Math.cos(b.phase * 0.2) * 10 * dt;
        if (b.x < 40 || b.x > WORLD_W - 40) b.vx *= -1;
        if (b.y < 80 || b.y > WORLD_H - 80) b.vy *= -1;
      }

      particlesRef.current = particlesRef.current.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        return pt.life < pt.maxLife;
      });

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const targetW = Math.max(1, Math.floor(rect.width * dpr));
        const targetH = Math.max(1, Math.floor(rect.height * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const cssW = rect.width;
          const cssH = rect.height;
          const { scale, offsetX, viewW, viewH } = getCanvasViewport(
            cssW,
            cssH,
            state.inBossFight
          );

          const avgY = state.inBossFight
            ? BOSS_Y + 95
            : (p1.y + p2.y) / 2 - viewH * 0.14;
          const desiredCamY = Math.max(0, Math.min(WORLD_H - viewH, avgY - viewH * 0.45));
          camYRef.current += (desiredCamY - camYRef.current) * Math.min(1, dt * 6.5);

          ctx.save();
          ctx.scale(dpr, dpr);

          const pal = state.level.palette;
          ctx.fillStyle = pal.outerBg;
          ctx.fillRect(0, 0, cssW, cssH);

          const sx = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current : 0;
          const sy = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current : 0;

          ctx.translate(offsetX + sx, -camYRef.current * scale + sy);
          ctx.scale(scale, scale);

          const visTop = Math.max(0, camYRef.current - 140);
          const visBot = Math.min(WORLD_H, camYRef.current + viewH + 140);

          const gradFloor = ctx.createLinearGradient(0, visTop, WORLD_W, visTop);
          gradFloor.addColorStop(0, pal.outerBg);
          gradFloor.addColorStop(0.18, pal.streamColor);
          gradFloor.addColorStop(0.5, pal.canopyDark);
          gradFloor.addColorStop(0.82, pal.streamColor);
          gradFloor.addColorStop(1, pal.outerBg);
          ctx.fillStyle = gradFloor;
          ctx.fillRect(-viewW, visTop, WORLD_W + viewW * 2, visBot - visTop);

          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 2;
          const timeS = now * 0.001;
          for (let wy = Math.floor(visTop / 90) * 90; wy < visBot; wy += 90) {
            const cx = getTrailCenterX(wy);
            const hw = getTrailHalfWidth(wy);
            ctx.beginPath();
            ctx.arc(cx - hw - 135, wy + Math.sin(timeS + wy) * 5, 16, 0.2, Math.PI - 0.2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx + hw + 135, wy + Math.cos(timeS + wy) * 5, 16, 0.2, Math.PI - 0.2);
            ctx.stroke();
          }

          const stepY = 24;
          const startY = Math.max(240, Math.floor(visTop / stepY) * stepY);
          const endY = Math.min(WORLD_H, Math.ceil(visBot / stepY) * stepY);

          const buildPathPolygon = (inflate: number) => {
            if (startY > endY) return;
            ctx.beginPath();
            for (let y = startY; y <= endY; y += stepY) {
              const x = getTrailCenterX(y) - (getTrailHalfWidth(y) + inflate);
              if (y === startY) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            for (let y = endY; y >= startY; y -= stepY) {
              const x = getTrailCenterX(y) + (getTrailHalfWidth(y) + inflate);
              ctx.lineTo(x, y);
            }
            ctx.closePath();
          };

          const drawGladeEllipse = (inflate: number, color: string, alpha = 1) => {
            if (visTop > 500) return;
            const bx = getTrailCenterX(BOSS_Y);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.ellipse(bx, BOSS_Y + 40, 290 + inflate, 195 + inflate * 0.75, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          };

          drawGladeEllipse(10, pal.trailEdge);
          if (startY <= endY) {
            buildPathPolygon(10);
            ctx.fillStyle = pal.trailEdge;
            ctx.fill();
          }

          drawGladeEllipse(0, pal.trailBg);
          if (startY <= endY) {
            buildPathPolygon(0);
            ctx.fillStyle = pal.trailBg;
            ctx.fill();
          }

          drawGladeEllipse(-28, pal.trailLaneTint, 0.72);
          if (startY <= endY) {
            buildPathPolygon(-24);
            ctx.fillStyle = pal.trailLaneTint;
            ctx.globalAlpha = 0.72;
            ctx.fill();
            ctx.globalAlpha = 1;
          }

          ctx.beginPath();
          for (let y = Math.max(380, startY); y <= endY; y += 20) {
            const cx = getTrailCenterX(y) + Math.sin(y * 0.015) * 4;
            if (y === Math.max(380, startY)) ctx.moveTo(cx, y);
            else ctx.lineTo(cx, y);
          }
          ctx.strokeStyle = 'rgba(42, 68, 22, 0.42)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([12, 10]);
          ctx.stroke();
          ctx.setLineDash([]);

          if (visTop < 420) {
            const bx = getTrailCenterX(BOSS_Y);
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(bx, BOSS_Y + 40, 235, 165, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(246, 240, 216, 0.16)';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = pal.accent;
            ctx.setLineDash([10, 8]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          CHECKPOINT_YS.forEach((cy, idx) => {
            if (cy < visTop - 100 || cy > visBot + 100) return;
            const cx = getTrailCenterX(cy);
            const hw = getTrailHalfWidth(cy);
            const cleared = clearedCheckpoints.includes(idx);
            const isNext = nextCheckpointIdx === idx;

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(cx, cy, hw * 0.72, 42, 0, 0, Math.PI * 2);
            ctx.fillStyle = cleared
              ? 'rgba(134, 239, 172, 0.25)'
              : isNext
              ? 'rgba(250, 204, 21, 0.22)'
              : 'rgba(255, 255, 255, 0.08)';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = cleared ? '#86EFAC' : isNext ? '#FACC15' : 'rgba(255,255,255,0.28)';
            ctx.stroke();

            if (!cleared) {
              const shimmer = 0.55 + Math.sin(timeS * 4 + idx) * 0.25;
              ctx.beginPath();
              ctx.moveTo(cx - hw + 8, cy - 12);
              ctx.lineTo(cx + hw - 8, cy - 12);
              ctx.strokeStyle = isNext ? pal.accent : 'rgba(255,255,255,0.35)';
              ctx.globalAlpha = shimmer;
              ctx.lineWidth = isNext ? 5 : 3;
              ctx.stroke();
              ctx.globalAlpha = 1;
            }

            for (const side of [-1, 1]) {
              ctx.fillStyle = cleared ? '#6BA84A' : '#857766';
              ctx.strokeStyle = '#3B2313';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.roundRect(cx + side * (hw - 12) - 12, cy - 28, 24, 34, 8);
              ctx.fill();
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(cx + side * (hw - 12), cy - 18, 5, 0, Math.PI * 2);
              ctx.fillStyle = cleared ? '#86EFAC' : isNext ? '#FACC15' : '#CBD5E1';
              ctx.fill();
            }

            const q = state.pathQuestions[idx];
            const badgeText = cleared
              ? `✓ Marco ${idx + 1}: Superado`
              : `Marco ${idx + 1}: ${q?.environment || 'Desafio'}`;
            ctx.font = '700 12px "Nunito", sans-serif';
            const tw = ctx.measureText(badgeText).width + 20;
            ctx.fillStyle = cleared ? '#DCFCE7' : '#F6F0D8';
            ctx.strokeStyle = '#3B2313';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(cx - tw / 2, cy - 48, tw, 24, 12);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#3B2313';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(badgeText, cx, cy - 35.5);

            if (isNext && !state.encounterActive) {
              const p1Ready = p1.y <= cy + 48;
              const p2Ready = p2.y <= cy + 48;
              if (p1Ready !== p2Ready) {
                const waitText = 'Aguardar pelo par para abrir!';
                ctx.font = '800 12px "Nunito", sans-serif';
                const ww = ctx.measureText(waitText).width + 18;
                ctx.fillStyle = '#FACC15';
                ctx.beginPath();
                ctx.roundRect(cx - ww / 2, cy + 12, ww, 22, 11);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#3B2313';
                ctx.fillText(waitText, cx, cy + 23.5);
              }
            }
            ctx.restore();
          });

          // Draw non-tree props
          for (const prop of propsRef.current) {
            if (prop.y < visTop - 80 || prop.y > visBot + 80) continue;
            if (prop.kind === 'rock') {
              ctx.save();
              ctx.translate(prop.x, prop.y);
              ctx.scale(prop.scale, prop.scale);
              ctx.fillStyle = '#7D6652';
              ctx.strokeStyle = '#3B2313';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.ellipse(0, 0, 18, 12, 0.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#9C836B';
              ctx.beginPath();
              ctx.ellipse(-4, -3, 8, 5, 0.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else if (prop.kind === 'bush') {
              ctx.save();
              ctx.translate(prop.x, prop.y);
              ctx.scale(prop.scale, prop.scale);
              ctx.fillStyle = pal.canopyMid;
              ctx.strokeStyle = '#243C18';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.arc(-8, 2, 12, 0, Math.PI * 2);
              ctx.arc(8, 2, 12, 0, Math.PI * 2);
              ctx.arc(0, -5, 14, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = pal.canopyLight;
              ctx.beginPath();
              ctx.arc(-3, -6, 7, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else if (prop.kind === 'mushroom') {
              ctx.save();
              ctx.translate(prop.x, prop.y);
              ctx.scale(prop.scale, prop.scale);
              ctx.fillStyle = '#FFF9E8';
              ctx.strokeStyle = '#3B2313';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.roundRect(-3.5, 0, 7, 8, 3);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#E82E26';
              ctx.beginPath();
              ctx.ellipse(0, -2, 11, 7.5, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath();
              ctx.arc(-4, -3, 2, 0, Math.PI * 2);
              ctx.arc(3.5, -4, 1.7, 0, Math.PI * 2);
              ctx.arc(1, 0, 1.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else if (prop.kind === 'flower') {
              const petalColors = ['#FFE033', '#FF5EA8', '#FFFFFF'];
              const pCol = petalColors[prop.variant % petalColors.length];
              ctx.save();
              ctx.translate(prop.x, prop.y);
              ctx.scale(prop.scale, prop.scale);
              ctx.fillStyle = pCol;
              ctx.strokeStyle = '#2B4E14';
              ctx.lineWidth = 1;
              for (let a = 0; a < 5; a++) {
                const ang = (a / 5) * Math.PI * 2;
                ctx.beginPath();
                ctx.arc(Math.cos(ang) * 3.8, Math.sin(ang) * 3.8, 2.7, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              }
              ctx.fillStyle = '#FF9F1C';
              ctx.beginPath();
              ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }

          // Interactive Trail Obstacles with Bonuses
          for (const obs of state.obstacles) {
            if (state.defeatedObstacleIds.includes(obs.id)) continue;
            if (obs.y < visTop - 80 || obs.y > visBot + 80) continue;
            const ox = getTrailCenterX(obs.y) + obs.laneOffset;
            const hp = state.obstacleHpMap[obs.id] ?? obs.maxHp;
            const near =
              Math.min(Math.hypot(p1.x - ox, p1.y - obs.y), Math.hypot(p2.x - ox, p2.y - obs.y)) < 96;
            drawTrailObstacle(ctx, obs, hp, ox, obs.y, timeS, pal.accent, near);
          }

          // Boss Entity
          if (visTop < 460 && !state.bossDefeated) {
            const bx = getTrailCenterX(BOSS_Y);
            drawTopDownBoss(
              ctx,
              bx,
              BOSS_Y,
              timeS,
              pal.hazardTag,
              pal.accent,
              state.bossHpRatio,
              bossHurtFlashRef.current
            );

            ctx.save();
            ctx.font = '800 13px "Fraunces", Georgia, serif';
            const bText = state.level.mainBossName;
            const bw = ctx.measureText(bText).width + 24;
            ctx.fillStyle = '#3B2313';
            ctx.strokeStyle = pal.accent;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(bx - bw / 2, BOSS_Y - 68, bw, 26, 13);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#F6F0D8';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(bText, bx, BOSS_Y - 54.5);
            ctx.restore();
          }

          const pairDist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
          if (pairDist < 260) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y + 4);
            ctx.lineTo(p2.x, p2.y + 4);
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.32)';
            ctx.lineWidth = 3;
            ctx.setLineDash([6, 6]);
            ctx.stroke();
            ctx.restore();
          }

          if (beamTimerRef.current > 0) {
            const bx = getTrailCenterX(BOSS_Y);
            ctx.save();
            ctx.globalAlpha = beamTimerRef.current / 0.45;
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y - 10);
            ctx.lineTo(bx, BOSS_Y);
            ctx.moveTo(p2.x, p2.y - 10);
            ctx.lineTo(bx, BOSS_Y);
            ctx.stroke();
            ctx.strokeStyle = '#FFFDF5';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.restore();
          }

          const p1Who = state.protagonistP1;
          const p2Who: ProtagonistId = p1Who === 'boy' ? 'girl' : 'boy';
          const p1Name = p1Who === 'boy' ? state.boyName : state.girlName;
          const p2Name = p2Who === 'boy' ? state.boyName : state.girlName;

          const getRoleBadge = (slot: 'p1' | 'p2') => {
            if (!state.encounterActive || !state.activeResponderSlot || !state.activePhase) return null;
            if (state.activePhase === 'choose') {
              return state.activeResponderSlot === slot ? 'ESCOLHE' : null;
            }
            return state.activeResponderSlot === slot ? null : 'ADIVINHA';
          };

          const drawOrder =
            p1.y <= p2.y
              ? [
                  { pos: p1, who: p1Who, label: p1Name, slot: 'p1' as const },
                  { pos: p2, who: p2Who, label: p2Name, slot: 'p2' as const },
                ]
              : [
                  { pos: p2, who: p2Who, label: p2Name, slot: 'p2' as const },
                  { pos: p1, who: p1Who, label: p1Name, slot: 'p1' as const },
                ];

          // Equipped Companion orbiting smoothly near the center between the duo
          const compX = (p1.x + p2.x) / 2 + Math.cos(timeS * 1.4) * 18;
          const compY = Math.max(p1.y, p2.y) + 28;
          drawTopDownCompanion(ctx, state.equippedCosmetics.companion, compX, compY, timeS);

          for (const item of drawOrder) {
            const badge = getRoleBadge(item.slot);
            drawTopDownProtagonist({
              ctx,
              who: item.who,
              x: item.pos.x,
              y: item.pos.y,
              walkPhase: item.pos.walkPhase,
              isMoving: item.pos.isMoving,
              facingAngle: item.pos.facingAngle,
              label: item.label,
              hatId:
                item.who === 'boy'
                  ? state.equippedCosmetics.boyHat
                  : state.equippedCosmetics.girlHat,
              outfitId:
                item.who === 'boy'
                  ? state.equippedCosmetics.boyOutfit
                  : state.equippedCosmetics.girlOutfit,
              isActiveTurn: Boolean(badge),
              roleBadge: badge,
            });
          }

          for (const prop of propsRef.current) {
            if (prop.y < visTop - 120 || prop.y > visBot + 120) continue;
            if (prop.kind === 'tree') {
              ctx.save();
              ctx.translate(prop.x, prop.y);
              ctx.scale(prop.scale, prop.scale);

              ctx.beginPath();
              ctx.arc(8, 12, 34, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(15, 28, 12, 0.32)';
              ctx.fill();

              ctx.fillStyle = pal.trunkColor;
              ctx.strokeStyle = '#3B2313';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.arc(0, 6, 12, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = pal.canopyDark;
              ctx.beginPath();
              ctx.arc(-14, -4, 24, 0, Math.PI * 2);
              ctx.arc(14, -2, 23, 0, Math.PI * 2);
              ctx.arc(0, -16, 25, 0, Math.PI * 2);
              ctx.arc(0, 8, 22, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = pal.canopyMid;
              ctx.beginPath();
              ctx.arc(-8, -8, 18, 0, Math.PI * 2);
              ctx.arc(10, -6, 17, 0, Math.PI * 2);
              ctx.arc(0, 2, 16, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = pal.canopyLight;
              ctx.beginPath();
              ctx.arc(-4, -12, 11, 0, Math.PI * 2);
              ctx.arc(7, -9, 9, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = pal.canopyDark;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(-3, -12, 5, 0.3, Math.PI * 1.45);
              ctx.stroke();

              ctx.restore();
            } else if (prop.kind === 'vine') {
              const side = prop.scale;
              const sway = Math.sin(timeS * 1.8 + prop.y * 0.01) * 5;
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(prop.x + side * 30, prop.y - 25);
              ctx.quadraticCurveTo(prop.x - side * 22 + sway, prop.y, prop.x + side * 26, prop.y + 28);
              ctx.strokeStyle = pal.canopyMid;
              ctx.lineWidth = 4;
              ctx.lineCap = 'round';
              ctx.stroke();
              ctx.restore();
            }
          }

          for (const b of butterfliesRef.current) {
            if (b.y < visTop - 40 || b.y > visBot + 40) continue;
            const wing = 3 + Math.abs(Math.sin(b.phase)) * 5.5;
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.fillStyle = b.color;
            ctx.strokeStyle = '#3B2313';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(-wing * 0.6, 0, wing, 4.5, -0.35, 0, Math.PI * 2);
            ctx.ellipse(wing * 0.6, 0, wing, 4.5, 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          for (const pt of particlesRef.current) {
            const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          for (let sy = Math.floor(visTop / 240) * 240; sy < visBot; sy += 240) {
            const sx = getTrailCenterX(sy);
            const sunGrad = ctx.createRadialGradient(sx, sy, 10, sx, sy, 180);
            sunGrad.addColorStop(0, 'rgba(255, 248, 180, 0.14)');
            sunGrad.addColorStop(1, 'rgba(255, 248, 180, 0)');
            ctx.fillStyle = sunGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, 180, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const toWorldPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const { scale, offsetX } = getCanvasViewport(
      rect.width,
      rect.height,
      latestRef.current.inBossFight
    );
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top) / scale + camYRef.current,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = latestRef.current;
    if (state.encounterActive || state.inBossFight) return;
    const pt = toWorldPoint(e.clientX, e.clientY);
    if (!pt) return;

    // Check if player tapped directly on a nearby obstacle to attack it!
    for (const obs of state.obstacles) {
      if (state.defeatedObstacleIds.includes(obs.id)) continue;
      const ox = getTrailCenterX(obs.y) + obs.laneOffset;
      if (Math.hypot(pt.x - ox, pt.y - obs.y) < 46) {
        const d1 = Math.hypot(p1Ref.current.x - ox, p1Ref.current.y - obs.y);
        const d2 = Math.hypot(p2Ref.current.x - ox, p2Ref.current.y - obs.y);
        if (Math.min(d1, d2) < 120) {
          state.onAttackObstacle(obs.id);
          return;
        }
      }
    }

    pointerDraggingRef.current = true;
    pointerTargetRef.current = pt;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={(e) => {
        if (!pointerDraggingRef.current) return;
        const pt = toWorldPoint(e.clientX, e.clientY);
        if (pt) pointerTargetRef.current = pt;
      }}
      onPointerUp={() => {
        pointerDraggingRef.current = false;
      }}
      onPointerCancel={() => {
        pointerDraggingRef.current = false;
      }}
      className="w-full h-full block cursor-pointer select-none touch-none"
      aria-label="Mapa 2D da floresta visto de cima"
    />
  );
};
