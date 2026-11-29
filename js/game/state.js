'use strict';
// Trạng thái người chơi `state`, theme nền, toast, dev mode, HUD máu/mục tiêu, thống kê sảnh, sát thương/thua/thắng, hồi sinh.

// ==========================================
// 7. PLAYER STATE, HEALTH REGEN, WATER POOL, SKIN SHOP & SAVE SYSTEM
// ==========================================
const state = {
    screen: 'menu', // 'menu' | 'playing'
    gameMode: 'climb', // 'climb' | 'hunt' | 'runner' | 'bomber' | 'survivor'
    survivorWeapon: 'spear',
    survivorMapId: 'map1',
    survivorWins: { map1: 0, map2: 0 },
    survivorWeaponOwned: { spear: ['azure'], bow: ['wood'], sword: ['steel'] },
    survivorWeaponEquipped: { spear: 'azure', bow: 'wood', sword: 'steel' },
    runnerLane: 1,
    runnerDistance: 0,
    runnerCoinsCollected: 0,
    runnerGemsEarned: 0,
    runnerCoinBank: 0,
    runnerRamTime: 0,
    runnerBridgeTime: 0,
    runnerHudTimer: 0,
    runnerSpeed: 17,
    runnerLaneCooldown: 0,
    bomberMapId: 'map1',
    bomberMapLevels: { map1: 1, map2: 1 },
    bomberMapLevel: 1,
    bomberWeapon: 'bomb',
    bomberStage: 1,
    bomberKills: 0,
    bomberEnemiesTotal: 20,
    bomberTransitioning: false,
    bomberTransitionTimer: 0,
    bomberBombCooldown: 0,
    bomberTimeRemaining: 120,
    bomberLastDisplayedTime: -1,
    climbMapId: 'map1',
    climbLevel: 1,
    climbMapLevels: { map1: 1, map2: 1 },
    huntMapId: 'map1',
    huntLevel: 1,
    huntMapLevels: { map1: 1, map2: 1 },
    backgroundTheme: 'galaxy',
    isDevMode: false,
    matchEnded: false,
    isPaused: false,
    matchStartTime: 0,

    pos: new THREE.Vector3(0, 0.5, 0),
    vel: new THREE.Vector3(0, 0, 0),
    rotationY: 0,
    menuTurntableYaw: Math.PI,
    aimPitch: 0,
    aimHoldTimer: 0,
    isAimingBomb: false,
    weaponMode: 'plasma',
    skin: 'chrome',
    isGrounded: false,
    standingOnBox: null,
    inWaterPool: false,
    regenParticleTimer: 0,

    hp: 100,
    maxHp: 100,
    highestGroundedY: 0,
    currentStep: 0,
    highestStep: 0,

    score: 0,
    huntDestroyed: 0,
    huntGoal: 15,
    totalStarsAllTime: 0,
    totalTargetsAllTime: 0,
    unlockedSkins: ['chrome', 'cyber', 'maczt', 'hiepkhach'],
    completedMaps: {
        climb_map1: false,
        climb_map2: false,
        hunt_mode: false,
        bomber_map1: false,
        bomber_map2: false
    },

    keys: { w: false, a: false, s: false, d: false, space: false },
    joyVec: { x: 0, y: 0 },
    camYaw: 0,
    camPitch: 0.22,
    camDistance: 8.6,
    isDragging: false,
    prevMouse: { x: 0, y: 0 }
};

function updateBackgroundThemeButtons() {
    [
        { id: 'btn-background-galaxy', theme: 'galaxy' },
        { id: 'btn-background-noel', theme: 'noel' }
    ].forEach(({ id, theme }) => {
        const button = document.getElementById(id);
        if (!button) return;
        const selected = state.backgroundTheme === theme;
        button.setAttribute('aria-pressed', String(selected));
        button.className = selected
            ? 'background-theme-option rounded-xl border border-indigo-300/50 bg-gradient-to-r from-indigo-500/25 to-cyan-500/20 px-3 py-2.5 flex items-center gap-2 text-left text-white'
            : 'background-theme-option rounded-xl border border-white/10 bg-slate-950/35 px-3 py-2.5 flex items-center gap-2 text-left text-white';
        const badge = button.querySelector('.background-theme-selected');
        if (badge) badge.classList.toggle('hidden', !selected);
    });
}

