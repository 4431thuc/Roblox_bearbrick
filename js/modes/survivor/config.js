'use strict';
// Sinh tồn — cấu hình: SURVIVOR_LEVELS (level map + theme), SURV_ENEMY_TYPES, SURV_WEAPONS, SURV_SKILLS, SURV_STATS và object trạng thái trận `surv`.

// ==========================================
// 5c. CHẾ ĐỘ SINH TỒN "HIỆP KHÁCH GIANG HỒ"
// Nhân vật đứng giữa map vô tận, quái kéo tới từ tứ phương. Tự động đánh thường + ra chiêu,
// người chơi chỉ di chuyển. Hạ quái nhặt EXP -> lên cấp -> chọn 1 trong 3 thẻ nâng cấp.
// Qua 15 ải liên tiếp là thắng map. Mỗi ải +1~3 gem tích lũy. Thắng Level 1 mở Level 2.
// ==========================================
const SURV_WAVES = 15;
const SURV_BOSS_WAVES = { 5: 'boss_tiger', 10: 'boss_dragon', 15: 'boss_demon' };
const SURV_CHUNK = 40;
const SURV_CHUNK_RADIUS = 2;
const SURV_MAX_ALIVE = 75;
const SURV_ROAD_SPACING = 150;
const SURV_ROAD_HALF = 2.8;
const SURV_RIVER_SPACING = 260;
const SURV_RIVER_HALF = 4.5;
const SURV_BANK_HALF = 6.3;
const SURV_PLAYER_SPEED = 9.2;
const SURV_MAX_SKILLS = 6;

// Mỗi level map: tăng máu/sát thương quái và thêm kiểu quái. Thêm level mới chỉ cần thêm phần tử.
const SURVIVOR_LEVELS = {
    map1: {
        level: 1, name: 'Thảo Nguyên Giang Hồ', hpMul: 1, dmgMul: 1, speedMul: 1, gemBonus: 0, winGems: 5,
        extraTypes: [],
        theme: {
            ground: ['#4d7c2f', '#558a33', '#46722a', '#5f9638'], road: 0xb08452, roadEdge: 0x7c5a36,
            sand: 0xdcc58e, water: 0x38bdf8, foliage: [0x15803d, 0x22c55e, 0x16a34a, 0x4d7c0f],
            blossom: [0xf9a8d4, 0xfbcfe8, 0xf472b6], pine: 0x166534, trunk: 0x78350f, rock: 0x94a3b8,
            flower: [0xfde047, 0xf472b6, 0xffffff, 0xa78bfa]
        }
    },
    map2: {
        level: 2, name: 'Rừng Phong Huyết Lang', hpMul: 1.8, dmgMul: 1.5, speedMul: 1.08, gemBonus: 1, winGems: 8,
        extraTypes: ['brute', 'exploder'],
        theme: {
            ground: ['#6b5a2b', '#76632f', '#625226', '#806b33'], road: 0xa1703f, roadEdge: 0x5c3d1f,
            sand: 0xc9a66b, water: 0x0891b2, foliage: [0xdc2626, 0xea580c, 0xf59e0b, 0xb91c1c],
            blossom: [0xfb923c, 0xfdba74, 0xf97316], pine: 0x14532d, trunk: 0x451a03, rock: 0x78716c,
            flower: [0xfef08a, 0xfca5a5, 0xfed7aa, 0xf87171]
        }
    }
};

const SURV_ENEMY_TYPES = {
    walker: { name: 'Thảo Khấu', hp: 22, speed: 3.4, dmg: 8, radius: 0.8, exp: 1 },
    runner: { name: 'Huyết Lang', hp: 14, speed: 6.4, dmg: 6, radius: 0.8, exp: 1 },
    archer: { name: 'Cung Thủ Tặc', hp: 18, speed: 3.1, dmg: 7, radius: 0.75, exp: 2, ranged: true, keepDist: 13, fireCd: 2.8, projSpeed: 10 },
    dragon: { name: 'Thanh Long', hp: 50, speed: 4.6, dmg: 10, radius: 1.2, exp: 4, flying: true, ranged: true, keepDist: 9, fireCd: 3.4, projSpeed: 11, hpBar: true },
    brute: { name: 'Man Tướng', hp: 95, speed: 2.5, dmg: 16, radius: 1.3, exp: 5, hpBar: true },
    exploder: { name: 'Hỏa Dược Quỷ', hp: 16, speed: 5.2, dmg: 22, radius: 0.8, exp: 2, explode: true },
    boss_tiger: { name: 'Hổ Vương', hp: 700, speed: 4.2, dmg: 18, radius: 2.6, exp: 30, boss: true, abilities: ['charge'] },
    boss_dragon: { name: 'Hỏa Long Vương', hp: 1300, speed: 4.4, dmg: 20, radius: 2.6, exp: 40, boss: true, flying: true, abilities: ['volley', 'spread'] },
    boss_demon: { name: 'Minh Hồn Ma Vương', hp: 2200, speed: 3.8, dmg: 24, radius: 2.8, exp: 60, boss: true, abilities: ['charge', 'volley', 'summon'] }
};

