'use strict';
// Chuyển màn: hiệu ứng VICTORY/LOSE, overlay START, enterMainMenu, startGameMode, tạm dừng/thoát trận.

// ==========================================
// SCREEN TRANSITIONS: MAIN MENU <-> GAMEPLAY
// ==========================================
let gameStartOverlayTimeout = null;
let resultSequenceTimeout = null;
let resultEffectTimeouts = [];
let resultPresentation = null;

function clearResultPresentation() {
    if (resultSequenceTimeout !== null) clearTimeout(resultSequenceTimeout);
    resultSequenceTimeout = null;
    resultEffectTimeouts.forEach(timeout => clearTimeout(timeout));
    resultEffectTimeouts = [];
    const overlay = document.getElementById('result-sequence-overlay');
    const effects = document.getElementById('result-sequence-effects');
    if (overlay) overlay.classList.add('hidden');
    if (effects) effects.innerHTML = '';
    if (resultPresentation) player.root.position.copy(state.pos);
    resultPresentation = null;
}

function launchResultFirework() {
    const effects = document.getElementById('result-sequence-effects');
    if (!effects) return;
    const centerX = 12 + Math.random() * 76;
    const centerY = 12 + Math.random() * 36;
    const colors = ['#facc15', '#fb7185', '#22d3ee', '#a78bfa', '#4ade80', '#ffffff'];
    for (let i = 0; i < 18; i++) {
        const particle = document.createElement('span');
        const angle = (Math.PI * 2 * i) / 18;
        const distance = 48 + Math.random() * 76;
        particle.className = 'result-firework-particle';
        particle.style.left = `${centerX}%`;
        particle.style.top = `${centerY}%`;
        particle.style.color = colors[i % colors.length];
        particle.style.backgroundColor = colors[i % colors.length];
        particle.style.setProperty('--burst-x', `${Math.cos(angle) * distance}px`);
        particle.style.setProperty('--burst-y', `${Math.sin(angle) * distance}px`);
        effects.appendChild(particle);
        particle.addEventListener('animationend', () => particle.remove(), { once: true });
    }
}

function showerResultConfetti() {
    const effects = document.getElementById('result-sequence-effects');
    if (!effects) return;
    const colors = ['#facc15', '#fb7185', '#22d3ee', '#a78bfa', '#4ade80'];
    for (let i = 0; i < 32; i++) {
        const piece = document.createElement('span');
        piece.className = 'result-confetti-piece';
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.top = `${-15 + Math.random() * 25}vh`;
        piece.style.backgroundColor = colors[i % colors.length];
        piece.style.setProperty('--confetti-drift', `${Math.random() * 180 - 90}px`);
        piece.style.setProperty('--confetti-delay', `${Math.random() * 0.6}s`);
        effects.appendChild(piece);
        piece.addEventListener('animationend', () => piece.remove(), { once: true });
    }
}

// onDone: nếu có (Cờ công sở) thì gọi thay vì hiện #result-modal của game chính
function beginResultPresentation(type, durationMs, onDone) {
    clearResultPresentation();
    const overlay = document.getElementById('result-sequence-overlay');
    const label = document.getElementById('result-sequence-label');
    const effects = document.getElementById('result-sequence-effects');
    if (!overlay || !label || !effects) {
        throw new Error('Result sequence overlay is missing from the game page.');
    }
    resultPresentation = {
        type,
        startedAt: performance.now(),
        durationMs,
        baseY: player.root.position.y
    };
    const victory = type === 'victory';
    label.textContent = victory ? 'VICTORY' : 'LOSE';
    label.className = `relative z-10 font-black italic tracking-tight ${victory ? 'text-amber-300' : 'text-rose-400'}`;
    label.style.setProperty('--result-duration', `${durationMs}ms`);
    document.getElementById('result-modal').classList.add('hidden');
    overlay.classList.remove('hidden');
    void overlay.offsetWidth;
    if (victory) {
        sound.playGameVictory();
        showerResultConfetti();
        [0, 480, 960].forEach(delay => {
            resultEffectTimeouts.push(setTimeout(launchResultFirework, delay));
        });
    } else {
        sound.playLose();
    }
    resultSequenceTimeout = setTimeout(() => {
        resultSequenceTimeout = null;
        resultEffectTimeouts.forEach(timeout => clearTimeout(timeout));
        resultEffectTimeouts = [];
        overlay.classList.add('hidden');
        effects.innerHTML = '';
        if (resultPresentation) player.root.position.copy(state.pos);
        resultPresentation = null;
        if (onDone) onDone();
        else document.getElementById('result-modal').classList.remove('hidden');
    }, durationMs);
}