function setBackgroundTheme(theme, saveSelection = true, refreshLobby = false) {
    state.backgroundTheme = theme === 'noel' ? 'noel' : 'galaxy';
    const isNoelTheme = state.backgroundTheme === 'noel';
    spaceBackdrop.galaxyGroup.visible = !isNoelTheme;
    spaceBackdrop.noelGroup.visible = isNoelTheme;
    updateBackgroundThemeButtons();
    sound.syncBackgroundMusic(state.backgroundTheme, state.screen);
    if (refreshLobby && state.screen === 'menu') buildMenuShowcaseWorld();

    if (saveSelection) {
        saveManager.scheduleSave();
        showToast(isNoelTheme ? L('🎅 Đã bật chủ đề Noel!', '🎅 Christmas theme on!') : L('🌌 Đã bật chủ đề Galaxy!', '🌌 Galaxy theme on!'));
    }
}

const PLAYER_RADIUS = 0.55;
const PLAYER_HEIGHT = 3.1;
const MOVE_SPEED = 11.8;
const JUMP_FORCE = 16.8;
const GRAVITY = 42.0;
const STEP_HEIGHT_UNIT = 1.85;

const toastEl = document.getElementById('toast-banner');
let toastTimeout;
function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('opacity-0');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl.classList.add('opacity-0'), 2400);
}

function updateDeveloperModeBadge() {
    const badge = document.getElementById('developer-mode-pill');
    if (badge) badge.classList.toggle('hidden', !state.isDevMode);
}

function setDeveloperMode(enabled) {
    state.isDevMode = enabled;
    updateDeveloperModeBadge();
    showToast(enabled
        ? L('🛠 DEV MODE bật: không mất máu, không bị vòng xoay gạt văng', '🛠 DEV MODE on: no damage, spinners cannot knock you off')
        : L('🛠 DEV MODE đã tắt', '🛠 DEV MODE off'));
}

function developerAdvanceClimbStep() {
    const nextStep = colliders
        .filter(box => typeof box.stepNumber === 'number' && box.stepNumber > state.currentStep)
        .sort((a, b) => a.stepNumber - b.stepNumber)[0];
    if (!nextStep) {
        showToast(L('🛠 Không còn bậc tiếp theo trong map này', '🛠 No more steps in this map'));
        return;
    }

    const x = (nextStep.minX + nextStep.maxX) / 2;
    const z = (nextStep.minZ + nextStep.maxZ) / 2;
    const y = getColliderTopY(nextStep, x, z);
    state.pos.set(x, y, z);
    state.vel.set(0, 0, 0);
    state.isGrounded = true;
    state.standingOnBox = nextStep;
    state.currentStep = nextStep.stepNumber;
    state.highestStep = Math.max(state.highestStep, nextStep.stepNumber);
    state.highestGroundedY = y;
    player.root.position.copy(state.pos);
    updateObjectiveHUD();
    showToast(L(`🛠 Đã chuyển tới bậc ${nextStep.stepNumber}`, `🛠 Moved to step ${nextStep.stepNumber}`));
}

function developerDestroySoonestTarget() {
    if (targets.length === 0) {
        showToast(L('🛠 Chưa có bia mục tiêu', '🛠 No targets yet'));
        return;
    }

    let soonestIndex = 0;
    for (let i = 1; i < targets.length; i++) {
        if (targets[i].lifeRemaining < targets[soonestIndex].lifeRemaining) soonestIndex = i;
    }
    const target = targets[soonestIndex];
    handleTargetDestroyed(soonestIndex, target.group.position.clone(), state.weaponMode === 'lightning');
}

function updateHealthHUD() {
    const pct = Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100));
    const bar = document.getElementById('hud-hp-bar');
    const text = document.getElementById('hud-hp-text');
    if (bar) {
        bar.style.width = `${pct}%`;
        bar.className = pct > 50
            ? 'h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-200'
            : pct > 25
                ? 'h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-200'
                : 'h-full bg-gradient-to-r from-rose-600 to-red-500 animate-pulse transition-all duration-200';
    }
    if (text) text.textContent = `HP: ${Math.ceil(state.hp)}/${state.maxHp}`;
}

function getBomberBossHealthTotals() {
    const perBossMax = 300 + (Math.max(1, state.bomberMapLevel) - 1) * 100;
    const count = state.bomberMapLevel >= 4 ? 2 : 1;
    const currentHp = (bomberBoss ? Math.max(0, bomberBoss.hp) : 0) +
        (bomberBossExtra ? Math.max(0, bomberBossExtra.hp) : 0);
    return { currentHp, maxHp: perBossMax * count, count };
}