const SURV_WEAPONS = {
    spear: { name: 'Thương', icon: '🔱', dmg: 16, interval: 0.85, range: 7.2, desc: 'Đâm xuyên cả hàng quái theo đường thẳng, có tia sét băng.' },
    bow: { name: 'Cung', icon: '🏹', dmg: 12, interval: 0.72, range: 22, desc: 'Bắn tên tầm xa vào quái gần nhất.' },
    sword: { name: 'Kiếm & Khiên', icon: '🛡️', dmg: 18, interval: 0.8, range: 4.6, armor: 0.25, desc: 'Chém vòng cung trước mặt, khiên giảm 25% sát thương nhận vào.' }
};

const SURV_SKILLS = {
    fire: {
        name: 'Hỏa Cầu', icon: '🔥', color: '#fb923c',
        desc: lv => L(`Ném ${1 + Math.floor(lv / 2)} quả cầu lửa nổ lan ${16 + 8 * lv} ST, đốt cháy quái.`, `Throw ${1 + Math.floor(lv / 2)} exploding fireballs for ${16 + 8 * lv} DMG that set monsters ablaze.`)
    },
    ice: {
        name: 'Hàn Băng Trận', icon: '❄️', color: '#7dd3fc',
        desc: lv => L(`Vòng băng tỏa ra ${12 + 6 * lv} ST, làm chậm quái${lv >= 4 ? ' và đóng băng' : ''}.`, `An icy ring deals ${12 + 6 * lv} DMG and slows monsters${lv >= 4 ? ', then freezes them' : ''}.`)
    },
    wind: {
        name: 'Phong Quyển', icon: '🌪️', color: '#e2e8f0',
        desc: lv => L(`Thả ${1 + Math.floor((lv - 1) / 2)} lốc xoáy cuốn quái, ${6 + 3 * lv} ST mỗi nhịp.`, `Release ${1 + Math.floor((lv - 1) / 2)} tornadoes that pull monsters in, ${6 + 3 * lv} DMG per tick.`)
    },
    water: {
        name: 'Thủy Cầu Hộ Thân', icon: '💧', color: '#38bdf8',
        desc: lv => L(`${Math.min(8, 1 + lv)} cầu nước xoay quanh người, chạm gây ${9 + 5 * lv} ST và đẩy lùi.`, `${Math.min(8, 1 + lv)} water orbs circle you, dealing ${9 + 5 * lv} DMG on touch and knocking back.`)
    },
    thunder: {
        name: 'Thiên Lôi', icon: '⚡', color: '#fde047',
        desc: lv => L(`Gọi ${2 + Math.floor(lv / 2)} tia sét đánh ${20 + 9 * lv} ST${lv >= 3 ? ', sét lan sang quái bên cạnh' : ''}.`, `Call down ${2 + Math.floor(lv / 2)} lightning bolts for ${20 + 9 * lv} DMG${lv >= 3 ? ', chaining to nearby monsters' : ''}.`)
    },
    earth: {
        name: 'Địa Chấn Thạch Thương', icon: '🪨', color: '#d6a35c',
        desc: lv => L(`Gai đá trồi lên thành hàng ${5 + lv} cọc, ${18 + 8 * lv} ST và choáng quái.`, `A row of ${5 + lv} stone spikes bursts up for ${18 + 8 * lv} DMG and stuns monsters.`)
    }
};
const SURV_SKILL_MAX = 5;

const SURV_STATS = {
    atk_dmg: { name: 'Đánh thường mạnh', icon: '⚔️', max: 5, desc: () => L('+25% sát thương đánh thường', '+25% basic attack damage') },
    atk_extra: {
        name: 'Đa kích', icon: '✨', max: 3,
        desc: () => state.survivorWeapon === 'bow' ? L('+1 mũi tên mỗi lượt bắn', '+1 arrow per shot')
            : state.survivorWeapon === 'sword' ? L('+1 luồng kiếm khí bay xuyên quái', '+1 piercing sword wave')
                : L('+1 bóng thương đâm thêm 1 hướng', '+1 spear phantom striking another direction')
    },
    atk_range: { name: 'Tầm đánh thường', icon: '📏', max: 4, desc: () => L('+15% tầm đánh thường', '+15% basic attack range') },
    atkspd: { name: 'Tốc đánh', icon: '⚡', max: 5, desc: () => L('+12% tốc độ đánh thường', '+12% basic attack speed') },
    dmg: { name: 'Sát thương', icon: '💥', max: 5, desc: () => L('+12% sát thương mọi đòn và chiêu', '+12% damage on all attacks and skills') },
    area: { name: 'Phạm vi chiêu', icon: '🌀', max: 5, desc: () => L('+15% phạm vi chiêu thức', '+15% skill area') },
    proj: { name: 'Tia chiêu', icon: '🎇', max: 3, desc: () => L('+1 tia / quả / lốc cho mọi chiêu', '+1 bolt / orb / tornado for every skill') },
    cdr: { name: 'Hồi chiêu', icon: '⏳', max: 5, desc: () => L('−8% thời gian hồi chiêu', '−8% skill cooldown') },
    hp: { name: 'Máu tối đa', icon: '❤️', max: 5, desc: () => L('+20 máu tối đa và hồi 20 máu', '+20 max HP and heal 20 HP') },
    regen: { name: 'Hồi phục', icon: '💚', max: 5, desc: () => L('+0.6 máu mỗi giây', '+0.6 HP per second') },
    speed: { name: 'Khinh công', icon: '👟', max: 4, desc: () => L('+8% tốc độ chạy', '+8% move speed') },
    magnet: { name: 'Hút kinh nghiệm', icon: '🧲', max: 3, desc: () => L('+40% phạm vi hút EXP', '+40% EXP pickup range') },
    crit: { name: 'Chí mạng', icon: '🎯', max: 4, desc: () => L('+8% tỉ lệ chí mạng (x2 sát thương)', '+8% crit chance (x2 damage)') },
    lifesteal: { name: 'Hút máu', icon: '🩸', max: 4, color: '#f43f5e', desc: lv => L(`Hồi ${Math.round(SURV_LIFESTEAL_PCT[lv] * 100)}% sát thương đã gây ra`, `Heal ${Math.round(SURV_LIFESTEAL_PCT[lv] * 100)}% of damage dealt`) }
};

