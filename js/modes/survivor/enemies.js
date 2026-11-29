'use strict';
// Sinh tồn — quái và Boss: tạo model, sinh quái theo ải từ 4 hướng, AI di chuyển/bắn/tự nổ, chiêu Boss, nhận sát thương, rung lắc, thanh máu.

// ---------- quái ----------
function survEnemyStats(typeKey) {
    const t = SURV_ENEMY_TYPES[typeKey];
    const w = surv.wave - 1;
    const hpMul = surv.cfg.hpMul * (1 + 0.09 * w);
    const dmgMul = surv.cfg.dmgMul * (1 + 0.04 * w);
    return { hp: Math.round(t.hp * (t.boss ? surv.cfg.hpMul : hpMul)), dmg: t.dmg * dmgMul, speed: t.speed * surv.cfg.speedMul };
}

function survCreateEnemyMesh(typeKey) {
    const g = surv.gfx;
    const mat = g.enemyMat.clone();
    mat.emissive = new THREE.Color(typeKey === 'exploder' ? 0xff3b1f : 0xffffff);
    mat.emissiveIntensity = 0;
    const root = new THREE.Group();
    let body;
    const segments = [];
    if (typeKey === 'dragon' || typeKey === 'boss_dragon') {
        const isBoss = typeKey === 'boss_dragon';
        body = new THREE.Mesh(isBoss ? g.enemyGeo.bossDragonHead : g.enemyGeo.dragonHead, mat);
        body.castShadow = true;
        root.add(body);
        const count = isBoss ? 10 : 7;
        for (let i = 0; i < count; i++) {
            const seg = new THREE.Mesh(isBoss ? g.enemyGeo.bossDragonSeg : g.enemyGeo.dragonSeg, mat);
            const s = 1 - (i / count) * 0.6;
            seg.scale.setScalar(s);
            seg.castShadow = true;
            surv.group.add(seg);
            segments.push(seg);
        }
        if (isBoss) root.scale.setScalar(2.1);
    } else {
        body = new THREE.Mesh(g.enemyGeo[typeKey], mat);
        body.castShadow = true;
        root.add(body);
        if (typeKey === 'boss_tiger') root.scale.setScalar(2.3);
        if (typeKey === 'boss_demon') root.scale.setScalar(1.9);
    }
    return { root, body, mat, segments };
}

function survAddHpBar(enemy, width, height) {
    const g = surv.gfx;
    const bar = new THREE.Group();
    const bg = new THREE.Mesh(g.barGeo, g.barBgMat);
    bg.scale.set(width + 0.12, 0.28, 1);
    bg.renderOrder = 25;
    const fill = new THREE.Mesh(g.barGeo, g.barFillMat);
    fill.scale.set(width, 0.18, 1);
    fill.position.z = 0.01;
    fill.renderOrder = 26;
    bar.add(bg);
    bar.add(fill);
    bar.position.y = height;
    surv.group.add(bar);
    enemy.hpBar = { group: bar, fill, width, height };
}

