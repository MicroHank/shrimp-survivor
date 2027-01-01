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
      desc: '高速衝刺並無敵 1.2 秒；被抓時立即獲得 +55% 掙脫進度！',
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
      desc: '噴出 3 秒迷霧讓人類瞄準失準並隱身加速；被抓時獲 +60% 掙脫並大幅減緩拉升！',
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
      desc: '召喚 8 隻狂暴蝦友撞飛威脅、狂啃 Boss 並磁吸全場道具；被抓時立即集體救援！',
    },
    passiveDesc: '經驗與金幣獲取 +30%，呼叫同伴冷卻時間 -30%。',
  },
];

export const META_UPGRADES = [
  {
    id: 'shell',
    name: '甲殼硬化',
    icon: '🛡️',
    maxLv: 6,
    baseCost: 35,
    costStep: 40,
    descPerLv: '最大生命 +14、防禦力 +3%',
  },
  {
    id: 'struggle',
    name: '肌力特訓',
    icon: '💪',
    maxLv: 6,
    baseCost: 35,
    costStep: 40,
    descPerLv: '掙脫力 +12%（左右搖更快）',
  },
  {
    id: 'speed',
    name: '流線泳姿',
    icon: '🏊',
    maxLv: 6,
    baseCost: 40,
    costStep: 45,
    descPerLv: '游泳速度 +6%',
  },
  {
    id: 'cooldown',
    name: '急速冷卻',
    icon: '⏱️',
    maxLv: 6,
    baseCost: 45,
    costStep: 50,
    descPerLv: '特殊技能與呼叫同伴冷卻 -6%',
  },
  {
    id: 'greed',
    name: '幸運觸鬚',
    icon: '🪙',
    maxLv: 6,
    baseCost: 30,
    costStep: 40,
    descPerLv: '金幣獲取量 +18%',
  },
  {
    id: 'allies',
    name: '蝦幫人脈',
    icon: '🤝',
    maxLv: 6,
    baseCost: 45,
    costStep: 50,
    descPerLv: '召喚同伴 +1 隻、救援與攻擊力 +18%',
  },
  {
    id: 'headstart',
    name: '起跑優勢',
    icon: '⚡',
    maxLv: 6,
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
    duration: 150, // 2分30秒
    forwardSpeed: 10.5,
    rewardCoins: 120,
    hazards: ['scoop_net', 'hand', 'hook'],
    spawnInterval: [1.65, 1.05],
    boss: {
      name: '阿豪師傅的黃金大抄網',
      maxHp: 900,
      reward: 120,
      attackInterval: 2.1,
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
    preferredEndings: ['grilled', 'salt_baked', 'beer_drunk', 'three_cup'],
  },
  {
    id: 'fishing_pond',
    name: '深夜釣蝦場激戰池',
    shortName: '第 2 關：釣蝦場',
    duration: 180, // 3分鐘
    forwardSpeed: 12.2,
    rewardCoins: 220,
    hazards: ['scoop_net', 'hand', 'hook', 'tongs', 'twin_hooks', 'ice_cube'],
    spawnInterval: [1.4, 0.88],
    boss: {
      name: '釣蝦王霸天・六竿全開阿伯',
      maxHp: 1450,
      reward: 220,
      attackInterval: 1.75,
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
    preferredEndings: ['salt_baked', 'thai_sauce', 'beer_drunk', 'garlic_steam'],
  },
  {
    id: 'teppanyaki',
    name: '五星現撈鐵板燒浴缸',
    shortName: '第 3 關：鐵板燒',
    duration: 210, // 3分30秒
    forwardSpeed: 13.8,
    rewardCoins: 400,
    hazards: ['scoop_net', 'hand', 'tongs', 'chopsticks', 'ice_cube', 'vortex'],
    spawnInterval: [1.22, 0.72],
    boss: {
      name: '米其林地獄主廚・鐵板究極雙夾',
      maxHp: 2100,
      reward: 400,
      attackInterval: 1.48,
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
    preferredEndings: ['tempura', 'thai_sauce', 'sushi', 'garlic_steam', 'three_cup'],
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
  boss: 'Boss 終極捕具',
};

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
