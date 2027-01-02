// Game balance, species, upgrades, stages, keybinds, and hilarious endings

export const DEFAULT_KEYBINDS = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  skill: 'Space',
  ally: 'KeyE',
  pause: 'Escape',
};

export const WASD_PRESET = {
  up: 'KeyW',
  down: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  skill: 'Space',
  ally: 'KeyE',
  pause: 'Escape',
};

export const KEYBIND_LABELS = [
  { id: 'up', label: '向上游' },
  { id: 'down', label: '向下游' },
  { id: 'left', label: '向左游 / 左搖掙脫' },
  { id: 'right', label: '向右游 / 右搖掙脫' },
  { id: 'skill', label: '特殊技能（右下按鈕）' },
  { id: 'ally', label: '呼叫同伴（右下按鈕）' },
  { id: 'pause', label: '暫停遊戲' },
];

export function formatKeyCode(code) {
  if (!code) return '?';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'Space') return 'Space';
  if (code === 'Escape') return 'Esc';
  if (code === 'Enter') return 'Enter';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

export const SHRIMPS = [
  {
    id: 'white',
    name: '白蝦阿明',
    title: '夜市靈活逃亡王',
    icon: '🦐',
    cost: 0,
    colorHex: '#f7d6c4',
    accentHex: '#ff8f73',
    stats: {
      hp: 100,
      def: 10,     // % damage reduction
      escape: 12,  // base escape per wiggle
      speed: 8.2,  // units/sec
    },
    hitboxScale: 0.88,
    hoistResist: 1.0,
    nearMissBonus: 1.0,
    rewardMult: 1.0,
    allyCdMult: 1.0,
    escapeBurst: false,
    skill: {
      name: '尾扇噴射',
      icon: '💨',
      cooldown: 7.0,
      desc: '高速衝刺並無敵 1.2 秒；被抓時獲得 +38% 掙脫進度並暫緩拉升！',
    },
    passiveDesc: '體型小巧滑溜，受擊判定縮小 12%。',
  },
  {
    id: 'thai',
    name: '爆氣泰國蝦',
    title: '重裝雙螯硬漢',
    icon: '🦞',
    cost: 0,
    colorHex: '#4f7ea8',
    accentHex: '#2e9dff',
    stats: {
      hp: 145,
      def: 28,
      escape: 15,
      speed: 6.6,
    },
    hitboxScale: 1.05,
    hoistResist: 0.8,
    nearMissBonus: 1.0,
    rewardMult: 1.0,
    allyCdMult: 1.0,
    escapeBurst: false,
    skill: {
      name: '雙螯反夾',
      icon: '🦀',
      cooldown: 9.0,
      desc: '釋放藍螯震波震退障礙並重擊 Boss；被抓時直接剪斷掙脫並獲 2 秒護盾！',
    },
    passiveDesc: '身形厚實防禦高，被拉離水面速度減慢 20%。',
  },
  {
    id: 'tiger',
    name: '條紋草蝦王',
    title: '閃電極限走位師',
    icon: '⚡',
    cost: 150,
    colorHex: '#355c47',
    accentHex: '#9ae66e',
    stats: {
      hp: 95,
      def: 12,
      escape: 13,
      speed: 9.6,
    },
    hitboxScale: 0.94,
    hoistResist: 0.95,
    nearMissBonus: 2.0,
    rewardMult: 1.0,
    allyCdMult: 1.0,
    escapeBurst: false,
    skill: {
      name: '墨藻煙幕',
      icon: '🌫️',
      cooldown: 8.5,
      desc: '噴出 3 秒迷霧讓人類瞄準失準並隱身加速；被抓時獲 +42% 掙脫並大幅減緩拉升！',
    },
    passiveDesc: '極限閃避（擦邊躲過）獲得雙倍經驗值與金幣！',
  },
  {
    id: 'mantis',
    name: '拳皇螳螂蝦',
    title: '音爆空蝕破壞神',
    icon: '🥊',
    cost: 350,
    colorHex: '#ff4f79',
    accentHex: '#36f5c9',
    stats: {
      hp: 125,
      def: 20,
      escape: 19,
      speed: 7.8,
    },
    hitboxScale: 1.0,
    hoistResist: 0.9,
    nearMissBonus: 1.2,
    rewardMult: 1.0,
    allyCdMult: 1.0,
    escapeBurst: true,
    skill: {
      name: '空蝕音爆拳',
      icon: '💥',
      cooldown: 8.5,
      desc: '打出水下超音速衝擊波震飛威脅並重創 Boss；被抓時一拳轟開秒掙脫！',
    },
    passiveDesc: '每次成功掙脫後，獲得 3 秒速度 +40% 與無敵爆發！',
  },
  {
    id: 'crystal',
    name: '幻彩水晶蝦',
    title: '水族箱蝦幫教父',
    icon: '👑',
    cost: 500,
    colorHex: '#ff4d4d',
    accentHex: '#ffffff',
    stats: {
      hp: 88,
      def: 8,
      escape: 15,
      speed: 8.5,
    },
    hitboxScale: 0.9,
    hoistResist: 0.95,
    nearMissBonus: 1.15,
    rewardMult: 1.3,
    allyCdMult: 0.7,
    escapeBurst: false,
    skill: {
      name: '百蝦大暴走',
      icon: '🌊',
      cooldown: 10.0,
      desc: '召喚 8 隻狂暴蝦友撞飛威脅、狂啃 Boss 並磁吸全場道具；被抓時獲 +72% 強力救援！',
    },
    passiveDesc: '經驗與金幣獲取 +30%，呼叫同伴冷卻時間 -30%。',
  },
];