function spawnSurvivorEnemy(typeKey, x, z, countsForWave = true) {
    const t = SURV_ENEMY_TYPES[typeKey];
    const stats = survEnemyStats(typeKey);
    const mesh = survCreateEnemyMesh(typeKey);
    const enemy = {
        type: typeKey,
        def: t,
        x, z,
        y: 0,
        hp: stats.hp,
        maxHp: stats.hp,
        dmg: stats.dmg,
        speed: stats.speed * (0.9 + Math.random() * 0.2),
        radius: t.radius * (t.boss ? 1 : 1),
        root: mesh.root,
        body: mesh.body,
        mat: mesh.mat,
        segments: mesh.segments,
        atkCd: 0.6,
        fireTimer: (t.fireCd || 3) * (0.4 + Math.random() * 0.6),
        slowTimer: 0,
        stunTimer: 0,
        burnTimer: 0,
        burnDps: 0,
        burnTick: 0,
        kbx: 0, kbz: 0,
        flash: 0,
        squash: 0,
        phase: Math.random() * 10,
        fuse: -1,
        dying: 0,
        countsForWave,
        orbHit: 0,
        hitBy: new Map(),
        bossState: 'chase',
        bossTimer: 2.5,
        bossDir: null,
        bossTravel: 0,
        volleyTimer: 2.8,
        spreadTimer: 1.8,
        summonTimer: 7,
        telegraph: null,
        facing: 0
    };
    enemy.root.position.set(x, 0, z);
    if (t.flying) {
        enemy.y = t.boss ? 5.2 : 3.4;
        enemy.segments.forEach((seg, i) => seg.position.set(x, enemy.y, z + (i + 1) * 0.8));
    }
    surv.group.add(enemy.root);
    survAddHpBar(enemy, t.boss ? 4.2 : t.radius > 1 ? 2.2 : t.flying ? 2.0 : 1.5, SURV_BAR_HEIGHT[typeKey] || 2.6);
    surv.enemies.push(enemy);
    if (countsForWave) surv.waveSpawned++;
    return enemy;
}

function survSpawnPoint(dirIndex = Math.floor(Math.random() * 4), spread = 0.45) {
    const base = [0, Math.PI / 2, Math.PI, -Math.PI / 2][dirIndex];
    const a = base + (Math.random() - 0.5) * 2 * spread;
    const rx = surv.viewHalfW + 5;
    const rz = surv.viewHalfH + 5;
    return { x: state.pos.x + Math.sin(a) * rx, z: state.pos.z - Math.cos(a) * rz };
}

function survPickEnemyType() {
    const w = surv.wave;
    const pool = [['walker', 5]];
    if (w >= 2) pool.push(['runner', 3]);
    if (w >= 3) pool.push(['archer', 2]);
    if (w >= 6) pool.push(['dragon', 0.9 + w * 0.05]);
    if (surv.cfg.extraTypes.includes('brute') && w >= 2) pool.push(['brute', 1 + w * 0.08]);
    if (surv.cfg.extraTypes.includes('exploder') && w >= 3) pool.push(['exploder', 1.6]);
    const total = pool.reduce((sum, [, wt]) => sum + wt, 0);
    let r = Math.random() * total;
    for (const [key, wt] of pool) {
        r -= wt;
        if (r <= 0) return key;
    }
    return 'walker';
}

function survWaveSize(wave) {
    const base = 12 + wave * 4 + (surv.cfg.level - 1) * 4;
    return SURV_BOSS_WAVES[wave] ? Math.round(base * 0.6) : base;
}

function startSurvivorWave(wave) {
    surv.wave = wave;
    surv.skillDmgWave = {};
    surv.waveTotal = survWaveSize(wave);
    surv.waveSpawned = 0;
    surv.waveKilled = 0;
    surv.spawnTimer = 0.8;
    surv.inBreak = false;
    surv.bossSpawnedThisWave = false;
    const bossKey = SURV_BOSS_WAVES[wave];
    showSurvivorBanner(bossKey ? `${L('ẢI', 'WAVE')} ${wave} • BOSS` : `${L('ẢI', 'WAVE')} ${wave}`, bossKey ? SURV_ENEMY_TYPES[bossKey].name : L(`${surv.waveTotal} quái từ tứ phương`, `${surv.waveTotal} monsters from every side`));
    if (bossKey) survSfx('warn', 0.2);
    updateSurvivorHUD(true);
}

