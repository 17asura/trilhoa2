import { LevelDefinition, ObstacleBonusType, ThemeQuestion, TrailObstacle } from '../types/game';
import { LEVELS_01_05 } from './levels_01_05';
import { LEVELS_06_10 } from './levels_06_10';
import { LEVELS_11_15 } from './levels_11_15';
import { LEVELS_16_20 } from './levels_16_20';

export const LEVELS: LevelDefinition[] = [
  ...LEVELS_01_05,
  ...LEVELS_06_10,
  ...LEVELS_11_15,
  ...LEVELS_16_20,
];

export function getLevelById(id: number): LevelDefinition {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Draws a fresh set of questions for a level run, prioritizing unseen questions
 * from the level's 15-question themed pool so every start feels new.
 */
export function drawLevelQuestions(
  level: LevelDefinition,
  recentIdsForLevel: number[] = []
): {
  pathQuestions: ThemeQuestion[];
  bossQuestions: ThemeQuestion[];
  usedIds: number[];
} {
  const recentSet = new Set(recentIdsForLevel);
  const unseen = shuffleArray(level.questionPool.filter((q) => !recentSet.has(q.id)));
  const seen = shuffleArray(level.questionPool.filter((q) => recentSet.has(q.id)));
  const ordered = [...unseen, ...seen];

  // Shuffle the 4 options inside each question too so positions are unpredictable
  const randomized = ordered.map((q) => ({
    ...q,
    options: shuffleArray(q.options) as [string, string, string, string],
  }));

  const pathQuestions = randomized.slice(0, 5);
  const bossQuestions = randomized.slice(5, 13); // 8 questions available for 5-round Boss + tiebreakers
  const usedIds = [...pathQuestions, ...bossQuestions.slice(0, 5)].map((q) => q.id);

  return { pathQuestions, bossQuestions, usedIds };
}

const OBSTACLE_NAMES_BY_HAZARD: Record<string, [string, string, string]> = {
  mist: ['Cristal de Eco', 'Pilar de Névoa', 'Tronco Silencioso'],
  coins: ['Cofre Enferrujado', 'Pilha de Moedas', 'Engrenagem Presa'],
  vines: ['Raiz Entrelaçada', 'Arbusto Espinhoso', 'Tronco com Vinhas'],
  gears: ['Pilha de Caixas', 'Engrenagem Cinzenta', 'Relógio Caído'],
  papers: ['Pilha de Relatórios', 'Mala Pesada', 'Barreira Elétrica'],
  waves: ['Cristal Submerso', 'Pedra de Bruma', 'Concha de Espinhos'],
  neon: ['Monólito de Néon', 'Barreira Estática', 'Ecrã Bloqueador'],
  frost: ['Roseira Gelada', 'Cristal de Inverno', 'Cadeado de Ferro'],
  cages: ['Grade Dourada', 'Âncora Antiga', 'Portão de Hera'],
  stars: ['Rocha Estelar', 'Totem Partido', 'Prisma Antigo'],
  hourglass: ['Ampulheta Quebrada', 'Armadura Oxidada', 'Pedra de Chumbo'],
  bricks: ['Montanha de Caixas', 'Muro de Tijolos', 'Bala de Obra'],
  compass: ['Mala Perdida', 'Bússola Quebrada', 'Tronco Tropical'],
  spotlights: ['Holofote Cegante', 'Barril de Confetes', 'Espelho Teatral'],
  smoke: ['Nuvem de Fumo', 'Caixa Selada', 'Chave Presa'],
  storm: ['Mastro Caído', 'Onda Petrificada', 'Motor Quente'],
  chess: ['Peão de Mármore', 'Torre Branca', 'Escudo Real'],
  chains: ['Baú Acorrentado', 'Travão de Pedra', 'Relicário Antigo'],
  blocks: ['Torre de Blocos', 'Brinquedo Gigante', 'Murinho Colorido'],
  clouds: ['Cristal do Tempo', 'Degrau Partido', 'Sombra do Cume'],
};

const BONUS_POOL: Array<{ type: ObstacleBonusType; label: string }> = [
  { type: 'points', label: '+150 Pts Loja' },
  { type: 'heart', label: '+1 Coração' },
  { type: 'shield', label: 'Escudo Boss' },
  { type: 'power', label: '+15% Dano Boss' },
];

/**
 * Generates interactive trail obstacles placed between the 5 Story Marcos
 * that yield points or Boss/Health bonuses when defeated cooperatively.
 */
export function generateLevelObstacles(level: LevelDefinition): TrailObstacle[] {
  const names = OBSTACLE_NAMES_BY_HAZARD[level.palette.hazardTag] || [
    'Tronco Caído',
    'Cristal da Floresta',
    'Pedregulho Mágico',
  ];
  const ys = [2145, 1805, 1455, 1105, 760];
  const pickedIndices = shuffleArray([0, 1, 2, 3, 4]).slice(0, 3).sort((a, b) => a - b);
  const shuffledBonuses = shuffleArray(BONUS_POOL);

  return pickedIndices.map((slotIdx, i) => {
    const bonus = shuffledBonuses[i % shuffledBonuses.length];
    return {
      id: `obs_${level.id}_${slotIdx}_${Math.random().toString(36).slice(2, 6)}`,
      y: ys[slotIdx],
      laneOffset: i % 2 === 0 ? -44 : 44,
      name: names[i % names.length],
      bonusType: bonus.type,
      bonusLabel: bonus.label,
      maxHp: 3,
    };
  });
}
