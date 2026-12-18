export type ProtagonistId = 'boy' | 'girl';

export type CoOpMode = 'local' | 'online';

export type GameScreen =
  | 'login'
  | 'menu'
  | 'protagonist'
  | 'tour'
  | 'levels'
  | 'shop'
  | 'playing';

export type CosmeticCategory = 'hat' | 'outfit' | 'companion' | 'trail';

export type HatId = 'none' | 'mushroom_hat' | 'flower_crown' | 'explorer_cap' | 'golden_crown';
export type OutfitId = 'classic' | 'royal_blue' | 'sunset_amber' | 'emerald_knight';
export type CompanionId = 'none' | 'butterfly_pet' | 'firefly_lantern' | 'mini_fox';
export type TrailEffectId = 'classic' | 'petal_trail' | 'sparkle_trail';

export interface CosmeticItem {
  id: string;
  name: string;
  description: string;
  category: CosmeticCategory;
  price: number;
  previewColor: string;
  accentColor: string;
}

export interface EquippedCosmetics {
  boyHat: HatId;
  girlHat: HatId;
  boyOutfit: OutfitId;
  girlOutfit: OutfitId;
  companion: CompanionId;
  trail: TrailEffectId;
}

export interface UserProgress {
  protagonistP1: ProtagonistId;
  boyName: string;
  girlName: string;
  tourCompleted: boolean;
  unlockedLevel: number;
  completedLevels: number[];
  bestScores: Record<string, number>;
  totalSyncPoints: number;
  coins: number;
  unlockedCosmetics: string[];
  equippedCosmetics: EquippedCosmetics;
  recentQuestionIds: Record<string, number[]>;
  unlockAllMode: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  isGuest: boolean;
  progress: UserProgress;
  createdAt: string;
}

export type HazardTag =
  | 'mist'
  | 'coins'
  | 'vines'
  | 'gears'
  | 'papers'
  | 'waves'
  | 'neon'
  | 'frost'
  | 'cages'
  | 'stars'
  | 'hourglass'
  | 'bricks'
  | 'compass'
  | 'spotlights'
  | 'smoke'
  | 'storm'
  | 'chess'
  | 'chains'
  | 'blocks'
  | 'clouds';

export interface BiomePalette {
  outerBg: string;
  streamColor: string;
  trailBg: string;
  trailLaneTint: string;
  trailEdge: string;
  canopyDark: string;
  canopyMid: string;
  canopyLight: string;
  trunkColor: string;
  accent: string;
  mistColor: string;
  hazardTag: HazardTag;
}

/**
 * Coherent 4-option multiple choice question where Player A picks their genuine answer
 * and Player B tries to guess what Player A chose.
 */
export interface ThemeQuestion {
  id: number;
  topicRef: string;
  bossName: string;
  environment: string;
  storyLine: string;
  prompt: string;
  options: [string, string, string, string];
  discussionTip: string;
}

export type ObstacleBonusType = 'points' | 'heart' | 'shield' | 'power';

export interface TrailObstacle {
  id: string;
  y: number;
  laneOffset: number;
  name: string;
  bonusType: ObstacleBonusType;
  bonusLabel: string;
  maxHp: number;
}

export interface LevelDefinition {
  id: number;
  title: string;
  biomeName: string;
  biomeDescription: string;
  storyIntro: string;
  storyOutro: string;
  mainBossName: string;
  mainBossTitle: string;
  palette: BiomePalette;
  questionPool: ThemeQuestion[];
}

export interface RoomState {
  code: string;
  slot: 'p1' | 'p2';
  hostConnected: boolean;
  guestConnected: boolean;
  setup: {
    protagonistP1: ProtagonistId;
    boyName: string;
    girlName: string;
    levelId: number;
    equippedCosmetics?: EquippedCosmetics;
  };
}