function updateBomberStageHUD() {
    const panel = document.getElementById('bomber-stage-hud');
    const infoPanel = document.getElementById('objective-info-panel');
    const progressWrap = document.getElementById('bomber-time-progress-wrap');
    if (!panel) return;
    const active = state.gameMode === 'bomber' && state.screen === 'playing' && !state.matchEnded;
    if (infoPanel) infoPanel.classList.toggle('hidden', !active);
    panel.classList.toggle('hidden', !active);
    if (progressWrap) progressWrap.classList.toggle('hidden', !active);
    if (!active) return;

    const timer = document.getElementById('bomber-timer');
    const progress = document.getElementById('bomber-time-progress');
    const bossWrap = document.getElementById('bomber-boss-health-wrap');

    const seconds = Math.max(0, Math.ceil(state.bomberTimeRemaining));
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    if (timer) {
        timer.textContent = `${mm}:${ss}`;
        timer.className = seconds <= 20
            ? 'text-sm font-black tabular-nums tracking-wide text-rose-300 animate-pulse text-right'
            : seconds <= 60
                ? 'text-sm font-black tabular-nums tracking-wide text-amber-300 text-right'
                : 'text-sm font-black tabular-nums tracking-wide text-emerald-300 text-right';
    }
    if (progress) {
        const pct = Math.max(0, Math.min(100, state.bomberTimeRemaining / bomberStageDuration() * 100));
        progress.style.width = `${pct}%`;
        progress.className = `h-full rounded-full transition-[width] duration-300 ${
            seconds <= 20 ? 'bg-rose-500 animate-pulse' : seconds <= 60 ? 'bg-amber-400' : 'bg-emerald-400'
        }`;
    }

    if (bossWrap) bossWrap.classList.toggle('hidden', state.bomberStage !== 2);
    if (state.bomberStage === 2) {
        const { currentHp, maxHp, count } = getBomberBossHealthTotals();
        const pct = maxHp > 0 ? Math.max(0, Math.min(100, currentHp / maxHp * 100)) : 0;
        const hpText = document.getElementById('bomber-boss-hp-text');
        const hpBar = document.getElementById('bomber-boss-hp-bar');
        const hpTicks = document.getElementById('bomber-boss-hp-ticks');
        if (hpText) hpText.textContent = `${count > 1 ? `${count} Boss • ` : ''}${currentHp} / ${maxHp} HP`;
        if (hpBar) hpBar.style.width = `${pct}%`;
        if (hpTicks) {
            const damage = BOMBER_BLAST_DAMAGE + bomberUpgrade.damageBonus;
            if (hpTicks.dataset.maxHp !== String(maxHp) || hpTicks.dataset.damage !== String(damage)) {
                const interval = damage / maxHp * 100;
                hpTicks.style.background = interval < 100
                    ? `repeating-linear-gradient(to left, transparent 0, transparent calc(${interval}% - 1px), #020617 calc(${interval}% - 1px), #020617 ${interval}%)`
                    : 'none';
                hpTicks.dataset.maxHp = maxHp;
                hpTicks.dataset.damage = damage;
            }
        }
    }
}