export const META_UPGRADES = [
  {
    id: 'shell',
    name: '甲殼硬化',
    icon: '🛡️',
    maxLv: 10,
    baseCost: 35,
    costStep: 40,
    descPerLv: '最大生命 +14、防禦力 +3%',
  },
  {
    id: 'struggle',
    name: '肌力特訓',
    icon: '💪',
    maxLv: 10,
    baseCost: 35,
    costStep: 40,
    descPerLv: '掙脫力 +12%（左右搖更快）',
  },
  {
    id: 'speed',
    name: '流線泳姿',
    icon: '🏊',
    maxLv: 10,
    baseCost: 40,
    costStep: 45,
    descPerLv: '游泳速度 +6%',
  },
  {
    id: 'cooldown',
    name: '急速冷卻',
    icon: '⏱️',
    maxLv: 10,
    baseCost: 45,
    costStep: 50,
    descPerLv: '特殊技能與呼叫同伴冷卻 -6%',
  },
  {
    id: 'greed',
    name: '幸運觸鬚',
    icon: '🪙',
    maxLv: 10,
    baseCost: 30,
    costStep: 40,
    descPerLv: '金幣獲取量 +18%',
  },
  {
    id: 'allies',
    name: '蝦幫人脈',
    icon: '🤝',
    maxLv: 10,
    baseCost: 45,
    costStep: 50,
    descPerLv: '召喚同伴 +1 隻、救援與攻擊力 +18%',
  },
  {
    id: 'headstart',
    name: '起跑優勢',
    icon: '⚡',
    maxLv: 10,
    baseCost: 50,
    costStep: 55,
    descPerLv: '經驗值獲取 +12%（Lv.3 以上開局直接 Lv.2！）',
  },
];

export const ROGUELIKE_UPGRADES = [
  {
    id: 'slippery',
    name: '滑溜黏液',
    icon: '🧴',
    rarity: 'common',
    maxLv: 5,
    desc: '游泳速度 +15%，身體更滑不易被撈中（判定縮小）。',
  },
  {
    id: 'carapace',
    name: '鐵甲蝦殼',
    icon: '🛡️',
    rarity: 'common',
    maxLv: 5,
    desc: '最大生命 +25（並回復 25 HP）、防禦力 +12%。',
  },
  {
    id: 'frenzy_tail',
    name: '暴走尾拍',
    icon: '💢',
    rarity: 'common',
    maxLv: 5,
    desc: '掙脫力 +25%，且被抓時掙脫條衰減更慢。',
  },
  {
    id: 'bubble_shield',
    name: '泡泡護衛',
    icon: '🫧',
    rarity: 'rare',
    maxLv: 4,
    desc: '環繞身體的護盾泡泡可完全抵擋 1 次捕撈，每 12 秒自動重生。',
  },
  {
    id: 'chili_spray',
    name: '熱炒辣椒粉',
    icon: '🌶️',
    rarity: 'rare',
    maxLv: 5,
    desc: '定期釋放紅色嗆辣環，彈開附近障礙並持續灼傷 Boss！',
  },
  {
    id: 'ally_boost',
    name: '蝦群呼喚',
    icon: '📣',
    rarity: 'common',
    maxLv: 5,
    desc: '呼叫同伴冷卻 -20%，並額外多召喚 2 隻蝦友。',
  },
  {
    id: 'skill_haste',
    name: '急凍閃現',
    icon: '❄️',
    rarity: 'rare',
    maxLv: 4,
    desc: '特殊技能冷卻 -18%，技能威力與掙脫加成 +25%。',
  },
  {
    id: 'magnet',
    name: '磁吸觸鬚',
    icon: '🧲',
    rarity: 'common',
    maxLv: 4,
    desc: '經驗珠與金幣的自動吸引範圍 +45%。',
  },
  {
    id: 'danger_sense',
    name: '微距神走位',
    icon: '👁️',
    rarity: 'rare',
    maxLv: 3,
    desc: '捕撈預警紅圈提早 0.35 秒出現，極限閃避獎勵 +60%！',
  },
  {
    id: 'decoy_shed',
    name: '斷鬚求生',
    icon: '✨',
    rarity: 'legend',
    maxLv: 3,
    desc: '被捕捉時自動蛻殼留下假殼秒逃！冷卻隨等級大幅縮短。',
  },
  {
    id: 'static_shock',
    name: '海鮮電擊',
    icon: '⚡',
    rarity: 'legend',
    maxLv: 4,
    desc: '使用技能或成功掙脫時釋放高壓電擊，清除近距威脅並重創 Boss！',
  },
  {
    id: 'feast',
    name: '大胃王飼料',
    icon: '🍚',
    rarity: 'common',
    maxLv: 4,
    desc: '立即回復 35% 生命，本局經驗與金幣獲取 +25%。',
  },
];