function updateSurvivorSpawning(dt) {
    if (surv.inBreak) return;
    const bossKey = SURV_BOSS_WAVES[surv.wave];
    if (bossKey && !surv.bossSpawnedThisWave && surv.waveSpawned >= Math.floor(surv.waveTotal * 0.3)) {
        const p = survSpawnPoint();
        spawnSurvivorEnemy(bossKey, p.x, p.z, true);
        surv.waveTotal += 1;
        surv.bossSpawnedThisWave = true;
        showToast(L(`👑 ${SURV_ENEMY_TYPES[bossKey].name} xuất hiện!`, `👑 ${SURV_ENEMY_TYPES[bossKey].name} appears!`));
        survSfx('warn', 0.2);
    }
    if (surv.waveSpawned >= surv.waveTotal) return;
    const alive = surv.enemies.filter(e => !e.dying).length;
    if (alive >= SURV_MAX_ALIVE) return;
    surv.spawnTimer -= dt;
    if (surv.spawnTimer > 0) return;
    surv.spawnTimer = Math.max(0.35, 1.0 - surv.wave * 0.04);
    const remaining = surv.waveTotal - surv.waveSpawned - (bossKey && !surv.bossSpawnedThisWave ? 1 : 0);
    if (remaining <= 0) return;
    // Nhóm quái đi chung: cả bầy xuất hiện từ cùng 1 hướng.
    if (surv.wave >= 4 && Math.random() < 0.22 && remaining >= 5) {
        const count = Math.min(remaining, 5 + Math.floor(Math.random() * 4));
        const p = survSpawnPoint();
        const packType = surv.wave >= 8 && Math.random() < 0.4 ? 'runner' : 'walker';
        for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2;
            const r = 1.4 + (i % 3) * 0.9;
            spawnSurvivorEnemy(packType, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r);
        }
        return;
    }
    const burst = Math.min(remaining, 2 + Math.floor(Math.random() * Math.min(4, 1 + surv.wave / 3)));
    const dirIndex = Math.floor(Math.random() * 4);
    for (let i = 0; i < burst; i++) {
        const p = survSpawnPoint((dirIndex + i) % 4);
        spawnSurvivorEnemy(survPickEnemyType(), p.x, p.z);
    }
}

function survRemoveEnemyVisuals(enemy) {
    if (enemy.root.parent) enemy.root.parent.remove(enemy.root);
    enemy.segments.forEach(seg => seg.parent && seg.parent.remove(seg));
    if (enemy.hpBar && enemy.hpBar.group.parent) enemy.hpBar.group.parent.remove(enemy.hpBar.group);
    if (enemy.telegraph) {
        survDisposeFxObject({ obj: enemy.telegraph, ownGeo: false, ownMat: true });
        enemy.telegraph = null;
    }
    enemy.mat.dispose();
}

function survKillEnemy(enemy) {
    if (enemy.dying) return;
    enemy.dying = 0.28;
    surv.kills++;
    if (enemy.countsForWave) surv.waveKilled++;
    const t = enemy.def;
    survSpawnBurst(enemy.x, enemy.y + 1, enemy.z, t.boss ? 0xfacc15 : 0xf8fafc, t.boss ? 24 : 6, t.boss ? 10 : 5);
    if (enemy.telegraph) {
        survDisposeFxObject({ obj: enemy.telegraph, ownGeo: false, ownMat: true });
        enemy.telegraph = null;
    }
    survDropOrb(enemy.x, enemy.z, t.exp);
    if (t.boss) {
        for (let i = 0; i < 10; i++) survDropOrb(enemy.x + (Math.random() - 0.5) * 6, enemy.z + (Math.random() - 0.5) * 6, 3);
        survDropItem('heal20', enemy.x + 2, enemy.z);
        survDropItem(['iceBomb', 'fireBomb', 'thunderStorm'][Math.floor(Math.random() * 3)], enemy.x - 2, enemy.z);
        survSpawnRing(enemy.x, enemy.z, 10, 0xfacc15, 0.6);
        survSfx('boom', 0.1);
        showToast(L(`🏆 Đã hạ ${t.name}!`, `🏆 ${t.name} defeated!`));
    }
    survCountKillForItem(enemy.x, enemy.z);
    survSfx('kill', 0.08);
    if (enemy.def.explode) survExplode(enemy, false);
}

