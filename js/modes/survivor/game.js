'use strict';
// Sinh tồn — HUD, banner ải, vòng đời trận (start/dispose), camera, di chuyển nhân vật, vòng lặp updateSurvivorWorld, qua ải, thắng map.

// ---------- HUD ----------
let survBannerTimeout = null;
function showSurvivorBanner(title, subtitle) {
    const banner = document.getElementById('survivor-banner');
    if (!banner) return;
    document.getElementById('survivor-banner-title').textContent = title;
    document.getElementById('survivor-banner-sub').textContent = subtitle || '';
    banner.classList.remove('hidden', 'survivor-banner-active');
    void banner.offsetWidth;
    banner.classList.add('survivor-banner-active');
    clearTimeout(survBannerTimeout);
    survBannerTimeout = setTimeout(() => banner.classList.add('hidden'), 1900);
}

function updateSurvivorHUD(force = false) {
    surv.hudTimer -= 1;
    if (!force && !surv.hudDirty && surv.hudTimer > 0) return;
    surv.hudTimer = 8;
    surv.hudDirty = false;
    const elapsed = Math.floor(surv.elapsed);
    document.getElementById('surv-wave').textContent = `${L('ẢI', 'WAVE')} ${Math.min(surv.wave, SURV_WAVES)}/${SURV_WAVES}`;
    document.getElementById('surv-wave-progress').textContent = surv.inBreak ? L('✅ Hoàn thành', '✅ Cleared') : `👾 ${surv.waveKilled}/${surv.waveTotal}`;
    document.getElementById('surv-kills').textContent = `☠️ ${surv.kills}`;
    document.getElementById('surv-gems').textContent = `💎 +${surv.gemsEarned}`;
    document.getElementById('surv-time').textContent = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
    document.getElementById('surv-level').textContent = `LV ${surv.level}`;
    document.getElementById('surv-exp-bar').style.width = `${Math.min(100, (surv.exp / surv.expNeed) * 100)}%`;
    document.getElementById('surv-items').textContent = `🎁 ${surv.itemKillCounter}/${SURV_ITEM_EVERY}`;
    updateSurvivorSkillColumn();
    const boss = surv.enemies.find(e => e.def.boss && !e.dying);
    const bossWrap = document.getElementById('surv-boss-wrap');
    bossWrap.classList.toggle('hidden', !boss);
    if (boss) {
        document.getElementById('surv-boss-name').textContent = `👑 ${boss.def.name}`;
        document.getElementById('surv-boss-hp-text').textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
        document.getElementById('surv-boss-bar').style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    }
    updateObjectiveHUD();
}