// Tên tiếng Anh: i18nData tráo khi đổi ngôn ngữ (js/core/i18n.js)
i18nData(SURVIVOR_LEVELS.map1, { name: 'Jianghu Grassland' });
i18nData(SURVIVOR_LEVELS.map2, { name: 'Blood Wolf Maple Forest' });
Object.entries({
    walker: 'Grass Bandit', runner: 'Blood Wolf', archer: 'Bandit Archer', dragon: 'Azure Dragon', brute: 'Barbarian General',
    exploder: 'Powder Demon', boss_tiger: 'Tiger King', boss_dragon: 'Fire Dragon King', boss_demon: 'Netherworld Demon King'
}).forEach(([k, name]) => i18nData(SURV_ENEMY_TYPES[k], { name }));
i18nData(SURV_WEAPONS.spear, { name: 'Spear', desc: 'Pierces a whole line of monsters, with frost lightning.' });
i18nData(SURV_WEAPONS.bow, { name: 'Bow', desc: 'Fires long-range arrows at the nearest monster.' });
i18nData(SURV_WEAPONS.sword, { name: 'Sword & Shield', desc: 'Slashes in an arc ahead; the shield cuts incoming damage by 25%.' });
Object.entries({
    fire: 'Fireball', ice: 'Frost Array', wind: 'Whirlwind', water: 'Guardian Water Orbs', thunder: 'Heavenly Thunder', earth: 'Earthquake Stone Spears'
}).forEach(([k, name]) => i18nData(SURV_SKILLS[k], { name }));
Object.entries({
    atk_dmg: 'Power Strike', atk_extra: 'Multi-Strike', atk_range: 'Attack Range', atkspd: 'Attack Speed', dmg: 'Damage',
    area: 'Skill Area', proj: 'Skill Projectiles', cdr: 'Cooldown', hp: 'Max HP', regen: 'Regeneration', speed: 'Lightfoot',
    magnet: 'EXP Magnet', crit: 'Critical Hit', lifesteal: 'Lifesteal'
}).forEach(([k, name]) => i18nData(SURV_STATS[k], { name }));

const surv = {
    active: false,
    mapId: 'map1',
    cfg: SURVIVOR_LEVELS.map1,
    group: null,
    gfx: null,
    ground: null,
    chunks: new Map(),
    enemies: [],
    projectiles: [],
    enemyShots: [],
    orbs: [],
    items: [],
    buffs: {},
    buffVisuals: {},
    itemKillCounter: 0,
    skillDmgWave: {},
    skillDmgTotal: {},
    armor: 0,
    lifeAcc: 0,
    zoom: 1,
    skillCd: {},
    skillIdle: {},
    atkIdle: false,
    atkTotal: 1,
    armorRing: null,
    playerBar: null,
    fx: [],
    tornados: [],
    waterOrbs: [],
    popups: [],
    popupCursor: 0,
    skills: {},
    skillTimers: {},
    stats: {},
    wave: 1,
    waveTotal: 0,
    waveSpawned: 0,
    waveKilled: 0,
    spawnTimer: 0,
    breakTimer: 0,
    inBreak: false,
    level: 1,
    exp: 0,
    expNeed: 4,
    pendingLevelUps: 0,
    choosing: false,
    cards: [],
    kills: 0,
    gemsEarned: 0,
    elapsed: 0,
    atkTimer: 0,
    hurtTimer: 0,
    regenAcc: 0,
    sfxTimers: {},
    hudTimer: 0,
    moveDir: new THREE.Vector3(0, 0, -1),
    viewHalfW: 20,
    viewHalfH: 20
};