export const STAGES = [
  {
    id: 'night_market',
    name: '夜市活蝦水族箱',
    shortName: '第 1 關：夜市魚缸',
    difficulty: '★☆☆☆☆',
    duration: 120,
    forwardSpeed: 10.0,
    rewardCoins: 100,
    hazards: ['scoop_net', 'hand', 'hook', 'salt_bomb'],
    spawnInterval: [1.75, 1.18],
    multiSpawnChance: 0.18,
    boss: {
      name: '阿豪師傅的黃金大抄網',
      maxHp: 850,
      reward: 100,
      attackInterval: 2.1,
      style: 'net',
      color: 0xffd447,
      emissive: 0x553000,
    },
    palette: {
      bg: 0x053447,
      fog: 0x053447,
      waterTop: 0x16a8c4,
      ambient: 0x7fdcf0,
      accent: 0xffd166,
      floorTileA: '#13576b',
      floorTileB: '#0c3e4f',
      pillar: 0x1b6d85,
    },
    preferredEndings: ['grilled', 'salt_baked', 'beer_drunk'],
  },
  {
    id: 'stir_fry',
    name: '巷口百元熱炒缸',
    shortName: '第 2 關：百元熱炒',
    difficulty: '★★☆☆☆',
    duration: 120,
    forwardSpeed: 10.8,
    rewardCoins: 150,
    hazards: ['scoop_net', 'hand', 'tongs', 'chili_oil', 'crab_ambush'],
    spawnInterval: [1.62, 1.06],
    multiSpawnChance: 0.24,
    boss: {
      name: '熱炒阿嬤的無情大鐵夾',
      maxHp: 1100,
      reward: 150,
      attackInterval: 1.95,
      style: 'tongs',
      color: 0xff9f43,
      emissive: 0x5e2800,
    },
    palette: {
      bg: 0x12363c,
      fog: 0x12363c,
      waterTop: 0x1d9ba8,
      ambient: 0x8de9d8,
      accent: 0xffa852,
      floorTileA: '#19545c',
      floorTileB: '#103b40',
      pillar: 0x26717a,
    },
    preferredEndings: ['three_cup', 'garlic_steam', 'beer_drunk'],
  },
  {
    id: 'fishing_pond',
    name: '深夜釣蝦場激戰池',
    shortName: '第 3 關：釣蝦場',
    difficulty: '★★☆☆☆',
    duration: 120,
    forwardSpeed: 11.6,
    rewardCoins: 210,
    hazards: ['scoop_net', 'hand', 'hook', 'tongs', 'twin_hooks', 'heater_rod', 'salt_bomb'],
    spawnInterval: [1.5, 0.96],
    multiSpawnChance: 0.3,
    boss: {
      name: '釣蝦王霸天・六竿全開阿伯',
      maxHp: 1400,
      reward: 210,
      attackInterval: 1.8,
      style: 'rods',
      color: 0xffa502,
      emissive: 0x552a00,
    },
    palette: {
      bg: 0x072f29,
      fog: 0x072f29,
      waterTop: 0x1b9e82,
      ambient: 0x8ef2cc,
      accent: 0xff9f43,
      floorTileA: '#174f43',
      floorTileB: '#0f362e',
      pillar: 0x206154,
    },
    preferredEndings: ['salt_baked', 'beer_drunk', 'thai_sauce'],
  },
  {
    id: 'harbor_auction',
    name: '漁港活海鮮拍賣池',
    shortName: '第 4 關：漁港拍賣',
    difficulty: '★★★☆☆',
    duration: 120,
    forwardSpeed: 12.4,
    rewardCoins: 280,
    hazards: ['scoop_net', 'hand', 'hook', 'twin_hooks', 'ice_cube', 'crab_ambush', 'soy_cloud'],
    spawnInterval: [1.38, 0.88],
    multiSpawnChance: 0.36,
    boss: {
      name: '港口叫賣王・極速雙抄網',
      maxHp: 1750,
      reward: 280,
      attackInterval: 1.66,
      style: 'net',
      color: 0x4ecdc4,
      emissive: 0x084a45,
    },
    palette: {
      bg: 0x0a2540,
      fog: 0x0a2540,
      waterTop: 0x2e86de,
      ambient: 0xa2d2ff,
      accent: 0x54a0ff,
      floorTileA: '#143f69',
      floorTileB: '#0d2b4a',
      pillar: 0x1f568a,
    },
    preferredEndings: ['salt_baked', 'garlic_steam', 'grilled'],
  },
  {
    id: 'hotpot_buffet',
    name: '吃到飽火鍋冰鎮槽',
    shortName: '第 5 關：火鍋冰槽',
    difficulty: '★★★☆☆',
    duration: 120,
    forwardSpeed: 13.2,
    rewardCoins: 360,
    hazards: ['scoop_net', 'tongs', 'chopsticks', 'ice_cube', 'vortex', 'salt_bomb', 'heater_rod'],
    spawnInterval: [1.28, 0.8],
    multiSpawnChance: 0.42,
    boss: {
      name: '吃到飽戰神・急凍暴食鐵夾',
      maxHp: 2150,
      reward: 360,
      attackInterval: 1.54,
      style: 'tongs',
      color: 0x70e5ff,
      emissive: 0x0c4966,
    },
    palette: {
      bg: 0x0c2c42,
      fog: 0x0c2c42,
      waterTop: 0x48dbfb,
      ambient: 0xc8f6ff,
      accent: 0x00d2d3,
      floorTileA: '#194969',
      floorTileB: '#11334a',
      pillar: 0x286790,
    },
    preferredEndings: ['thai_sauce', 'beer_drunk', 'tempura'],
  },
  {
    id: 'bbq_bar',
    name: '炭火燒烤活蝦吧',
    shortName: '第 6 關：炭火燒烤',
    difficulty: '★★★★☆',
    duration: 120,
    forwardSpeed: 14.0,
    rewardCoins: 460,
    hazards: ['hand', 'tongs', 'twin_hooks', 'chopsticks', 'vortex', 'chili_oil', 'salt_bomb', 'crab_ambush'],
    spawnInterval: [1.18, 0.72],
    multiSpawnChance: 0.48,
    boss: {
      name: '串燒魔人・烈焰雙夾修羅',
      maxHp: 2600,
      reward: 460,
      attackInterval: 1.42,
      style: 'tongs',
      color: 0xff6b35,
      emissive: 0x6e1900,
    },
    palette: {
      bg: 0x2b1616,
      fog: 0x2b1616,
      waterTop: 0xc44d2a,
      ambient: 0xffcbb3,
      accent: 0xff7f50,
      floorTileA: '#4a2520',
      floorTileB: '#331916',
      pillar: 0x69342c,
    },
    preferredEndings: ['grilled', 'salt_baked', 'three_cup'],
  },
  {
    id: 'sushi_bar',
    name: '高級日料板前水槽',
    shortName: '第 7 關：高級日料',
    difficulty: '★★★★☆',
    duration: 120,
    forwardSpeed: 14.8,
    rewardCoins: 580,
    hazards: ['hand', 'tongs', 'chopsticks', 'ice_cube', 'vortex', 'soy_cloud', 'heater_rod', 'crab_ambush'],
    spawnInterval: [1.08, 0.65],
    multiSpawnChance: 0.54,
    boss: {
      name: '壽司宗師・瞬殺黃金長筷',
      maxHp: 3100,
      reward: 580,
      attackInterval: 1.3,
      style: 'chopsticks',
      color: 0xffd447,
      emissive: 0x5c3e00,
    },
    palette: {
      bg: 0x162426,
      fog: 0x162426,
      waterTop: 0x3b7a75,
      ambient: 0xd0ebe8,
      accent: 0xffbe76,
      floorTileA: '#243a3d',
      floorTileB: '#18282b',
      pillar: 0x35575c,
    },
    preferredEndings: ['sushi', 'tempura', 'thai_sauce'],
  },
  {
    id: 'teppanyaki',
    name: '五星現撈鐵板燒浴缸',
    shortName: '第 8 關：鐵板燒',
    difficulty: '★★★★★',
    duration: 120,
    forwardSpeed: 15.6,
    rewardCoins: 740,
    hazards: ['scoop_net', 'hand', 'tongs', 'chopsticks', 'ice_cube', 'vortex', 'chili_oil', 'soy_cloud', 'heater_rod'],
    spawnInterval: [0.98, 0.58],
    multiSpawnChance: 0.6,
    boss: {
      name: '米其林地獄主廚・鐵板究極雙夾',
      maxHp: 3700,
      reward: 740,
      attackInterval: 1.18,
      style: 'tongs',
      color: 0xff4757,
      emissive: 0x660b16,
    },
    palette: {
      bg: 0x1e2038,
      fog: 0x1e2038,
      waterTop: 0x5c68b8,
      ambient: 0xd0d8ff,
      accent: 0xff6b4a,
      floorTileA: '#2d3154',
      floorTileB: '#1f2340',
      pillar: 0x454a78,
    },
    preferredEndings: ['tempura', 'thai_sauce', 'sushi', 'garlic_steam'],
  },
  {
    id: 'banquet_bucket',
    name: '總鋪師辦桌巨型活水桶',
    shortName: '第 9 關：辦桌巨桶',
    difficulty: '🔥 煉獄',
    duration: 120,
    forwardSpeed: 16.4,
    rewardCoins: 960,
    hazards: ['scoop_net', 'hand', 'twin_hooks', 'tongs', 'chopsticks', 'vortex', 'salt_bomb', 'chili_oil', 'crab_ambush', 'soy_cloud'],
    spawnInterval: [0.88, 0.52],
    multiSpawnChance: 0.66,
    boss: {
      name: '國宴總鋪師・霸王龍門巨網',
      maxHp: 4400,
      reward: 960,
      attackInterval: 1.06,
      style: 'net',
      color: 0xff3b7d,
      emissive: 0x66002b,
    },
    palette: {
      bg: 0x26122c,
      fog: 0x26122c,
      waterTop: 0x9b3fa8,
      ambient: 0xf2c6ff,
      accent: 0xff5fa2,
      floorTileA: '#401d4a',
      floorTileB: '#2d1336',
      pillar: 0x5d2d6b,
    },
    preferredEndings: ['garlic_steam', 'three_cup', 'grilled', 'tempura'],
  },
  {
    id: 'hell_kitchen',
    name: '地獄廚房・終極蝦神試煉',
    shortName: '第 10 關：地獄廚房',
    difficulty: '💀 傳說',
    duration: 120,
    forwardSpeed: 17.2,
    rewardCoins: 1300,
    hazards: ['scoop_net', 'hand', 'twin_hooks', 'tongs', 'chopsticks', 'ice_cube', 'vortex', 'salt_bomb', 'chili_oil', 'heater_rod', 'soy_cloud', 'crab_ambush'],
    spawnInterval: [0.78, 0.45],
    multiSpawnChance: 0.72,
    boss: {
      name: '黑暗料理界帝王・神之全餐捕具',
      maxHp: 5400,
      reward: 1300,
      attackInterval: 0.95,
      style: 'chopsticks',
      color: 0xff1e42,
      emissive: 0x7a0014,
    },
    palette: {
      bg: 0x24090d,
      fog: 0x24090d,
      waterTop: 0xb81d2c,
      ambient: 0xffb8bf,
      accent: 0xffd447,
      floorTileA: '#3d1016',
      floorTileB: '#290a0e',
      pillar: 0x661a23,
    },
    preferredEndings: ['grilled', 'salt_baked', 'thai_sauce', 'garlic_steam', 'beer_drunk', 'tempura', 'three_cup', 'sushi'],
  },
];