function updateObjectiveHUD() {
    const prim = document.getElementById('hud-primary-stat');
    const sec = document.getElementById('hud-secondary-stat');
    const sub = document.getElementById('hud-sub-stat');
    if (!prim || !sec || !sub) return;

    if (state.gameMode === 'climb') {
        prim.textContent = `💎 ${state.score}/${stars.length}`;
        sec.textContent = L(`Bậc: ${state.currentStep} • Cao nhất: ${state.highestStep}`, `Step: ${state.currentStep} • Best: ${state.highestStep}`);
        sub.innerHTML = state.inWaterPool
            ? `<span class="text-cyan-300 font-bold">${L('💧 Trong Hồ Nước (+5 HP/s)', '💧 In the pool (+5 HP/s)')}</span>`
            : `<span>${L('Đứng im: +2 HP/s • Hồ: +5 HP/s', 'Stand still: +2 HP/s • Pool: +5 HP/s')}</span>`;
    } else if (state.gameMode === 'runner') {
        prim.textContent = `💎 ${state.runnerGemsEarned}`;
        sec.textContent = `🏃 ${Math.floor(state.runnerDistance)} m`;
        const runnerPowers = [];
        if (state.runnerRamTime > 0) runnerPowers.push(`<span class="text-orange-300 font-bold">💥 ${L('Tông', 'Ram')} ${state.runnerRamTime.toFixed(1)}s</span>`);
        if (state.runnerBridgeTime > 0) runnerPowers.push(`<span class="text-cyan-300 font-bold">🌉 ${L('Ủi hố', 'Bridge')} ${state.runnerBridgeTime.toFixed(1)}s</span>`);
        sub.innerHTML = `<span>${L('Làn', 'Lane')} ${state.runnerLane + 1}/3</span><span>🪙 ${state.runnerCoinBank}/${RUNNER_COINS_PER_GEM}</span><span>${L('Tốc độ', 'Speed')} ${state.runnerSpeed.toFixed(0)}</span>${runnerPowers.join('')}`;
    } else if (state.gameMode === 'survivor') {
        prim.textContent = `💎 +${surv.gemsEarned}`;
        sec.textContent = `${L('Ải', 'Wave')} ${surv.wave}/${SURV_WAVES}`;
        sub.innerHTML = `<span>${L('Cấp', 'Lv')} ${surv.level}</span>`;
    } else if (state.gameMode === 'bomber') {
        updateBomberStageHUD();
        if (state.bomberStage === 1) {
            prim.textContent = `👾 ${state.bomberKills}/${state.bomberEnemiesTotal}`;
            sec.textContent = `MAP ${state.bomberMapId === 'map2' ? '2' : '1'} • LV ${state.bomberMapLevel}⭐ • ${L('MÀN 1', 'STAGE 1')}`;
        } else {
            const { currentHp, maxHp, count } = getBomberBossHealthTotals();
            prim.textContent = `👑 ${currentHp}/${maxHp} HP`;
            sec.textContent = `MAP ${state.bomberMapId === 'map2' ? '2' : '1'} • LV ${state.bomberMapLevel}⭐ • ${count > 1 ? '2 BOSSES' : 'BOSS'}`;
        }
        sub.innerHTML = `<span>🔥 ${bomberUpgrade.blastRange} ${L('ô', 'tiles')} • 👟 ${bomberUpgrade.moveSpeed.toFixed(1)} • 🛡️ ${bomberUpgrade.shieldHits} • 💣 x${bomberUpgrade.bombCapacity} • 💪 ${BOMBER_BLAST_DAMAGE + bomberUpgrade.damageBonus}</span>`;
    } else {
        prim.textContent = `🎯 ${state.huntDestroyed}/${state.huntGoal}`;
        sec.textContent = L(`Đang có: ${targets.length} bia`, `Active: ${targets.length} targets`);
        sub.innerHTML = `<span>${L('10s nhấp nháy + 3s xuyên tường', '10s blinking + 3s seen through walls')}</span><span>${L('Kho', 'Bank')}: ${state.totalTargetsAllTime} 🎯</span>`;
    }

    const drawerWallet = document.getElementById('drawer-wallet-badge');
    if (drawerWallet) {
        drawerWallet.textContent = `💎 ${state.totalStarsAllTime} • 🎯 ${state.totalTargetsAllTime}`;
    }
}

