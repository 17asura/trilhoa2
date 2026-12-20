import { CosmeticItem, EquippedCosmetics } from '../types/game';

export const DEFAULT_EQUIPPED: EquippedCosmetics = {
  boyHat: 'none',
  girlHat: 'none',
  boyOutfit: 'classic',
  girlOutfit: 'classic',
  companion: 'none',
  trail: 'classic',
};

export const DEFAULT_UNLOCKED_COSMETICS: string[] = [
  'none',
  'classic',
];

export const COSMETIC_CATALOG: CosmeticItem[] = [
  // Chapéus & Coroas
  {
    id: 'none',
    name: 'Visual Clássico',
    description: 'Cabelo natural de explorador da floresta.',
    category: 'hat',
    price: 0,
    previewColor: '#8B5A2B',
    accentColor: '#F6F0D8',
  },
  {
    id: 'mushroom_hat',
    name: 'Chapéu Cogumelo',
    description: 'Chapéu vermelho vibrante às pintas brancas como os cogumelos do trilho.',
    category: 'hat',
    price: 200,
    previewColor: '#E82E26',
    accentColor: '#FFFFFF',
  },
  {
    id: 'flower_crown',
    name: 'Coroa de Flores',
    description: 'Coroa florida de margaridas e rosas silvestres da clareira.',
    category: 'hat',
    price: 300,
    previewColor: '#FF5EA8',
    accentColor: '#FFE033',
  },
  {
    id: 'explorer_cap',
    name: 'Chapéu Explorador',
    description: 'Chapéu de aba larga com fita dourada para grandes jornadas.',
    category: 'hat',
    price: 350,
    previewColor: '#8B5125',
    accentColor: '#FACC15',
  },
  {
    id: 'golden_crown',
    name: 'Coroa Real da Sintonia',
    description: 'Coroa dourada reluzente reservada aos casais em sintonia máxima.',
    category: 'hat',
    price: 700,
    previewColor: '#FBBF24',
    accentColor: '#FEF08A',
  },

  // Trajes & Capas
  {
    id: 'classic',
    name: 'Traje da Floresta',
    description: 'Manto clássico verde-esmeralda e coral de aventureiro.',
    category: 'outfit',
    price: 0,
    previewColor: '#1E8242',
    accentColor: '#E44636',
  },
  {
    id: 'royal_blue',
    name: 'Manto Azul Estrelado',
    description: 'Capa azul-safira bordada com brilho noturno do firmamento.',
    category: 'outfit',
    price: 300,
    previewColor: '#2563EB',
    accentColor: '#93C5FD',
  },
  {
    id: 'sunset_amber',
    name: 'Traje Pôr-do-Sol',
    description: 'Túnica dourada e laranja vibrante iluminada pelo fim de tarde.',
    category: 'outfit',
    price: 400,
    previewColor: '#EA580C',
    accentColor: '#FDE047',
  },
  {
    id: 'emerald_knight',
    name: 'Armadura Esmeralda',
    description: 'Manto real esmeralda com ombreiras douradas de guardião.',
    category: 'outfit',
    price: 600,
    previewColor: '#059669',
    accentColor: '#FBBF24',
  },

  // Companheiros
  {
    id: 'butterfly_pet',
    name: 'Borboleta Guia',
    description: 'Uma borboleta luminosa cor-de-rosa que voa ao lado da dupla.',
    category: 'companion',
    price: 250,
    previewColor: '#FF4D9D',
    accentColor: '#FBCFE8',
  },
  {
    id: 'firefly_lantern',
    name: 'Pirilampo Dourado',
    description: 'Luz mágica da floresta que orbita os dois durante o caminho.',
    category: 'companion',
    price: 450,
    previewColor: '#FACC15',
    accentColor: '#FEF9C3',
  },
  {
    id: 'mini_fox',
    name: 'Raposinha da Floresta',
    description: 'Pequena raposa laranja saltitante que acompanha cada passo.',
    category: 'companion',
    price: 800,
    previewColor: '#F97316',
    accentColor: '#FFF7ED',
  },

  // Rastos de Caminho
  {
    id: 'petal_trail',
    name: 'Rasto de Pétalas',
    description: 'Deixa pétalas coloridas de flores a flutuar atrás das botas.',
    category: 'trail',
    price: 350,
    previewColor: '#FB7185',
    accentColor: '#FDE047',
  },
  {
    id: 'sparkle_trail',
    name: 'Rasto Estelar',
    description: 'Estrelas douradas cintilantes acompanham o vosso avanço.',
    category: 'trail',
    price: 550,
    previewColor: '#FBBF24',
    accentColor: '#FFFFFF',
  },
];

export function getCosmeticById(id: string): CosmeticItem | undefined {
  return COSMETIC_CATALOG.find((c) => c.id === id);
}