export const ENDINGS = [
  {
    id: 'grilled',
    title: '🔥 炭火胡椒烤蝦',
    subtitle: '夜市燒烤攤今日限量招牌',
    icon: '🔥',
    hint: '在夜市魚缸被抓最容易變成烤蝦！',
    quote: '「老闆…麻煩翻個面行不行？這面已經快比我人生還焦了…」',
    review: '外殼微焦酥脆、粗鹽與黑胡椒噴香，配冰紅茶直接給滿分！ ★★★★★',
  },
  {
    id: 'salt_baked',
    title: '🧂 鹽焗活蝦桑拿',
    subtitle: '粗鹽山三溫暖終極體驗',
    icon: '🧂',
    hint: '熱呼呼的粗鹽山正在等你蒸桑拿！',
    quote: '「好燙好燙！這哪是SPA，根本是把整罐鹽倒在我身上啊！」',
    review: '鎖住原始海味鮮甜，蝦肉Q彈多汁，老闆還貼心附了毛巾（誤）。 ★★★★★',
  },
  {
    id: 'thai_sauce',
    title: '🍋 泰式酸辣淋醬蝦',
    subtitle: '酸辣蒜蓉檸檬瀑布重擊',
    icon: '🍋',
    hint: '被澆上滿滿泰式酸辣醬汁是什麼感覺？',
    quote: '「嗚嗚嗚我的眼睛！檸檬汁不要再擠了，辣到我觸鬚打結啦！」',
    review: '酸爽開胃、辣度直衝腦門，蝦仔的表情看起來特別入味！ ★★★★★',
  },
  {
    id: 'garlic_steam',
    title: '🧄 蒜蓉粉絲蒸蝦',
    subtitle: '冬粉棉被裡的香蒜噩夢',
    icon: '🧄',
    hint: '蒸籠裡面蓋滿冬粉與金黃蒜蓉～',
    quote: '「晚安各位…我就蓋著這條吸滿湯汁的冬粉棉被安詳睡去…」',
    review: '金黃蒜蓉香氣四溢，底部冬粉才是整盤菜的本體靈魂！ ★★★★★',
  },
  {
    id: 'beer_drunk',
    title: '🍺 啤酒醉蝦微醺趴',
    subtitle: '生啤酒泡泡池宿醉現場',
    icon: '🍺',
    hint: '泡進冒泡的啤酒鍋裡就游不直啦！',
    quote: '「嗝…我沒有醉！再放我出去…我還能再游五百米…嗝…」',
    review: '酒香濃郁、微醺上頭，建議滿 18 歲再來品嚐這隻快樂的蝦！ ★★★★★',
  },
  {
    id: 'tempura',
    title: '🍤 黃金天婦羅炸蝦',
    subtitle: '穿上酥脆黃金聖衣的男子漢',
    icon: '🍤',
    hint: '跳進滾燙油鍋就能覺醒黃金外衣！',
    quote: '「你看！我現在全身金光閃閃的…等等，你別咬我尾巴啊！」',
    review: '咔滋咔滋超酥脆！麵衣金黃蓬鬆，沾蘿蔔泥天婦羅醬絕配！ ★★★★★',
  },
  {
    id: 'three_cup',
    title: '🥘 熱炒三杯九層塔蝦',
    subtitle: '麻油米酒薑片爆炒現場',
    icon: '🥘',
    hint: '台式百元熱炒店的經典靈魂料理！',
    quote: '「靠…頭上這片九層塔也太香了，香到我都想咬自己一口…」',
    review: '鍋氣十足、麻油收汁完美，白飯殺手第一名！老闆再來兩碗！ ★★★★★',
  },
  {
    id: 'sushi',
    title: '🍣 頂級鮮甜握壽司',
    subtitle: '板前主廚 Omakase 壓軸登場',
    icon: '🍣',
    hint: '五星級鐵板與日本料理店的夢幻歸宿！',
    quote: '「師傅拜託一下…客人待會夾我的時候，叫他不要沾太多醬油…」',
    review: '鮮甜軟糯、醋飯比例剛剛好，連海苔腰帶都綁得超帥氣！ ★★★★★',
  },
];