function updateMenuStatsUI() {
    document.getElementById('menu-total-stars').textContent = state.totalStarsAllTime;
    document.getElementById('office-progress').textContent = officeProgressText(); // modes/office/game/profile.js
    document.getElementById('menu-total-targets').textContent = state.totalTargetsAllTime;
    const totalDifficultyStars = state.climbMapLevels.map1 + state.climbMapLevels.map2 +
        state.huntMapLevels.map1 + state.huntMapLevels.map2 +
        Math.max(0, state.bomberMapLevels.map1 - 1) + Math.max(0, state.bomberMapLevels.map2 - 1) +
        (state.survivorWins.map1 > 0 ? 1 : 0) + (state.survivorWins.map2 > 0 ? 1 : 0);
    document.getElementById('menu-maps-cleared').textContent = `${totalDifficultyStars}⭐`;

    const climbMap1Level = Math.max(1, state.climbMapLevels.map1);
    const climbMap2Level = Math.max(1, state.climbMapLevels.map2);
    const huntMap1Level = Math.max(1, state.huntMapLevels.map1);
    const huntMap2Level = Math.max(1, state.huntMapLevels.map2);
    document.getElementById('climb-map1-progress').textContent =
        L(`${18 + (climbMap1Level - 1) * 4} Tầng • Độ khó ${climbMap1Level}⭐`, `${18 + (climbMap1Level - 1) * 4} floors • Difficulty ${climbMap1Level}⭐`);
    document.getElementById('climb-map2-progress').textContent =
        L(`${20 + (climbMap2Level - 1) * 4} Tầng • Độ khó ${climbMap2Level}⭐`, `${20 + (climbMap2Level - 1) * 4} floors • Difficulty ${climbMap2Level}⭐`);
    document.getElementById('hunt-map1-progress').textContent =
        L(`Độ khó ${huntMap1Level}⭐ • Hạ ${15 + (huntMap1Level - 1) * 5} bia`, `Difficulty ${huntMap1Level}⭐ • Hit ${15 + (huntMap1Level - 1) * 5} targets`);
    document.getElementById('hunt-map2-progress').textContent =
        L(`Độ khó ${huntMap2Level}⭐ • Hạ ${15 + (huntMap2Level - 1) * 5} bia • Bia di chuyển chậm`, `Difficulty ${huntMap2Level}⭐ • Hit ${15 + (huntMap2Level - 1) * 5} targets • Slow-moving targets`);
    ['map1', 'map2'].forEach(mapId => {
        const level = Math.max(1, state.bomberMapLevels[mapId]);
        const enemyCount = 20 + (level - 1) * 2;
        const bossHp = 300 + (level - 1) * 100;
        const bossCount = level >= 4 ? 2 : 1;
        document.getElementById(`bomber-${mapId}-progress`).textContent =
            L(`Level ${level}⭐ • ${level + 1} phút/màn • Hạ ${enemyCount} quái → ${bossCount} Boss (${bossHp} HP mỗi con)`, `Level ${level}⭐ • ${level + 1} min/stage • Defeat ${enemyCount} monsters → ${bossCount} Boss (${bossHp} HP each)`);
        document.getElementById(`bomber-${mapId}-summary`).textContent = L(`Level ${level}⭐ • 2 màn`, `Level ${level}⭐ • 2 stages`);
    });
    ['map1', 'map2'].forEach(mapId => {
        const wins = state.survivorWins[mapId] || 0;
        const locked = mapId === 'map2' && (state.survivorWins.map1 || 0) < 1;
        const cfg = SURVIVOR_LEVELS[mapId];
        const playButton = document.getElementById(`btn-start-survivor-${mapId}-play`);
        if (playButton) {
            playButton.dataset.locked = String(locked);
            playButton.textContent = locked ? L('🔒 Khóa', '🔒 Locked') : L('▶ Vào chơi', '▶ Play');
        }
        document.getElementById(`survivor-${mapId}-progress`).textContent = locked
            ? L('🔒 Thắng Level 1 để mở khóa', '🔒 Win Level 1 to unlock')
            : L(`15 ải • Máu quái x${cfg.hpMul} • ${wins > 0 ? `Đã thắng ${wins} lần ✅` : 'Chưa chinh phục'}`,
                `15 waves • Monster HP x${cfg.hpMul} • ${wins > 0 ? `Won ${wins} times ✅` : 'Not conquered yet'}`);
    });
    renderSkinShopUI();
    renderSurvivorWeaponPicker();
    renderSurvivorWeaponSkinShop();
}

function applyPlayerDamage(amount, reasonMsg) {
    if (state.matchEnded || state.isDevMode) return;
    if (state.gameMode === 'bomber' && bomberUpgrade.shieldHits > 0) {
        bomberUpgrade.shieldHits = Math.max(0, bomberUpgrade.shieldHits - 1);
        syncBomberShieldVisual();
        sound.playDamage();
        showToast(L('🛡️ Khiên đã hấp thụ đòn đánh!', '🛡️ Your shield absorbed the hit!'));
        updateObjectiveHUD();
        return;
    }
    const previousHp = state.hp;
    state.hp = Math.max(0, state.hp - amount);
    const actualDamage = previousHp - state.hp;
    if (state.gameMode === 'bomber' && actualDamage > 0) {
        bomberPlayerFlashTimer = 0.75;
        updateBomberHealthBar(bomberPlayerHealthBar, state.hp, state.maxHp);
        showBomberDamagePopup(player.root.position.clone().add(new THREE.Vector3(0, 9.3, 0)), actualDamage);
    }
    sound.playDamage();
    updateHealthHUD();
    if (reasonMsg) showToast(reasonMsg);

    if (state.hp <= 0) {
        triggerGameOver();
    }
}