function updateResultPresentation() {
    if (!resultPresentation || resultPresentation.type !== 'victory') return;
    const elapsed = (performance.now() - resultPresentation.startedAt) / 1000;
    player.root.position.y = resultPresentation.baseY + Math.abs(Math.sin(elapsed * 8.5)) * 1.15;
}

function showGameStartOverlay() {
    const overlay = document.getElementById('game-start-overlay');
    if (!overlay) return;
    clearTimeout(gameStartOverlayTimeout);
    overlay.classList.remove('hidden', 'game-start-overlay-active');
    void overlay.offsetWidth;
    overlay.classList.add('game-start-overlay-active');
    gameStartOverlayTimeout = setTimeout(() => {
        overlay.classList.add('hidden');
        overlay.classList.remove('game-start-overlay-active');
        gameStartOverlayTimeout = null;
    }, 500);
}

function enterMainMenu() {
    hideSurvivorResultExtras();
    clearTimeout(gameStartOverlayTimeout);
    gameStartOverlayTimeout = null;
    clearResultPresentation();
    const startOverlay = document.getElementById('game-start-overlay');
    startOverlay.classList.add('hidden');
    startOverlay.classList.remove('game-start-overlay-active');
    restoreBomberPlayerDeathAnimation();
    bomberPlayerFlashTimer = 0;
    bomberGameOverModalTimer = 0;
    player.root.scale.setScalar(1);
    if (bomberShieldAura) {
        player.root.remove(bomberShieldAura);
        bomberShieldAura.geometry.dispose();
        bomberShieldAura.material.dispose();
        bomberShieldAura = null;
    }
    if (document.pointerLockElement) {
        document.exitPointerLock?.();
    }
    state.screen = 'menu';
    camera = perspectiveCamera;
    sound.syncBackgroundMusic(state.backgroundTheme, 'menu');
    state.matchEnded = false;
    state.isPaused = false;
    state.isDevMode = false;
    updateDeveloperModeBadge();
    state.isAimingBomb = false;
    trajectoryGroup.visible = false;
    const xrayLayer = document.getElementById('xray-markers-layer');
    if (xrayLayer) xrayLayer.innerHTML = '';

    syncShowcaseWeapons();
    player.root.visible = true;

    document.getElementById('survivor-hud').classList.add('hidden');
    document.getElementById('surv-skill-col').classList.add('hidden');
    document.getElementById('btn-reset').classList.remove('hidden');
    document.getElementById('result-modal').classList.add('hidden');
    document.getElementById('exit-confirm-modal').classList.add('hidden');
    document.getElementById('gameplay-hud').classList.add('hidden');
    document.getElementById('minimap-wrapper').classList.remove('hidden');
    document.getElementById('btn-place-bomber-bomb').classList.add('hidden');
    document.getElementById('bomber-controls-hint').classList.add('hidden');
    document.getElementById('bomber-stage-hud').classList.add('hidden');
    document.getElementById('bomber-time-progress-wrap').classList.add('hidden');
    document.getElementById('bomber-boss-health-wrap').classList.add('hidden');
    document.getElementById('touch-jump').classList.remove('hidden');
    document.getElementById('jump-controls-hint').classList.remove('hidden');
    document.getElementById('main-menu-overlay').classList.remove('hidden');

    buildMenuShowcaseWorld();
    updateMenuStatsUI();
    saveManager.saveNow(true);
}