function survExplode(enemy, hurtPlayer) {
    const radius = 3.4;
    const ball = new THREE.Mesh(surv.gfx.sphereGeo, survGlowMat(0xf97316, 0.85));
    ball.position.set(enemy.x, 1, enemy.z);
    survAddFx(ball, 0.4, (fx, d, k) => {
        fx.obj.scale.setScalar(0.5 + radius * k);
        fx.obj.material.opacity = 0.85 * (1 - k);
    });
    survSpawnRing(enemy.x, enemy.z, radius, 0xfb923c, 0.4);
    survSfx('boom', 0.12);
    if (hurtPlayer && Math.hypot(state.pos.x - enemy.x, state.pos.z - enemy.z) < radius + 0.6) {
        survHurtPlayer(enemy.dmg, L('💥 Hỏa Dược Quỷ phát nổ!', '💥 A Powder Demon exploded!'));
    }
}

function survDamageEnemy(enemy, amount, opts = {}) {
    if (enemy.dying || enemy.hp <= 0) return 0;
    let dmg = opts.raw ? amount : amount * (1 + 0.12 * (surv.stats.dmg || 0)) * (surv.buffs.rage > 0 ? 1.6 : 1);
    let crit = false;
    if (!opts.noCrit && !opts.raw && Math.random() < 0.05 + 0.08 * (surv.stats.crit || 0)) {
        dmg *= 2;
        crit = true;
    }
    dmg = Math.max(1, Math.round(dmg));
    const dealt = Math.min(dmg, Math.max(0, enemy.hp));
    enemy.hp -= dmg;
    if (opts.src) survRecordSkillDamage(opts.src, dealt);
    enemy.shakeT = 0.24;
    enemy.shakeAmp = enemy.def.boss ? 0.34 : 0.14;
    if (!opts.raw && surv.stats.lifesteal) survLifesteal(dealt);
    enemy.flash = 0.08;
    enemy.squash = 0.18;
    if (opts.kb && !enemy.def.boss) {
        enemy.kbx += opts.kb.x;
        enemy.kbz += opts.kb.z;
    }
    if (opts.slow) enemy.slowTimer = Math.max(enemy.slowTimer, opts.slow);
    if (opts.stun && !enemy.def.boss) enemy.stunTimer = Math.max(enemy.stunTimer, opts.stun);
    if (opts.burn) {
        enemy.burnTimer = Math.max(enemy.burnTimer, opts.burn.time);
        enemy.burnDps = Math.max(enemy.burnDps, opts.burn.dps);
        enemy.burnSrc = opts.src || enemy.burnSrc;
    }
    if (!opts.silentPopup) {
        const color = opts.color || (crit ? '#facc15' : '#ffffff');
        survShowPopup(enemy.x, enemy.y + (enemy.def.boss ? 6 : 3), enemy.z, crit ? `${dmg}!` : `${dmg}`, color, crit);
    }
    if (!opts.noSound) survSfx('hit', 0.06);
    if (enemy.hp <= 0) survKillEnemy(enemy);
    return dmg;
}

function survHurtPlayer(amount, reason) {
    if (state.matchEnded || surv.hurtTimer > 0) return;
    if (surv.buffs.shield > 0) {
        surv.hurtTimer = 0.3;
        survShowPopup(state.pos.x, 4.4, state.pos.z, L('MIỄN', 'IMMUNE'), '#fbbf24', false);
        return;
    }
    const armor = state.survivorWeapon === 'sword' ? SURV_WEAPONS.sword.armor : 0;
    let dmg = Math.max(1, Math.round(amount * (1 - armor)));
    surv.hurtTimer = 0.15;
    if (surv.armor > 0) {
        const absorbed = Math.min(surv.armor, dmg);
        surv.armor -= absorbed;
        dmg -= absorbed;
        survShowPopup(state.pos.x, 4.8, state.pos.z, `🪖 ${Math.round(absorbed)}`, '#93c5fd', false);
        if (dmg <= 0) return;
    }
    survShowPopup(state.pos.x, 4.4, state.pos.z, `−${dmg}`, '#fb7185', true);
    const before = state.hp;
    applyPlayerDamage(dmg, null);
    if (state.hp < before) player.root.scale.setScalar(1.08);
    if (reason && state.hp > 0 && state.hp < state.maxHp * 0.35) showToast(reason);
}

