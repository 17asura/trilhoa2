export type ProtagonistId = 'boy' | 'girl';

export type CoOpMode = 'local' | 'online';

export type GameScreen =
  | 'login'
  | 'menu'
  | 'protagonist'
  | 'tour'
  | 'levels'
  | 'playing';

export interface UserProgress {
  protagonistP1: ProtagonistId;
  boyName: string;
  girlName: string;
  tourCompleted: boolean;
  unlockedLevel: number;
  completedLevels: number[];
  bestScores: Record<string, number>;
  totalSyncPoints: number;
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

export interface PathOption {
  id: 'a' | 'b' | 'c';
  label: string;
  stance: 'constructive' | 'balanced' | 'pitfall';
  insight: string;
}

export interface PathEncounter {
  id: number;
  problemText: string;
  bossName: string;
  environment: string;
  mechanicDesc: string;
  storyLine: string;
  question: string;
  options: [PathOption, PathOption, PathOption];
}

export interface FlashOption {
  id: 'a' | 'b' | 'c';
  label: string;
  isHealthy: boolean;
}

export interface BossFlashRound {
  id: number;
  problemText: string;
  bossForm: string;
  environment: string;
  mechanicDesc: string;
  flashPrompt: string;
  options: [FlashOption, FlashOption, FlashOption];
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
  pathEncounters: PathEncounter[];
  bossFlashRounds: BossFlashRound[];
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
  };
}