function triggerGameOver() {
    state.matchEnded = true;
    hideSurvivorResultExtras();
    const bomberHud = document.getElementById('bomber-stage-hud');
    if (bomberHud) bomberHud.classList.add('hidden');
    document.getElementById('bomber-time-progress-wrap').classList.add('hidden');
    document.getElementById('bomber-boss-health-wrap').classList.add('hidden');
    if (document.pointerLockElement) document.exitPointerLock?.();
    const xrayLayer = document.getElementById('xray-markers-layer');
    if (xrayLayer) xrayLayer.innerHTML = '';

    const elapsedSec = Math.floor((performance.now() - state.matchStartTime) / 1000);
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const secs = String(elapsedSec % 60).padStart(2, '0');

    const bomberTimedOut = state.gameMode === 'bomber' && state.bomberTimeRemaining <= 0;
    document.getElementById('result-emoji').textContent = bomberTimedOut ? '⏰' : '💀';
    document.getElementById('result-title').textContent = bomberTimedOut ? L('HẾT GIỜ! THẤT BẠI', 'TIME UP! DEFEAT') : L('HẾT MÁU! THẤT BẠI', 'OUT OF HP! DEFEAT');
    document.getElementById('result-title').className = 'text-2xl font-black text-rose-400 tracking-tight';
    document.getElementById('result-desc').textContent = bomberTimedOut
        ? L(`Bạn đã hết ${bomberStageDuration() / 60} phút ở màn ${state.bomberStage} mà chưa hoàn thành mục tiêu. Hãy thử lại và quản lý thời gian đặt bom tốt hơn!`,
            `Your ${bomberStageDuration() / 60} minutes on stage ${state.bomberStage} ran out before you finished. Try again and time your bombs better!`)
        : state.gameMode === 'climb'
            ? L('Bạn đã bị rớt quá nhiều bậc hoặc va chạm chướng ngại vật quá mạnh!', 'You fell too many steps or hit an obstacle too hard!')
            : state.gameMode === 'bomber'
                ? L(`Bạn đã thất bại ở màn ${state.bomberStage}. Hãy đặt bom rồi lập tức chạy khỏi vùng nổ!`, `You were defeated on stage ${state.bomberStage}. Place a bomb, then get out of the blast right away!`)
                : L('Các bia mục tiêu phát nổ đã làm cạn thanh máu của bạn!', 'The exploding targets drained your HP!');
    document.getElementById('result-stats').textContent = bomberTimedOut
        ? L(`Hết giờ màn ${state.bomberStage} • Quái đã hạ: ${state.bomberKills}/${state.bomberEnemiesTotal} • HP còn lại: ${Math.ceil(state.hp)}`,
            `Time up on stage ${state.bomberStage} • Monsters defeated: ${state.bomberKills}/${state.bomberEnemiesTotal} • HP left: ${Math.ceil(state.hp)}`)
        : L(`Thời gian sinh tồn: ${mins}:${secs}`, `Survived: ${mins}:${secs}`);
    if (state.gameMode === 'survivor') {
        surv.choosing = false;
        document.getElementById('survivor-levelup').classList.add('hidden');
        document.getElementById('result-desc').textContent = L(`Hiệp khách đã gục ở ải ${surv.wave}/${SURV_WAVES} (Level ${surv.cfg.level}). Dùng ${SURV_REVIVE_COST} 💎 để hồi sinh ngay tại ải này, hoặc chơi lại từ đầu.`,
            `The swordsman fell on wave ${surv.wave}/${SURV_WAVES} (Level ${surv.cfg.level}). Spend ${SURV_REVIVE_COST} 💎 to revive right here, or start over.`);
        document.getElementById('result-stats').textContent = L(`Sinh tồn: ${mins}:${secs} • Hạ ${surv.kills} quái • Cấp ${surv.level} • +${surv.gemsEarned} 💎`,
            `Survived: ${mins}:${secs} • ${surv.kills} monsters defeated • Lv ${surv.level} • +${surv.gemsEarned} 💎`);
        renderSurvivorMatchDamage();
        showSurvivorReviveButton();
        beginResultPresentation('lose', 2000);
        return;
    }
    if (state.gameMode === 'bomber') {
        if (state.hp <= 0) startBomberPlayerDeathAnimation();
        bomberGameOverModalTimer = 0;
        document.getElementById('result-modal').classList.add('hidden');
        beginResultPresentation('lose', 2000);
    } else {
        sound.playLose();
        document.getElementById('result-modal').classList.remove('hidden');
    }
}