// Skin Hiệp Khách cầm vũ khí sinh tồn đang chọn ngay ở sảnh; skin khác giữ súng + bom dầu gội.
function syncShowcaseWeapons() {
    if (state.screen !== 'menu') return;
    const hero = state.skin === 'hiepkhach';
    player.setWeaponsEquipped(!hero);
    player.setMeleeWeapon(hero ? state.survivorWeapon : null);
    refreshSurvivorWeaponLook();
}

function setCombatUIVisible(visible) {
    const idsToToggle = ['btn-fire', 'btn-bomb', 'btn-switch-ammo', 'crosshair', 'drawer-weapon-section'];
    idsToToggle.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !visible);
    });
    document.querySelectorAll('.combat-control-hint').forEach(el => {
        el.classList.toggle('hidden', !visible);
    });
    const bomberButton = document.getElementById('btn-place-bomber-bomb');
    if (bomberButton) bomberButton.classList.toggle('hidden', state.gameMode !== 'bomber');
    const bomberHint = document.getElementById('bomber-controls-hint');
    if (bomberHint) bomberHint.classList.toggle('hidden', state.gameMode !== 'bomber');
    const jumpButton = document.getElementById('touch-jump');
    if (jumpButton) jumpButton.classList.toggle('hidden', state.gameMode === 'bomber' || state.gameMode === 'runner' || state.gameMode === 'survivor');
    const joystickEl = document.getElementById('joystick-zone');
    if (joystickEl) joystickEl.classList.toggle('hidden', state.gameMode === 'runner');
    const jumpHint = document.getElementById('jump-controls-hint');
    if (jumpHint) jumpHint.classList.toggle('hidden', state.gameMode === 'bomber' || state.gameMode === 'survivor');
}

