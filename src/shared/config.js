// AntFarm 發光蟻巢 共用設定：生態箱尺寸、5 款餌料、3D 糖蜜罐物理參數

export const ANTFARM_CONFIG = {
  refWidth: 1280,
  refHeight: 760,
  roofY: 54,
  surfaceRatio: 0.24,
};

export const FOOD_TYPES = {
  honey_drop: {
    id: 'honey_drop',
    name: '琥珀花蜜',
    shortName: '花蜜',
    icon: '🍯',
    core: '#ffc94d',
    glow: '#d47a00',
    isLeaf: false,
    isCrystal: false,
    isProtein: false,
    isGlowDew: false,
    favorites: ['honeypot', 'weaver', 'ghost'],
  },
  sugar_crystal: {
    id: 'sugar_crystal',
    name: '星光方糖',
    shortName: '方糖',
    icon: '🍬',
    core: '#fff2b2',
    glow: '#e09f24',
    isLeaf: false,
    isCrystal: true,
    isProtein: false,
    isGlowDew: false,
    favorites: ['silver', 'fire', 'ghost'],
  },
  rose_leaf: {
    id: 'rose_leaf',
    name: '鮮嫩玫瑰葉',
    shortName: '玫瑰葉',
    icon: '🍃',
    core: '#7dff9e',
    glow: '#1ca84c',
    isLeaf: true,
    isCrystal: false,
    isProtein: false,
    isGlowDew: false,
    favorites: ['leafcutter', 'weaver'],
  },
  protein_seed: {
    id: 'protein_seed',
    name: '高蛋白果仁',
    shortName: '果仁',
    icon: '🌰',
    core: '#ffa06e',
    glow: '#c94e14',
    isLeaf: false,
    isCrystal: false,
    isProtein: true,
    isGlowDew: false,
    favorites: ['army', 'trapjaw', 'fire'],
  },
  glow_dew: {
    id: 'glow_dew',
    name: '螢光藍甘露',
    shortName: '藍甘露',
    icon: '🧪',
    core: '#7ef4ff',
    glow: '#1298d9',
    isLeaf: false,
    isCrystal: false,
    isProtein: false,
    isGlowDew: true,
    favorites: ['ghost', 'trapjaw', 'honeypot'],
  },
};

export const FOOD_TYPE_ORDER = [
  'honey_drop',
  'sugar_crystal',
  'rose_leaf',
  'protein_seed',
  'glow_dew',
];

export const JAR_CONFIG = {
  pourThresholdDeg: 38,
  maxAngleDeg: 105,
  maxTiltDeg: 105,
  capacity: 24,
  refillAngleDeg: 18,
  refillRate: 7,
  pourCooldownMs: 240,
};