export const HAZARD_NAMES = {
  scoop_net: '夜市撈網',
  sweeping_net: '橫掃大抄網',
  hand: '人類大魔手',
  hook: '陰險釣蝦鉤',
  twin_hooks: '雙連釣蝦鉤',
  tongs: '燒烤鐵夾',
  chopsticks: '主廚長竹筷',
  ice_cube: '急凍冰塊',
  vortex: '排水漩渦',
  salt_bomb: '粗鹽轟炸',
  chili_oil: '滾燙辣油',
  heater_rod: '漏電加溫棒',
  soy_cloud: '醬油醃漬霧',
  crab_ambush: '暴躁紅蟳',
  boss: 'Boss 終極捕具',
};

export const ACCESSORIES = [
  {
    id: 'none',
    name: '原味裸奔',
    icon: '🦐',
    cost: 0,
    desc: '保持最純粹的現撈活蝦風貌。',
  },
  {
    id: 'sunglasses',
    name: '夜市黑墨鏡',
    icon: '🕶️',
    cost: 0,
    desc: '就算快被烤熟也要保持帥氣！（免費贈送）',
  },
  {
    id: 'straw_hat',
    name: '航海草帽',
    icon: '👒',
    cost: 80,
    desc: '我是要成為蝦王的男人！',
  },
  {
    id: 'headband',
    name: '必勝熱血頭帶',
    icon: '🥋',
    cost: 120,
    desc: '綁上紅色頭帶，逃生氣勢 +999！',
  },
  {
    id: 'chef_hat',
    name: '臥底主廚帽',
    icon: '👨‍🍳',
    cost: 180,
    desc: '混進人類廚房當內應，別把我撈起來！',
  },
  {
    id: 'floatie',
    name: '鴨鴨游泳圈',
    icon: '🛟',
    cost: 220,
    desc: '雖然我是蝦子會游泳，但可愛就是無敵。',
  },
  {
    id: 'cape',
    name: '蝦俠紅披風',
    icon: '🦸',
    cost: 300,
    desc: '在水流中迎風飄揚的英雄紅披風！',
  },
];