function startGameMode(mode, mapId = 'map1') {
    clearResultPresentation();
    hideSurvivorResultExtras();
    sound.syncBackgroundMusic(state.backgroundTheme, mode === 'bomber' ? 'bomber' : 'playing');
    sound.init();
    if (mode === 'bomber' || mode === 'runner' || mode === 'survivor') {
        if (document.pointerLockElement) document.exitPointerLock?.();
    } else {
        domElem.requestPointerLock?.();
    }
    state.screen = 'playing';
    state.gameMode = mode;
    camera = mode === 'bomber' ? bomberCamera : perspectiveCamera;
    const pointerLockButton = document.getElementById('btn-pointer-lock');
    pointerLockButton.classList.add('hidden');
    pointerLockButton.classList.toggle('md:flex', mode !== 'bomber' && mode !== 'runner' && mode !== 'survivor');
    player.setMeleeWeapon(mode === 'survivor' ? state.survivorWeapon : null);
    if (mode === 'survivor') refreshSurvivorWeaponLook();
    document.getElementById('survivor-hud').classList.toggle('hidden', mode !== 'survivor');
    document.getElementById('surv-skill-col').classList.toggle('hidden', mode !== 'survivor');
    document.getElementById('btn-reset').classList.toggle('hidden', mode === 'survivor');
    document.getElementById('respawn-controls-hint').classList.toggle('hidden', mode === 'survivor');
    document.querySelectorAll('.survivor-controls-hint').forEach(el => el.classList.toggle('hidden', mode !== 'survivor'));
    if (mode !== 'bomber') {
        player.root.scale.setScalar(1);
        if (bomberShieldAura) {
            player.root.remove(bomberShieldAura);
            bomberShieldAura.geometry.dispose();
            bomberShieldAura.material.dispose();
            bomberShieldAura = null;
        }
    }
    state.isDevMode = false;
    updateDeveloperModeBadge();
    if (mode === 'climb') {
        state.climbMapId = mapId;
        state.climbLevel = state.climbMapLevels[mapId] || 1;
    } else if (mode === 'hunt') {
        state.huntMapId = mapId === 'map2' ? 'map2' : 'map1';
        state.huntLevel = state.huntMapLevels[state.huntMapId] || 1;
    } else if (mode === 'bomber') {
        state.bomberMapId = mapId === 'map2' ? 'map2' : 'map1';
        state.bomberMapLevel = state.bomberMapLevels[state.bomberMapId];
    } else if (mode === 'survivor') {
        state.survivorMapId = mapId === 'map2' ? 'map2' : 'map1';
    }
    state.matchEnded = false;
    state.isPaused = false;
    state.isAimingBomb = false;
    state.inWaterPool = false;
    trajectoryGroup.visible = false;
    document.getElementById('exit-confirm-modal').classList.add('hidden');
    const xrayLayer = document.getElementById('xray-markers-layer');
    if (xrayLayer) xrayLayer.innerHTML = '';

    state.matchStartTime = performance.now();
    state.hp = 100;
    state.maxHp = 100;
    state.score = 0;
    state.huntDestroyed = 0;
    state.runnerLane = 1;
    state.runnerDistance = 0;
    state.runnerCoinsCollected = 0;
    state.runnerGemsEarned = 0;
    state.runnerSpeed = 17;
    state.runnerLaneCooldown = 0;
    state.huntGoal = 15;
    state.highestGroundedY = 0;
    state.currentStep = 0;
    state.highestStep = 0;

    document.getElementById('main-menu-overlay').classList.add('hidden');
    document.getElementById('result-modal').classList.add('hidden');
    document.getElementById('gameplay-hud').classList.remove('hidden');
    document.getElementById('objective-info-panel').classList.toggle('hidden', mode !== 'bomber');
    document.getElementById('bomber-stage-hud').classList.toggle('hidden', mode !== 'bomber');
    document.getElementById('bomber-time-progress-wrap').classList.toggle('hidden', mode !== 'bomber');
    if (mode !== 'bomber') document.getElementById('bomber-boss-health-wrap').classList.add('hidden');

    const titleEl = document.getElementById('hud-mode-title');
    document.getElementById('minimap-wrapper').classList.toggle('hidden', mode === 'runner' || mode === 'bomber');
    if (mode === 'climb') {
        player.setWeaponsEquipped(false);
        setCombatUIVisible(false);

        if (mapId === 'map1') {
            titleEl.textContent = L(`THÁP KHÔNG GIAN • ĐỘ KHÓ ${state.climbLevel}⭐`, `SKY TOWER • DIFFICULTY ${state.climbLevel}⭐`);
            buildClimbMap1();
            state.pos.set(0, 0.5, 34);
        } else {
            titleEl.textContent = L(`PHÁO ĐÀI KHÔNG GIAN • ĐỘ KHÓ ${state.climbLevel}⭐`, `SKY FORTRESS • DIFFICULTY ${state.climbLevel}⭐`);
            buildClimbMap2();
            state.pos.set(0, 0.5, 36);
        }
        state.camYaw = 0;
        state.rotationY = 0;
        showToast(L(`🏔️ Độ khó ${state.climbLevel}⭐ • Nhặt đủ ${stars.length} 💎!`, `🏔️ Difficulty ${state.climbLevel}⭐ • Collect all ${stars.length} 💎!`));
    } else if (mode === 'runner') {
        player.setWeaponsEquipped(false);
        setCombatUIVisible(false);
        titleEl.textContent = L('ĐƯỜNG CHẠY VÔ TẬN', 'ENDLESS RUNWAY');
        buildRunnerWorld();
        state.pos.set(0, 0.5, 0);
        state.camYaw = 0;
        state.camPitch = 0.12;
        state.rotationY = 0;
        document.getElementById('minimap-wrapper').classList.add('hidden');
        showToast(L('🏃 Vuốt ↑↓ đổi làn • Chạm bất kỳ đâu để nhảy • 💥 tông phá • 🌉 ủi qua hố • 20 🪙 = 1 💎', '🏃 Swipe ↑↓ to switch lanes • Tap anywhere to jump • 💥 smash • 🌉 bridge pits • 20 🪙 = 1 💎'));
    } else if (mode === 'survivor') {
        player.setWeaponsEquipped(false);
        setCombatUIVisible(false);
        const levelCfg = SURVIVOR_LEVELS[state.survivorMapId];
        titleEl.textContent = `${L('SINH TỒN', 'SURVIVOR')} • LEVEL ${levelCfg.level}`;
        startSurvivorGame(state.survivorMapId);
        state.camYaw = 0;
        showToast(`${SURV_WEAPONS[state.survivorWeapon].icon} ${SURV_WEAPONS[state.survivorWeapon].name} • ${L('Chỉ cần di chuyển, tự động đánh & ra chiêu!', 'Just move: attacks and skills are automatic!')}`);
    } else if (mode === 'bomber') {
        player.setWeaponsEquipped(false);
        setCombatUIVisible(false);
        startBomberGame();
        setCombatUIVisible(false);
        document.getElementById('btn-place-bomber-bomb').classList.remove('hidden');
        document.getElementById('bomber-controls-hint').classList.remove('hidden');
        document.getElementById('touch-jump').classList.add('hidden');
        document.getElementById('jump-controls-hint').classList.add('hidden');
        document.getElementById('minimap-wrapper').classList.add('hidden');
        titleEl.textContent = `BOMBER ADVENTURE • MAP ${state.bomberMapId === 'map2' ? '2' : '1'} • LV ${state.bomberMapLevel}⭐ • ${L('MÀN 1', 'STAGE 1')}`;
        showToast(L('💣 WASD / joystick di chuyển theo tâm lối • E / Space đặt bom • Phá thùng để tìm nâng cấp', '💣 WASD / joystick moves along the lanes • E / Space places a bomb • Break crates to find upgrades'));
    } else {
        player.setWeaponsEquipped(true);
        setCombatUIVisible(true);

        state.huntGoal = 15 + (state.huntLevel - 1) * 5;
        titleEl.textContent = L(`SĂN BIA MAP ${state.huntMapId === 'map1' ? '1' : '2'} • ĐỘ KHÓ ${state.huntLevel}⭐`, `TARGET HUNT MAP ${state.huntMapId === 'map1' ? '1' : '2'} • DIFFICULTY ${state.huntLevel}⭐`);
        buildHuntArenaMap(state.huntMapId);
        state.pos.set(0, 0.5, 0);
        state.camYaw = 0;
        state.rotationY = 0;
        spawnRandomHuntTarget();
        spawnRandomHuntTarget();
        spawnRandomHuntTarget();
        showToast(L(`🎯 Map ${state.huntMapId === 'map1' ? '1' : '2'} • Độ khó ${state.huntLevel}⭐: hạ ${state.huntGoal} bia!`, `🎯 Map ${state.huntMapId === 'map1' ? '1' : '2'} • Difficulty ${state.huntLevel}⭐: hit ${state.huntGoal} targets!`));
    }

    state.vel.set(0, 0, 0);
    state.highestGroundedY = state.pos.y;
    if (mode === 'bomber') {
        player.root.position.set(state.pos.x, state.pos.y, state.pos.z + BOMBER_PLAYER_RENDER_OFFSET_Z);
    } else if (mode === 'survivor') {
        state.vel.set(0, 0, 0);
        state.isGrounded = true;
        player.root.position.copy(state.pos);
    } else {
        player.root.position.copy(state.pos);
    }
    player.root.rotation.y = state.rotationY;

    updateHealthHUD();
    updateObjectiveHUD();
    renderSkinShopUI();
    showGameStartOverlay();
}

function pauseForExitConfirmation() {
    if (state.screen !== 'playing' || state.matchEnded || state.isPaused) return;

    state.isPaused = true;
    state.keys = { w: false, a: false, s: false, d: false, space: false };
    state.joyVec = { x: 0, y: 0 };
    state.isDragging = false;
    state.isAimingBomb = false;
    trajectoryGroup.visible = false;
    cameraTouchId = null;
    joyTouchId = null;
    document.getElementById('joystick-knob').style.transform = 'translate(0px, 0px)';
    if (document.pointerLockElement) document.exitPointerLock?.();
    document.getElementById('exit-confirm-modal').classList.remove('hidden');
}

function resumeFromExitConfirmation() {
    state.isPaused = false;
    document.getElementById('exit-confirm-modal').classList.add('hidden');
}