function updateSurvivorBoss(enemy, dt, dx, dz, dist) {
    const t = enemy.def;
    const abilities = t.abilities || [];
    const pdx = dx / (dist || 1);
    const pdz = dz / (dist || 1);
    if (abilities.includes('volley')) {
        enemy.volleyTimer -= dt;
        if (enemy.volleyTimer <= 0) {
            enemy.volleyTimer = enemy.type === 'boss_demon' ? 4.2 : 3.4;
            const n = enemy.type === 'boss_demon' ? 16 : 12;
            const off = Math.random() * Math.PI;
            for (let i = 0; i < n; i++) {
                const a = off + (i / n) * Math.PI * 2;
                survSpawnEnemyShot(enemy, Math.cos(a), Math.sin(a), 8.5, enemy.dmg * 0.7, 0xf97316, 0.55);
            }
            survSfx('throw', 0.1);
        }
    }
    if (abilities.includes('spread')) {
        enemy.spreadTimer -= dt;
        if (enemy.spreadTimer <= 0) {
            enemy.spreadTimer = 2.4;
            const base = Math.atan2(pdz, pdx);
            for (let i = -2; i <= 2; i++) {
                const a = base + i * 0.2;
                survSpawnEnemyShot(enemy, Math.cos(a), Math.sin(a), 12, enemy.dmg * 0.6, 0xef4444, 0.5);
            }
        }
    }
    if (abilities.includes('summon')) {
        enemy.summonTimer -= dt;
        if (enemy.summonTimer <= 0) {
            enemy.summonTimer = 9;
            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * Math.PI * 2;
                const e = spawnSurvivorEnemy(Math.random() < 0.5 ? 'walker' : 'runner', enemy.x + Math.cos(a) * 4, enemy.z + Math.sin(a) * 4, false);
                e.hp = e.maxHp = Math.round(e.maxHp * 0.8);
            }
            survSpawnRing(enemy.x, enemy.z, 6, 0xa855f7, 0.5);
            showToast(L('👹 Ma Vương triệu hồi thuộc hạ!', '👹 The Demon King summons minions!'));
        }
    }
    if (abilities.includes('charge')) {
        if (enemy.bossState === 'chase') {
            enemy.bossTimer -= dt;
            if (enemy.bossTimer <= 0 && dist < 28) {
                enemy.bossState = 'telegraph';
                enemy.bossTimer = 0.95;
                enemy.bossDir = { x: pdx, z: pdz };
                const len = 24;
                const tele = new THREE.Mesh(surv.gfx.barGeo, new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.35, depthWrite: false }));
                tele.rotation.x = -Math.PI / 2;
                tele.rotation.z = Math.atan2(pdx, pdz) + Math.PI;
                tele.scale.set(enemy.radius * 2, len, 1);
                tele.position.set(enemy.x + pdx * len / 2, 0.12, enemy.z + pdz * len / 2);
                surv.group.add(tele);
                enemy.telegraph = tele;
                survSfx('warn', 0.2);
                return 'hold';
            }
        } else if (enemy.bossState === 'telegraph') {
            enemy.bossTimer -= dt;
            if (enemy.telegraph) enemy.telegraph.material.opacity = 0.25 + 0.25 * Math.abs(Math.sin(enemy.bossTimer * 18));
            if (enemy.bossTimer <= 0) {
                enemy.bossState = 'charging';
                enemy.bossTravel = 0;
                enemy.chargeHit = false;
                if (enemy.telegraph) {
                    survDisposeFxObject({ obj: enemy.telegraph, ownGeo: false, ownMat: true });
                    enemy.telegraph = null;
                }
            }
            return 'hold';
        } else if (enemy.bossState === 'charging') {
            const step = 30 * dt;
            enemy.x += enemy.bossDir.x * step;
            enemy.z += enemy.bossDir.z * step;
            enemy.bossTravel += step;
            enemy.facing = Math.atan2(-enemy.bossDir.x, -enemy.bossDir.z);
            if (!enemy.chargeHit && Math.hypot(state.pos.x - enemy.x, state.pos.z - enemy.z) < enemy.radius + 1) {
                enemy.chargeHit = true;
                survHurtPlayer(enemy.dmg * 1.4, L(`🐯 ${t.name} lao tới!`, `🐯 ${t.name} charges!`));
            }
            if (Math.random() < 0.5) survSpawnBurst(enemy.x, 0.4, enemy.z, 0xd6d3d1, 1, 3, 0.3);
            if (enemy.bossTravel >= 24) {
                enemy.bossState = 'chase';
                enemy.bossTimer = enemy.type === 'boss_demon' ? 5 : 3.8;
            }
            return 'hold';
        }
    }
    return null;
}