export const TANK_EVENTS = [
  {
    id: 'tour_group',
    title: '🚌 團體客包場！',
    desc: '捕具變多，但金幣雙倍＋金幣雨！',
    duration: 14,
  },
  {
    id: 'blackout',
    title: '💡 夜市跳電啦！',
    desc: '魚缸變暗只剩探照燈，經驗與閃避獎勵 +50%！',
    duration: 13,
  },
  {
    id: 'water_change',
    title: '🌊 老闆換水大沖刷！',
    desc: '水流暴衝，大量經驗珠與金幣湧入！',
    duration: 13,
  },
  {
    id: 'aerator_surge',
    title: '🫧 打氧機暴走！',
    desc: '強勁氣泡把你往上頂！泳速 +15%！',
    duration: 13,
  },
  {
    id: 'beer_spill',
    title: '🍺 客人手滑倒啤酒！',
    desc: '醉蝦派對！左右方向反轉，但金幣雙倍！',
    duration: 9,
  },
  {
    id: 'kid_slap',
    title: '🖐️ 屁孩狂拍魚缸玻璃！',
    desc: '小心玻璃震波把全場蝦子震飛！',
    duration: 11,
  },
  {
    id: 'golden_prawn',
    title: '✨ 黃金巨無霸明蝦亂入！',
    desc: '快去撞牠狂噴金幣雨！',
    duration: 12,
  },
  {
    id: 'bubble_geyser',
    title: '💨 水底噴射氣流柱啟動！',
    desc: '游進水柱立刻噴射衝刺！',
    duration: 13,
  },
];