function completeCurrentMap() {
    if (state.matchEnded) return;
    state.matchEnded = true;
    hideSurvivorResultExtras();
    if (document.pointerLockElement) document.exitPointerLock?.();
    const xrayLayer = document.getElementById('xray-markers-layer');
    if (xrayLayer) xrayLayer.innerHTML = '';

    if (state.gameMode === 'climb') {
        if (state.climbMapId === 'map1') state.completedMaps.climb_map1 = true;
        else state.completedMaps.climb_map2 = true;
        state.climbMapLevels[state.climbMapId] = state.climbLevel + 1;
    } else {
        state.completedMaps.hunt_mode = true;
        state.huntMapLevels[state.huntMapId] = state.huntLevel + 1;
    }
    saveManager.saveNow(true);
    updateMenuStatsUI();

    const elapsedSec = Math.floor((performance.now() - state.matchStartTime) / 1000);
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const secs = String(elapsedSec % 60).padStart(2, '0');

    document.getElementById('result-emoji').textContent = '🏆';
    document.getElementById('result-title').textContent = L('HOÀN THÀNH MAP!', 'MAP COMPLETE!');
    document.getElementById('result-title').className = 'text-2xl font-black text-amber-300 tracking-tight';
    document.getElementById('result-desc').textContent = state.gameMode === 'climb'
        ? L(`Chúc mừng! Bạn đã hoàn thành Map ${state.climbMapId === 'map1' ? '1' : '2'} độ khó ${state.climbLevel}⭐ với ${stars.length} Gem. Lần sau map này lên độ khó ${state.climbMapLevels[state.climbMapId]}⭐ và thêm 4 tầng!`,
            `Congratulations! You cleared Map ${state.climbMapId === 'map1' ? '1' : '2'} at difficulty ${state.climbLevel}⭐ with ${stars.length} Gems. Next time this map goes up to ${state.climbMapLevels[state.climbMapId]}⭐ with 4 more floors!`)
        : L(`Xuất sắc! Bạn đã hoàn thành Map ${state.huntMapId === 'map1' ? '1' : '2'} độ khó ${state.huntLevel}⭐ với ${state.huntGoal} bia. Lần sau map này lên độ khó ${state.huntMapLevels[state.huntMapId]}⭐ và tăng thêm 5 bia!`,
            `Excellent! You cleared Map ${state.huntMapId === 'map1' ? '1' : '2'} at difficulty ${state.huntLevel}⭐ with ${state.huntGoal} targets. Next time this map goes up to ${state.huntMapLevels[state.huntMapId]}⭐ with 5 more targets!`);
    document.getElementById('result-stats').textContent = L(`Thời gian hoàn thành: ${mins}:${secs} • Kho: ${state.totalStarsAllTime} 💎 | ${state.totalTargetsAllTime} 🎯`,
        `Finish time: ${mins}:${secs} • Bank: ${state.totalStarsAllTime} 💎 | ${state.totalTargetsAllTime} 🎯`);
    beginResultPresentation('victory', 3000);
}

function respawnPlayer(customMsg = L('🐻 Đã hồi sinh tại điểm xuất phát!', '🐻 Respawned at the start!')) {
    if (state.gameMode === 'survivor') return;
    if (state.gameMode === 'runner') {
        startGameMode('runner');
        return;
    }
    if (state.gameMode === 'bomber') {
        startGameMode('bomber', state.bomberMapId);
        return;
    }
    if (state.gameMode === 'climb') {
        state.pos.set(0, 0.5, state.climbMapId === 'map1' ? 34 : 36);
    } else {
        state.pos.set(0, 0.5, 0);
    }
    state.vel.set(0, 0, 0);
    state.highestGroundedY = state.pos.y;
    state.currentStep = 0;
    updateObjectiveHUD();
    showToast(customMsg);
}