function survSpawnEnemyShot(enemy, dirX, dirZ, speed, dmg, color, size = 0.4) {
    const mesh = new THREE.Mesh(surv.gfx.sphereGeo, survGlowMat(color, 0.95));
    mesh.scale.setScalar(size);
    const y = enemy.def.flying ? enemy.y : 1.4 * (enemy.def.boss ? 2 : 1);
    mesh.position.set(enemy.x, y, enemy.z);
    surv.group.add(mesh);
    surv.enemyShots.push({ mesh, vx: dirX * speed, vz: dirZ * speed, dmg, life: 4, size });
}

function updateSurvivorEnemies(dt) {
    const px = state.pos.x;
    const pz = state.pos.z;
    const list = surv.enemies;
    const time = surv.elapsed;
    for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i];
        if (e.dying) {
            e.dying -= dt;
            const s = Math.max(0.01, e.dying / 0.28);
            e.root.scale.setScalar((e.def.boss ? (e.type === 'boss_tiger' ? 2.3 : e.type === 'boss_demon' ? 1.9 : 2.1) : 1) * s);
            e.root.position.y = e.y + (1 - s) * 0.8;
            e.segments.forEach(seg => seg.scale.multiplyScalar(0.9));
            if (e.dying <= 0) {
                survRemoveEnemyVisuals(e);
                list.splice(i, 1);
            }
            continue;
        }
        if (e.flash > 0) e.flash -= dt;
        if (e.shakeT > 0) e.shakeT -= dt;
        e.mat.emissiveIntensity = e.flash > 0 ? 0.25 : (e.fuse >= 0 ? (Math.sin(time * 30) > 0 ? 0.6 : 0) : 0);
        if (e.atkCd > 0) e.atkCd -= dt;
        if (e.slowTimer > 0) e.slowTimer -= dt;
        if (e.burnTimer > 0) {
            e.burnTimer -= dt;
            e.burnTick -= dt;
            if (e.burnTick <= 0) {
                e.burnTick = 0.5;
                survDamageEnemy(e, e.burnDps * 0.5, { noCrit: true, color: '#fb923c', noSound: true, src: e.burnSrc });
                if (e.dying) continue;
                survSpawnBurst(e.x, e.y + 1.2, e.z, 0xf97316, 2, 2, 0.16);
            }
        }
        let dx = px - e.x;
        let dz = pz - e.z;
        let dist = Math.hypot(dx, dz);
        // Quái tụt lại quá xa thì vòng lên phía trước người chơi để ải không bị kẹt.
        if (dist > Math.max(surv.viewHalfW, surv.viewHalfH) + 30) {
            const p = survSpawnPoint();
            e.x = p.x;
            e.z = p.z;
            dx = px - e.x;
            dz = pz - e.z;
            dist = Math.hypot(dx, dz);
        }
        const nx = dx / (dist || 1);
        const nz = dz / (dist || 1);
        let mx = 0;
        let mz = 0;
        let hold = null;
        if (e.def.boss) hold = updateSurvivorBoss(e, dt, dx, dz, dist);
        if (e.stunTimer > 0) {
            e.stunTimer -= dt;
        } else if (!hold) {
            if (e.def.ranged) {
                if (dist > e.def.keepDist + 1.5) { mx = nx; mz = nz; }
                else if (dist < e.def.keepDist - 2.5) { mx = -nx; mz = -nz; }
                else { mx = -nz * 0.6; mz = nx * 0.6; }
                e.fireTimer -= dt;
                if (e.fireTimer <= 0 && dist < e.def.keepDist + 7) {
                    e.fireTimer = e.def.fireCd * (0.8 + Math.random() * 0.4);
                    survSpawnEnemyShot(e, nx, nz, e.def.projSpeed, e.dmg, e.type === 'dragon' ? 0xf97316 : 0xc084fc, e.type === 'dragon' ? 0.5 : 0.32);
                }
            } else {
                mx = nx;
                mz = nz;
            }
            if (e.type === 'dragon') {
                const wobble = Math.sin(time * 2.2 + e.phase) * 0.7;
                mx += -nz * wobble;
                mz += nx * wobble;
            }
            if (e.def.explode) {
                if (e.fuse < 0 && dist < 2.6) e.fuse = 0.65;
                if (e.fuse >= 0) {
                    mx *= 0.2;
                    mz *= 0.2;
                    e.fuse -= dt;
                    if (e.fuse <= 0) {
                        e.hp = 0;
                        e.dying = 0.2;
                        surv.kills++;
                        if (e.countsForWave) surv.waveKilled++;
                        survCountKillForItem(e.x, e.z);
                        survExplode(e, true);
                        continue;
                    }
                }
            }
        }
        let speed = e.speed * (e.slowTimer > 0 ? 0.45 : 1);
        if (!e.def.flying && survInRiver(e.x, e.z)) speed *= 0.6;
        const ml = Math.hypot(mx, mz);
        if (ml > 0.001) {
            e.x += (mx / ml) * speed * dt * Math.min(1, ml);
            e.z += (mz / ml) * speed * dt * Math.min(1, ml);
            if (!hold) e.facing = Math.atan2(-nx, -nz);
        }
        e.x += e.kbx * dt;
        e.z += e.kbz * dt;
        const kbDecay = Math.exp(-dt * 7);
        e.kbx *= kbDecay;
        e.kbz *= kbDecay;
        // Tách quái chồng nhau.
        if (!e.def.flying) {
            for (let j = i - 1; j >= 0; j--) {
                const o = list[j];
                if (o.dying || o.def.flying) continue;
                const ox = e.x - o.x;
                const oz = e.z - o.z;
                const minD = e.radius + o.radius;
                const d2 = ox * ox + oz * oz;
                if (d2 < minD * minD && d2 > 0.0001) {
                    const d = Math.sqrt(d2);
                    const push = (minD - d) * 0.5;
                    const wa = o.def.boss ? 1 : e.def.boss ? 0 : 0.5;
                    e.x += (ox / d) * push * wa * 2;
                    e.z += (oz / d) * push * wa * 2;
                    o.x -= (ox / d) * push * (1 - wa) * 2;
                    o.z -= (oz / d) * push * (1 - wa) * 2;
                }
            }
        }
        // Đánh cận chiến khi chạm người chơi.
        const reach = e.radius + 0.9;
        if (!e.def.explode && dist < reach && e.atkCd <= 0 && e.stunTimer <= 0) {
            e.atkCd = e.def.boss ? 1.0 : 0.9;
            survHurtPlayer(e.dmg, L(`⚠️ ${e.def.name} tấn công!`, `⚠️ ${e.def.name} attacks!`));
        }
        // Hoạt ảnh.
        if (e.squash > 0) e.squash -= dt;
        const sq = e.squash > 0 ? 1 + e.squash * 1.4 : 1;
        const jit = e.shakeT > 0 ? Math.sin(time * 75 + e.phase) * e.shakeAmp * (e.shakeT / 0.24) : 0;
        const baseScale = e.def.boss ? (e.type === 'boss_tiger' ? 2.3 : e.type === 'boss_demon' ? 1.9 : 2.1) : 1;
        if (e.def.flying) {
            const fy = e.y + Math.sin(time * 2.5 + e.phase) * 0.35;
            e.root.position.set(e.x + jit, fy, e.z + jit * 0.6);
            e.root.rotation.set(0, e.facing, 0);
            e.root.scale.setScalar(baseScale * sq);
            let prevX = e.x;
            let prevY = fy;
            let prevZ = e.z;
            const spacing = (e.def.boss ? 1.5 : 0.78);
            e.segments.forEach((seg, si) => {
                const sx = seg.position.x - prevX;
                const sy = seg.position.y - prevY;
                const sz = seg.position.z - prevZ;
                const sl = Math.hypot(sx, sy, sz) || 1;
                const tx = prevX + (sx / sl) * spacing;
                const tz = prevZ + (sz / sl) * spacing;
                const ty = e.y + Math.sin(time * 3 - si * 0.6 + e.phase) * 0.45 * baseScale;
                seg.position.set(tx, ty, tz);
                seg.lookAt(prevX, prevY, prevZ);
                seg.scale.setScalar(baseScale * (1 - (si / e.segments.length) * 0.6));
                prevX = tx; prevY = ty; prevZ = tz;
            });
        } else {
            const moving = ml > 0.001 && e.stunTimer <= 0;
            const hop = moving ? Math.abs(Math.sin(time * (e.type === 'runner' ? 14 : 9) + e.phase)) * (e.type === 'runner' ? 0.25 : 0.18) : 0;
            e.root.position.set(e.x + jit, hop * baseScale, e.z + jit * 0.6);
            e.root.rotation.set(0, e.facing, moving ? Math.sin(time * 9 + e.phase) * 0.08 : 0);
            const fuseScale = e.fuse >= 0 ? 1 + (0.65 - e.fuse) * 0.6 : 1;
            e.root.scale.set(baseScale * sq * fuseScale, baseScale * (2 - sq) * fuseScale, baseScale * sq * fuseScale);
        }
        if (e.hpBar) {
            const ratio = Math.max(0, e.hp / e.maxHp);
            e.hpBar.group.visible = true;
            e.hpBar.group.position.set(e.x, (e.def.flying ? e.root.position.y + 1.4 : e.hpBar.height), e.z);
            e.hpBar.group.quaternion.copy(camera.quaternion);
            e.hpBar.group.scale.setScalar(surv.barScale || 1);
            e.hpBar.fill.scale.x = e.hpBar.width * ratio;
            e.hpBar.fill.position.x = -(e.hpBar.width * (1 - ratio)) / 2;
        }
    }
}

function updateSurvivorEnemyShots(dt) {
    for (let i = surv.enemyShots.length - 1; i >= 0; i--) {
        const s = surv.enemyShots[i];
        s.life -= dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.z += s.vz * dt;
        if (s.mesh.position.y > 1.5) s.mesh.position.y = Math.max(1.5, s.mesh.position.y - dt * 4);
        const d = Math.hypot(s.mesh.position.x - state.pos.x, s.mesh.position.z - state.pos.z);
        let remove = s.life <= 0;
        if (!remove && d < 0.9 + s.size) {
            survHurtPlayer(s.dmg, L('🏹 Trúng đạn tầm xa!', '🏹 Hit by a ranged shot!'));
            survSpawnBurst(s.mesh.position.x, 1.5, s.mesh.position.z, 0xf97316, 4, 3);
            remove = true;
        }
        if (remove) {
            surv.group.remove(s.mesh);
            s.mesh.material.dispose();
            surv.enemyShots.splice(i, 1);
        }
    }
}