export const POWERUPS = [
  { id: 'power_star', name: '狂暴能量飼料', icon: '⚡', duration: 4.5 },
  { id: 'power_freeze', name: '時間凍結冰晶', icon: '❄️', duration: 3.8 },
  { id: 'power_magnet', name: '超級磁鐵蝦膏', icon: '🧲', duration: 6.0 },
  { id: 'power_garlic', name: '爆香蒜泥護身符', icon: '🧄', duration: 6.0 },
];

export const AI_RIVAL_PROFILES = [
  { name: '夜市阿強', speciesId: 'white', accessoryId: 'sunglasses', personality: 'dodger' },
  { name: '爆氣龍蝦哥', speciesId: 'thai', accessoryId: 'headband', personality: 'bully' },
  { name: '草蝦小美', speciesId: 'tiger', accessoryId: 'straw_hat', personality: 'greedy' },
  { name: '拳皇大雄', speciesId: 'mantis', accessoryId: 'cape', personality: 'bully' },
  { name: '水晶網紅蝦', speciesId: 'crystal', accessoryId: 'floatie', personality: 'greedy' },
  { name: '滑溜阿伯', speciesId: 'white', accessoryId: 'chef_hat', personality: 'dodger' },
  { name: '熱炒逃犯', speciesId: 'thai', accessoryId: 'sunglasses', personality: 'bully' },
  { name: '鐵板阿財', speciesId: 'tiger', accessoryId: 'headband', personality: 'dodger' },
  { name: '醉蝦老王', speciesId: 'crystal', accessoryId: 'straw_hat', personality: 'greedy' },
  { name: '辣油俠', speciesId: 'mantis', accessoryId: 'chef_hat', personality: 'bully' },
];