// ---------- vòng đời trận ----------
function disposeSurvivorWorld() {
    if (!surv.group && !surv.gfx) return;
    surv.active = false;
    surv.choosing = false;
    const levelUp = document.getElementById('survivor-levelup');
    if (levelUp) levelUp.classList.add('hidden');
    const banner = document.getElementById('survivor-banner');
    if (banner) banner.classList.add('hidden');
    surv.chunks.forEach(chunk => disposeSurvivorChunk(chunk.group));
    surv.chunks.clear();
    surv.enemies.forEach(survRemoveEnemyVisuals);
    surv.enemies.length = 0;
    surv.fx.forEach(survDisposeFxObject);
    surv.fx.length = 0;
    surv.projectiles.forEach(p => survDisposeFxObject({ obj: p.obj, ownGeo: Boolean(p.ownGeo), ownMat: true }));
    surv.projectiles.length = 0;
    surv.enemyShots.forEach(s => s.mesh.material.dispose());
    surv.enemyShots.length = 0;
    surv.tornados.forEach(t => survDisposeFxObject({ obj: t.obj, ownGeo: false, ownMat: true }));
    surv.tornados.length = 0;
    surv.waterOrbs.forEach(o => survDisposeFxObject({ obj: o.mesh, ownGeo: false, ownMat: true }));
    surv.waterOrbs.length = 0;
    surv.orbs.length = 0;
    surv.items.forEach(it => survDisposeFxObject({ obj: it.group, ownGeo: false, ownMat: true }));
    surv.items.length = 0;
    Object.keys(surv.buffVisuals).forEach(key => {
        if (surv.buffVisuals[key]) survDisposeFxObject({ obj: surv.buffVisuals[key], ownGeo: false, ownMat: true });
    });
    surv.buffVisuals = {};
    surv.buffs = {};
    surv.popups.forEach(p => { p.texture.dispose(); p.sprite.material.dispose(); });
    surv.popups.length = 0;
    if (surv.ground) {
        surv.ground.geometry.dispose();
        surv.ground.material.map.dispose();
        surv.ground.material.dispose();
        surv.ground = null;
    }
    if (surv.gfx) {
        const g = surv.gfx;
        Object.values(g.enemyGeo).forEach(geo => geo.dispose());
        [g.trunkGeo, g.crownGeo, g.pineGeo, g.bushGeo, g.rockGeo, g.flowerGeo, g.orbGeo, g.sphereGeo, g.coneGeo, g.ringGeo, g.cylGeo, g.boxGeo, g.barGeo, g.discGeo, g.armorPlateGeo].forEach(geo => geo.dispose());
        [g.enemyMat, g.plantMat, g.trunkMat, g.roadMat, g.roadEdgeMat, g.sandMat, g.waterMat, g.plankMat, g.railMat, g.barBgMat, g.barFillMat, g.playerHpMat, g.armorBarMat, g.armorPlateMat, ...g.orbMats].forEach(mt => mt.dispose());
        g.waterTex.dispose();
        Object.values(g.itemTex || {}).forEach(tex => tex.dispose());
        surv.gfx = null;
    }
    if (surv.group && surv.group.parent) surv.group.parent.remove(surv.group);
    surv.group = null;
    surv.playerBar = null;
    surv.armorRing = null;
    surv.lastChunkKey = '';
    dirLight.position.set(40, 85, 35);
    dirLight.target.position.set(0, 0, 0);
    dirLight.target.updateMatrixWorld();
    spaceBackdrop.group.position.set(0, 0, 0);
}

function startSurvivorGame(mapId) {
    clearWorld();
    surv.mapId = mapId === 'map2' ? 'map2' : 'map1';
    surv.cfg = SURVIVOR_LEVELS[surv.mapId];
    surv.gfx = createSurvivorGfx();
    surv.group = new THREE.Group();
    worldGroup.add(surv.group);
    surv.ground = createSurvivorGround();
    surv.group.add(surv.ground);
    if (!dirLight.target.parent) scene.add(dirLight.target);
    MAP_BOUNDS.halfSize = 60;

    surv.active = true;
    surv.skills = {};
    surv.skillTimers = {};
    surv.stats = {};
    surv.level = 1;
    surv.exp = 0;
    surv.expNeed = survExpNeed(1);
    surv.pendingLevelUps = 0;
    surv.choosing = false;
    surv.kills = 0;
    surv.gemsEarned = 0;
    surv.elapsed = 0;
    surv.atkTimer = 0.4;
    surv.hurtTimer = 0;
    surv.regenAcc = 0;
    surv.faceLockTimer = 0;
    surv.itemKillCounter = 0;
    surv.fireRingTick = 0;
    surv.buffs = {};
    surv.armor = 0;
    surv.lifeAcc = 0;
    surv.skillDmgTotal = {};
    surv.skillDmgWave = {};
    surv.zoom = 1;
    surv.skillCd = {};
    surv.skillIdle = {};
    surv.atkIdle = false;
    surv.atkTotal = 1;
    surv.armorRing = null;
    surv.playerBar = createSurvivorPlayerBar();
    surv.lastChunkKey = '';
    surv.hudDirty = true;

    state.pos.set(0, 0, 0);
    state.vel.set(0, 0, 0);
    state.isGrounded = true;
    state.rotationY = 0;
    state.hp = 100;
    state.maxHp = 100;
    updateSurvivorCameraExtents();
    updateSurvivorChunks(true);
    updateSurvivorFollowers();
    startSurvivorWave(1);
}