export const CHEF_TAUNTS = {
  lead: [
    '👨‍🍳 嘿嘿，我看穿你要往那邊游啦！',
    '👨‍🍳 預判走位！這網你躲不掉！',
    '👨‍🍳 別跑～前面有網在等你呢！',
  ],
  pincer: [
    '👨‍🍳 左右包夾！左邊辣油、右邊大抄網！',
    '👨‍🍳 看你往哪逃，今晚加菜就靠你！',
    '👨‍🍳 夾心餅乾戰術啟動！',
  ],
  punish: [
    '👨‍🍳 哈！技能冷卻了吧？輪到我出手！',
    '👨‍🍳 沒技能了還敢這麼囂張！',
    '👨‍🍳 抓到空窗期！下網啦！',
  ],
  sweep: [
    '👨‍🍳 魚缸大掃除！整排蝦子打包帶走！',
    '👨‍🍳 紅蟳幫手出動，幫我夾一隻起來！',
  ],
  final: [
    '👨‍🍳 最後決賽圈！開大火全部撈光！',
    '👨‍🍳 剩下的通通變招牌菜啦！',
  ],
};

export const CHEF_TOOLS = [
  { id: 'scoop_net', kind: 'scoop_net', name: '大抄網', icon: '🕸️', key: '1', cost: 20, cd: 1.3, telegraph: 0.58, desc: '範圍大，可一次撈 2 隻' },
  { id: 'tongs', kind: 'tongs', name: '瞬殺鐵夾', icon: '🥢', key: '2', cost: 16, cd: 1.0, telegraph: 0.34, desc: '超快預警，專抓滑溜蝦' },
  { id: 'chili_oil', kind: 'chili_oil', name: '辣油炸彈', icon: '🌶️', key: '3', cost: 24, cd: 2.2, telegraph: 0.52, desc: '範圍爆傷＋減速' },
  { id: 'heater_rod', kind: 'heater_rod', name: '漏電加溫棒', icon: '⚡', key: '4', cost: 28, cd: 3.2, telegraph: 0.58, desc: '橫排電擊麻痺封位' },
  { id: 'crab_sweep', kind: 'sweeping_net', name: '紅蟳橫掃大招', icon: '🦀', key: '5', cost: 44, cd: 7.2, telegraph: 0.4, desc: '巨網＋雙紅蟳清場！' },
];

export const SHRIMP_TAUNTS = [
  '略略略～撈不到我！',
  '客人手速太慢啦！',
  '想烤我？再練十年！',
  '滑溜溜～拜拜囉！',
  '你夾子手滑啦客人！',
  '這隻蝦會走位，氣死你！',
];

export function getAccessoryById(id) {
  return ACCESSORIES.find((a) => a.id === id) || ACCESSORIES[0];
}

export function getShrimpById(id) {
  return SHRIMPS.find((s) => s.id === id) || SHRIMPS[0];
}

export function getStageByIndex(idx) {
  return STAGES[Math.max(0, Math.min(STAGES.length - 1, idx))];
}

export function getEndingById(id) {
  return ENDINGS.find((e) => e.id === id) || ENDINGS[0];
}

export function getMetaUpgradeCost(upgrade, currentLv) {
  return upgrade.baseCost + currentLv * upgrade.costStep;
}

export function computePlayerStats(shrimp, metaLevels = {}) {
  const lv = (id) => Number(metaLevels[id] || 0);
  const maxHp = Math.round(shrimp.stats.hp + lv('shell') * 14);
  const def = Math.min(68, shrimp.stats.def + lv('shell') * 3);
  const escape = shrimp.stats.escape * (1 + lv('struggle') * 0.12);
  const speed = shrimp.stats.speed * (1 + lv('speed') * 0.06);
  const cdMult = Math.max(0.45, 1 - lv('cooldown') * 0.06);
  const coinMult = shrimp.rewardMult * (1 + lv('greed') * 0.18);
  const xpMult = shrimp.rewardMult * (1 + lv('headstart') * 0.12);
  const allyCount = 3 + lv('allies');
  const allyPower = 1 + lv('allies') * 0.18;
  const startLevel = lv('headstart') >= 3 ? 2 : 1;

  return {
    maxHp,
    def,
    escape,
    speed,
    cdMult,
    coinMult,
    xpMult,
    allyCount,
    allyPower,
    startLevel,
    skillCooldown: +(shrimp.skill.cooldown * cdMult).toFixed(2),
    allyCooldown: +(11.0 * shrimp.allyCdMult * cdMult).toFixed(2),
  };
}