function updateSurvivorCameraExtents() {
    const aspect = perspectiveCamera.aspect || 1;
    const dist = survCameraDistance();
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(perspectiveCamera.fov / 2));
    surv.viewHalfW = Math.max(12, dist * tanHalf * aspect * 1.05);
    surv.viewHalfH = Math.max(14, dist * tanHalf * 1.35);
    surv.barScale = THREE.MathUtils.clamp((survCameraDistance() / 26) * 1.15, 1.15, 2.2);
}

function survCameraDistance() {
    const aspect = perspectiveCamera.aspect || 1;
    return (aspect < 0.8 ? 42 : aspect < 1.2 ? 34 : 26) * (surv.zoom || 1);
}

function updateSurvivorFollowers() {
    const px = state.pos.x;
    const pz = state.pos.z;
    if (surv.ground) {
        const snap = 10;
        surv.ground.position.set(Math.round(px / snap) * snap, 0, Math.round(pz / snap) * snap);
    }
    dirLight.position.set(px + 40, 85, pz + 35);
    dirLight.target.position.set(px, 0, pz);
    dirLight.target.updateMatrixWorld();
    spaceBackdrop.group.position.set(px, 0, pz);
}

function updateSurvivorPlayer(dt) {
    if (!surv.active || surv.choosing) return 0;
    const forwardInput = (state.keys.w ? 1 : 0) - (state.keys.s ? 1 : 0) - state.joyVec.y;
    const strafeInput = (state.keys.d ? 1 : 0) - (state.keys.a ? 1 : 0) + state.joyVec.x;
    let mx = strafeInput;
    let mz = -forwardInput;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }
    let speed = SURV_PLAYER_SPEED * (1 + 0.08 * (surv.stats.speed || 0)) * (surv.buffs.swift > 0 ? 1.5 : 1);
    if (survInRiver(state.pos.x, state.pos.z)) speed *= 0.7;
    const tvx = mx * speed;
    const tvz = mz * speed;
    state.vel.x = THREE.MathUtils.lerp(state.vel.x, tvx, Math.min(1, dt * 14));
    state.vel.z = THREE.MathUtils.lerp(state.vel.z, tvz, Math.min(1, dt * 14));
    state.pos.x += state.vel.x * dt;
    state.pos.z += state.vel.z * dt;
    state.pos.y = 0;
    state.isGrounded = true;
    const moving = Math.hypot(state.vel.x, state.vel.z);
    if (surv.faceLockTimer > 0) surv.faceLockTimer -= dt;
    if (moving > 0.6 && surv.faceLockTimer <= 0) {
        const target = Math.atan2(-state.vel.x, -state.vel.z);
        let diff = target - state.rotationY;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        state.rotationY += diff * Math.min(1, dt * 12);
    }
    player.root.position.set(state.pos.x, 0, state.pos.z);
    player.root.rotation.y = state.rotationY;
    if (player.root.scale.x > 1) player.root.scale.setScalar(Math.max(1, player.root.scale.x - dt * 0.8));
    return moving;
}

function updateSurvivorWorld(dt) {
    if (state.screen !== 'playing' || state.gameMode !== 'survivor' || !surv.active) return;
    updateSurvivorFollowers();
    updateSurvivorPlayerBar();
    updateSurvivorRings();
    updateSurvivorPopups(dt);
    if (surv.gfx) surv.gfx.waterTex.offset.x -= dt * 0.08;
    if (surv.choosing) return;
    if (state.matchEnded) {
        updateSurvivorFx(dt);
        return;
    }
    surv.elapsed += dt;
    if (surv.hurtTimer > 0) surv.hurtTimer -= dt;
    updateSurvivorCameraExtents();
    updateSurvivorChunks();
    const regen = 0.6 * (surv.stats.regen || 0);
    if (regen > 0 && state.hp < state.maxHp) {
        surv.regenAcc += regen * dt;
        if (surv.regenAcc >= 1) {
            const heal = Math.floor(surv.regenAcc);
            surv.regenAcc -= heal;
            state.hp = Math.min(state.maxHp, state.hp + heal);
            updateHealthHUD();
        }
    }
    updateSurvivorSpawning(dt);
    updateSurvivorEnemies(dt);
    if (state.matchEnded) return;
    updateSurvivorBasicAttack(dt);
    updateSurvivorSkills(dt);
    updateSurvivorProjectiles(dt);
    updateSurvivorEnemyShots(dt);
    updateSurvivorOrbs(dt);
    updateSurvivorItems(dt);
    updateSurvivorBuffs(dt);
    updateSurvivorArmorRing(dt);
    updateSurvivorFx(dt);
    if (state.matchEnded) return;

    if (!surv.inBreak && surv.waveSpawned >= surv.waveTotal && !surv.enemies.some(e => !e.dying && e.countsForWave)) {
        completeSurvivorWave();
    } else if (surv.inBreak) {
        surv.breakTimer -= dt;
        if (surv.breakTimer <= 0) startSurvivorWave(surv.wave + 1);
    }
    updateSurvivorHUD();
}

function completeSurvivorWave() {
    surv.inBreak = true;
    surv.breakTimer = 2.6;
    const base = surv.wave >= 11 ? 3 : surv.wave >= 6 ? 2 : 1;
    const gems = Math.min(3, base + surv.cfg.gemBonus + (Math.random() < 0.3 ? 1 : 0));
    surv.gemsEarned += gems;
    state.totalStarsAllTime += gems;
    saveManager.scheduleSave();
    const heal = Math.round(state.maxHp * 0.1);
    state.hp = Math.min(state.maxHp, state.hp + heal);
    updateHealthHUD();
    // Hút toàn bộ EXP còn rơi trên map về người chơi.
    surv.orbs.forEach(o => { o.magnet = true; });
    sound.playStarCollect();
    if (surv.wave >= SURV_WAVES) {
        completeSurvivorMap();
        return;
    }
    showSurvivorBanner(L(`ẢI ${surv.wave} HOÀN THÀNH`, `WAVE ${surv.wave} CLEARED`), `+${gems} 💎 • +${heal} HP`);
    updateSurvivorHUD(true);
}

function completeSurvivorMap() {
    if (state.matchEnded) return;
    state.matchEnded = true;
    hideSurvivorResultExtras();
    const bonus = surv.cfg.winGems;
    surv.gemsEarned += bonus;
    state.totalStarsAllTime += bonus;
    const wins = state.survivorWins[surv.mapId] || 0;
    state.survivorWins[surv.mapId] = wins + 1;
    saveManager.saveNow(true);
    updateMenuStatsUI();
    updateSurvivorHUD(true);
    const elapsed = Math.floor(surv.elapsed);
    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(elapsed % 60).padStart(2, '0');
    const unlockMsg = surv.mapId === 'map1' && wins === 0 ? ` ${L('Đã mở khóa Level 2', 'Unlocked Level 2')}: ${SURVIVOR_LEVELS.map2.name}!` : '';
    document.getElementById('result-emoji').textContent = '⚔️';
    document.getElementById('result-title').textContent = L('VƯỢT 15 ẢI!', 'ALL 15 WAVES CLEARED!');
    document.getElementById('result-title').className = 'text-2xl font-black text-amber-300 tracking-tight';
    document.getElementById('result-desc').textContent = L(`Hiệp khách đã chinh phục Level ${surv.cfg.level}: ${surv.cfg.name}. Thưởng thêm ${bonus} 💎.${unlockMsg}`, `The swordsman conquered Level ${surv.cfg.level}: ${surv.cfg.name}. Bonus ${bonus} 💎.${unlockMsg}`);
    document.getElementById('result-stats').textContent = L(`Thời gian: ${mins}:${secs} • Hạ ${surv.kills} quái • Cấp ${surv.level} • +${surv.gemsEarned} 💎 (Kho: ${state.totalStarsAllTime})`, `Time: ${mins}:${secs} • ${surv.kills} monsters defeated • Lv ${surv.level} • +${surv.gemsEarned} 💎 (Bank: ${state.totalStarsAllTime})`);
    renderSurvivorMatchDamage();
    beginResultPresentation('victory', 3000);
}
