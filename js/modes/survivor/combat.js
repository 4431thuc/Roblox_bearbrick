'use strict';
// Sinh tồn — đánh thường (thương/cung/kiếm), đạn của người chơi, 6 chiêu (lửa, băng, gió, nước, sét, đất) và vòng lặp ra chiêu.

// ---------- đánh thường ----------
function survFindTargets(count, maxDist) {
    const px = state.pos.x;
    const pz = state.pos.z;
    const max2 = maxDist * maxDist;
    const found = [];
    surv.enemies.forEach(e => {
        if (e.dying) return;
        const d2 = (e.x - px) ** 2 + (e.z - pz) ** 2;
        if (d2 <= max2) found.push({ e, d2 });
    });
    found.sort((a, b) => a.d2 - b.d2);
    return found.slice(0, count).map(f => f.e);
}

function survBasicDamage() {
    return SURV_WEAPONS[state.survivorWeapon].dmg * (1 + 0.25 * (surv.stats.atk_dmg || 0));
}

function updateSurvivorBasicAttack(dt) {
    surv.atkTimer -= dt;
    if (surv.atkTimer > 0) return;
    const weapon = SURV_WEAPONS[state.survivorWeapon];
    const rangeMul = 1 + 0.15 * (surv.stats.atk_range || 0);
    const extra = surv.stats.atk_extra || 0;
    const range = weapon.range * rangeMul;
    const acquire = state.survivorWeapon === 'sword' ? range + 1.2 : range + 0.6;
    const targets = survFindTargets(1 + (state.survivorWeapon === 'sword' ? 0 : extra), acquire);
    if (!targets.length) {
        surv.atkTimer = 0.05;
        surv.atkIdle = true;
        return;
    }
    surv.atkIdle = false;
    surv.atkTotal = surv.atkTimer = weapon.interval / (1 + 0.12 * (surv.stats.atkspd || 0)) / (surv.buffs.frenzy > 0 ? 2 : 1);
    const primary = targets[0];
    const pdx = primary.x - state.pos.x;
    const pdz = primary.z - state.pos.z;
    state.rotationY = Math.atan2(-pdx, -pdz);
    surv.faceLockTimer = 0.4;
    player.triggerMeleeAttack();
    const dmg = survBasicDamage();
    if (state.survivorWeapon === 'spear') {
        targets.forEach((t, idx) => survSpearThrust(t, range, idx === 0 ? dmg : dmg * 0.8, idx > 0));
        survSfx('throw', 0.08);
    } else if (state.survivorWeapon === 'bow') {
        targets.forEach(t => survFireArrow(t, dmg, range));
        survSfx('shoot', 0.08);
    } else {
        survSwordSlash(primary, range, dmg);
        const waveTargets = survFindTargets(extra, 16);
        for (let i = 0; i < extra; i++) {
            const t = waveTargets[i] || primary;
            survSwordWave(t, dmg * 0.7);
        }
        survSfx('throw', 0.08);
    }
}

function survSpearThrust(target, length, dmg, phantom) {
    const ox = state.pos.x;
    const oz = state.pos.z;
    let dx = target.x - ox;
    let dz = target.z - oz;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    surv.enemies.forEach(e => {
        if (e.dying) return;
        const rx = e.x - ox;
        const rz = e.z - oz;
        const along = rx * dx + rz * dz;
        const perp = Math.abs(rx * dz - rz * dx);
        if (along > -0.6 && along < length + e.radius && perp < 0.95 + e.radius * 0.8) {
            survDamageEnemy(e, dmg, { src: 'weapon', kb: { x: dx * 4, z: dz * 4 } });
        }
    });
    // Hiệu ứng: vệt thương phát sáng + tia sét băng.
    const streak = new THREE.Mesh(surv.gfx.coneGeo, survGlowMat(phantom ? 0xa5b4fc : 0x67e8f9, 0.75));
    streak.scale.set(0.5, length, 0.5);
    streak.position.set(ox + dx * length / 2, 2.0, oz + dz * length / 2);
    streak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, 0, dz));
    survAddFx(streak, 0.22, (fx, d, k) => {
        fx.obj.material.opacity = 0.75 * (1 - k);
        const w = 0.5 * (1 - k * 0.6);
        fx.obj.scale.x = w;
        fx.obj.scale.z = w;
    });
    const from = new THREE.Vector3(ox + dx * 1.2, 2.0, oz + dz * 1.2);
    const to = new THREE.Vector3(ox + dx * length, 2.0, oz + dz * length);
    const bolt = survMakeBolt(from, to, 0xcffafe, 0.05, 6, 0.8);
    survAddFx(bolt, 0.16, (fx, d, k) => {
        fx.obj.children.forEach(c => { c.material.opacity = 1 - k; });
    });
}

function survFireArrow(target, dmg, range) {
    const ox = state.pos.x;
    const oz = state.pos.z;
    let dx = target.x - ox;
    let dz = target.z - oz;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    const group = new THREE.Group();
    const shaft = new THREE.Mesh(surv.gfx.boxGeo, new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
    shaft.scale.set(0.08, 0.08, 1.3);
    group.add(shaft);
    const glow = new THREE.Mesh(surv.gfx.boxGeo, survGlowMat(0x67e8f9, 0.6));
    glow.scale.set(0.22, 0.22, 1.9);
    glow.position.z = 0.3;
    group.add(glow);
    group.position.set(ox + dx, 2.1, oz + dz);
    group.rotation.y = Math.atan2(dx, dz);
    surv.group.add(group);
    surv.projectiles.push({ kind: 'arrow', obj: group, x: ox + dx, z: oz + dz, vx: dx * 38, vz: dz * 38, dist: range * 1.25, dmg, src: 'weapon', hit: new Set(), pierce: 0, radius: 0.5 });
}

function survSwordSlash(target, range, dmg) {
    const ox = state.pos.x;
    const oz = state.pos.z;
    const dir = Math.atan2(target.z - oz, target.x - ox);
    const halfArc = 1.3;
    surv.enemies.forEach(e => {
        if (e.dying) return;
        const rx = e.x - ox;
        const rz = e.z - oz;
        const d = Math.hypot(rx, rz);
        if (d > range + e.radius) return;
        let diff = Math.atan2(rz, rx) - dir;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        if (Math.abs(diff) <= halfArc || d < 1.2 + e.radius) {
            survDamageEnemy(e, dmg, { src: 'weapon', kb: { x: (rx / (d || 1)) * 6, z: (rz / (d || 1)) * 6 } });
        }
    });
    const arc = new THREE.Mesh(
        new THREE.RingGeometry(range * 0.45, range, 28, 1, -halfArc, halfArc * 2),
        survGlowMat(0xfef9c3, 0.8)
    );
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.z = -dir;
    arc.position.set(ox, 1.4, oz);
    survAddFx(arc, 0.22, (fx, d, k) => {
        fx.obj.material.opacity = 0.8 * (1 - k);
        fx.obj.scale.setScalar(0.85 + k * 0.25);
    }, { ownGeo: true });
}

function survSwordWave(target, dmg) {
    const ox = state.pos.x;
    const oz = state.pos.z;
    let dx = target.x - ox;
    let dz = target.z - oz;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    const wave = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.6, 20, 1, -1.0, 2.0), survGlowMat(0x93c5fd, 0.85));
    wave.rotation.x = -Math.PI / 2;
    wave.rotation.z = -Math.atan2(dz, dx);
    wave.position.set(ox, 1.3, oz);
    surv.group.add(wave);
    surv.projectiles.push({ kind: 'wave', obj: wave, x: ox, z: oz, vx: dx * 20, vz: dz * 20, dist: 14, dmg, src: 'weapon', hit: new Set(), pierce: 99, radius: 1.5, ownGeo: true });
}

function updateSurvivorProjectiles(dt) {
    for (let i = surv.projectiles.length - 1; i >= 0; i--) {
        const p = surv.projectiles[i];
        const step = Math.hypot(p.vx, p.vz) * dt;
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.dist -= step;
        p.obj.position.x = p.x;
        p.obj.position.z = p.z;
        let done = p.dist <= 0;
        if (!done) {
            for (const e of surv.enemies) {
                if (e.dying || p.hit.has(e)) continue;
                if (Math.hypot(e.x - p.x, e.z - p.z) < e.radius + p.radius) {
                    p.hit.add(e);
                    const l = Math.hypot(p.vx, p.vz) || 1;
                    survDamageEnemy(e, p.dmg, { src: p.src, kb: { x: (p.vx / l) * 3, z: (p.vz / l) * 3 } });
                    if (p.kind === 'arrow') survSpawnBurst(p.x, 2, p.z, 0x67e8f9, 3, 3, 0.12);
                    if (p.hit.size > p.pierce) { done = true; break; }
                }
            }
        }
        if (p.kind === 'wave') p.obj.material.opacity = 0.85 * Math.min(1, p.dist / 5);
        if (done) {
            survDisposeFxObject({ obj: p.obj, ownGeo: Boolean(p.ownGeo), ownMat: true });
            surv.projectiles.splice(i, 1);
        }
    }
}

// ---------- chiêu thức ----------
function survSkillArea() { return 1 + 0.15 * (surv.stats.area || 0); }
function survSkillProj() { return surv.stats.proj || 0; }
function survSkillCd(base) { return base * (1 - 0.08 * (surv.stats.cdr || 0)); }

function survRandomTargets(count, maxDist) {
    const near = survFindTargets(30, maxDist);
    const out = [];
    while (out.length < count && near.length) {
        const idx = Math.floor(Math.random() * Math.min(near.length, 12));
        out.push(near.splice(idx, 1)[0]);
    }
    return out;
}

function castSurvivorFire(lv) {
    const count = 1 + Math.floor(lv / 2) + survSkillProj();
    const targets = survRandomTargets(count, 20);
    if (!targets.length) return false;
    const radius = (2.3 + 0.2 * lv) * survSkillArea();
    const dmg = 16 + 8 * lv;
    targets.forEach((t, idx) => {
        const start = new THREE.Vector3(state.pos.x, 3, state.pos.z);
        const end = new THREE.Vector3(t.x, 0.4, t.z);
        const ball = new THREE.Mesh(surv.gfx.sphereGeo, survGlowMat(0xfb923c, 0.95));
        ball.scale.setScalar(0.55);
        const core = new THREE.Mesh(surv.gfx.sphereGeo, new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        core.scale.setScalar(0.55);
        ball.add(core);
        ball.position.copy(start);
        const delay = idx * 0.08;
        survAddFx(ball, 0.55 + delay, (fx, d, k) => {
            const tt = Math.max(0, (fx.t - delay) / 0.55);
            fx.obj.position.lerpVectors(start, end, tt);
            fx.obj.position.y += Math.sin(tt * Math.PI) * 4;
            if (Math.random() < 0.6) survSpawnBurst(fx.obj.position.x, fx.obj.position.y, fx.obj.position.z, 0xf97316, 1, 1.5, 0.2);
            if (k >= 1 && !fx.data.exploded) {
                fx.data.exploded = true;
                survFireExplosion(end.x, end.z, radius, dmg, lv);
            }
        });
    });
    survSfx('throw', 0.1);
    return true;
}

function survFireExplosion(x, z, radius, dmg, lv) {
    const ball = new THREE.Mesh(surv.gfx.sphereGeo, survGlowMat(0xf97316, 0.8));
    ball.position.set(x, 0.6, z);
    survAddFx(ball, 0.35, (fx, d, k) => {
        fx.obj.scale.set(radius * (0.3 + k * 0.8), radius * 0.6 * (1 - k * 0.4), radius * (0.3 + k * 0.8));
        fx.obj.material.opacity = 0.8 * (1 - k);
    });
    survSpawnRing(x, z, radius, 0xfde047, 0.35);
    survSpawnBurst(x, 0.8, z, 0xfb923c, 8, 6, 0.25);
    const burnDecal = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.8, 20), new THREE.MeshBasicMaterial({ color: 0x7c2d12, transparent: true, opacity: 0.55, depthWrite: false }));
    burnDecal.rotation.x = -Math.PI / 2;
    burnDecal.position.set(x, 0.09, z);
    survAddFx(burnDecal, 1.6, (fx, d, k) => { fx.obj.material.opacity = 0.55 * (1 - k); }, { ownGeo: true });
    surv.enemies.forEach(e => {
        if (e.dying) return;
        if (Math.hypot(e.x - x, e.z - z) < radius + e.radius * 0.6) {
            survDamageEnemy(e, dmg, { color: '#fdba74', src: 'fire', burn: { time: 2.5, dps: 3 + 1.5 * lv }, noSound: true });
        }
    });
    survSfx('boom', 0.15);
}

function castSurvivorIce(lv) {
    const maxR = (5 + 0.8 * lv) * survSkillArea();
    if (!survFindTargets(1, maxR + 1.5).length) return false;
    const dmg = 12 + 6 * lv;
    const ox = state.pos.x;
    const oz = state.pos.z;
    const hit = new Set();
    const ring = new THREE.Mesh(surv.gfx.ringGeo, survGlowMat(0x7dd3fc, 0.95));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(ox, 0.5, oz);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.35, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(ox, 0.1, oz);
    survAddFx(disc, 0.6, (fx, d, k) => {
        fx.obj.scale.setScalar(Math.max(0.1, maxR * Math.min(1, k * 1.25)));
        fx.obj.material.opacity = 0.35 * (1 - k);
    }, { ownGeo: true });
    survAddFx(ring, 0.5, (fx, d, k) => {
        const r = Math.max(0.2, maxR * k);
        fx.obj.scale.set(r, r, 3);
        fx.obj.material.opacity = 0.95 * (1 - k * 0.7);
        surv.enemies.forEach(e => {
            if (e.dying || hit.has(e)) return;
            if (Math.hypot(e.x - ox, e.z - oz) <= r + e.radius) {
                hit.add(e);
                survDamageEnemy(e, dmg, { color: '#bae6fd', src: 'ice', slow: 2.5, stun: lv >= 4 ? 0.6 : 0, noSound: true });
                survIceShard(e.x, e.z);
            }
        });
    });
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        survIceShard(ox + Math.cos(a) * maxR * 0.7, oz + Math.sin(a) * maxR * 0.7);
    }
    survSfx('zap', 0.12);
    return true;
}

function survIceShard(x, z) {
    const shard = new THREE.Mesh(surv.gfx.coneGeo, new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.8, transparent: true, opacity: 0.9, roughness: 0.1 }));
    shard.position.set(x, 0, z);
    shard.rotation.set((Math.random() - 0.5) * 0.6, Math.random() * 6, (Math.random() - 0.5) * 0.6);
    survAddFx(shard, 0.7, (fx, d, k) => {
        const grow = k < 0.2 ? k / 0.2 : 1;
        fx.obj.scale.set(0.8, 1.6 * grow, 0.8);
        fx.obj.position.y = 0.8 * grow - (k > 0.6 ? (k - 0.6) * 3 : 0);
        fx.obj.material.opacity = k > 0.6 ? 0.9 * (1 - (k - 0.6) / 0.4) : 0.9;
    });
}

function castSurvivorWind(lv) {
    const count = 1 + Math.floor((lv - 1) / 2) + survSkillProj();
    const radius = 1.9 * survSkillArea();
    const targets = survRandomTargets(count, 18);
    if (!targets.length) return false;
    for (let i = 0; i < count; i++) {
        let dirA;
        if (targets[i]) dirA = Math.atan2(targets[i].z - state.pos.z, targets[i].x - state.pos.x);
        else dirA = Math.random() * Math.PI * 2;
        const group = new THREE.Group();
        for (let l = 0; l < 4; l++) {
            const cone = new THREE.Mesh(surv.gfx.cylGeo, survGlowMat(l % 2 ? 0xe0f2fe : 0x99f6e4, 0.35));
            const r = radius * (0.35 + l * 0.22);
            cone.scale.set(r, 0.9, r);
            cone.position.y = 0.5 + l * 0.85;
            group.add(cone);
        }
        group.position.set(state.pos.x, 0, state.pos.z);
        surv.group.add(group);
        surv.tornados.push({
            obj: group, x: state.pos.x, z: state.pos.z,
            vx: Math.cos(dirA) * 6.5, vz: Math.sin(dirA) * 6.5,
            life: 3 + 0.3 * lv, tick: 0, radius, dmg: 6 + 3 * lv, wobble: Math.random() * 6
        });
    }
    survSfx('throw', 0.1);
    return true;
}

function updateSurvivorTornados(dt) {
    for (let i = surv.tornados.length - 1; i >= 0; i--) {
        const t = surv.tornados[i];
        t.life -= dt;
        t.wobble += dt * 2;
        t.x += (t.vx + Math.cos(t.wobble) * 2) * dt;
        t.z += (t.vz + Math.sin(t.wobble) * 2) * dt;
        t.obj.position.set(t.x, 0, t.z);
        t.obj.children.forEach((c, idx) => {
            c.rotation.y += dt * (8 + idx * 3);
            c.position.x = Math.sin(surv.elapsed * 6 + idx) * 0.15;
            c.material.opacity = 0.35 * Math.min(1, t.life * 2);
        });
        t.tick -= dt;
        surv.enemies.forEach(e => {
            if (e.dying) return;
            const dx = t.x - e.x;
            const dz = t.z - e.z;
            const d = Math.hypot(dx, dz);
            if (d < t.radius * 2.2 && !e.def.boss) {
                // hút nhẹ quái vào tâm lốc
                e.x += (dx / (d || 1)) * dt * 3;
                e.z += (dz / (d || 1)) * dt * 3;
            }
            if (t.tick <= 0 && d < t.radius + e.radius) {
                survDamageEnemy(e, t.dmg, { color: '#e2e8f0', src: 'wind', noSound: true, noCrit: false });
            }
        });
        if (t.tick <= 0) t.tick = 0.35;
        if (t.life <= 0) {
            survDisposeFxObject({ obj: t.obj, ownGeo: false, ownMat: true });
            surv.tornados.splice(i, 1);
        }
    }
}

function syncSurvivorWaterOrbs() {
    const lv = surv.skills.water || 0;
    const want = lv ? Math.min(8, 1 + lv + survSkillProj()) : 0;
    while (surv.waterOrbs.length < want) {
        const mesh = new THREE.Mesh(surv.gfx.sphereGeo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.88 }));
        const shell = new THREE.Mesh(surv.gfx.sphereGeo, survGlowMat(0xbae6fd, 0.3));
        shell.scale.setScalar(1.35);
        mesh.add(shell);
        surv.group.add(mesh);
        surv.waterOrbs.push({ mesh });
    }
    while (surv.waterOrbs.length > want) {
        const o = surv.waterOrbs.pop();
        survDisposeFxObject({ obj: o.mesh, ownGeo: false, ownMat: true });
    }
}

function updateSurvivorWaterOrbs(dt) {
    const lv = surv.skills.water || 0;
    if (!lv) return;
    const n = surv.waterOrbs.length;
    const radius = (2.9 + 0.15 * lv) * survSkillArea();
    const size = 0.5 * Math.sqrt(survSkillArea());
    const speed = 2.4 + 0.2 * lv;
    const dmg = 9 + 5 * lv;
    const now = surv.elapsed;
    surv.waterOrbs.forEach((o, idx) => {
        const a = now * speed + (idx / n) * Math.PI * 2;
        const x = state.pos.x + Math.cos(a) * radius;
        const z = state.pos.z + Math.sin(a) * radius;
        o.mesh.position.set(x, 1.6 + Math.sin(now * 4 + idx) * 0.25, z);
        o.mesh.scale.setScalar(size);
        surv.enemies.forEach(e => {
            if (e.dying) return;
            const dx = e.x - x;
            const dz = e.z - z;
            const d = Math.hypot(dx, dz);
            if (d < size + e.radius) {
                const last = e.hitBy.get('water') || -10;
                if (now - last >= 0.45) {
                    e.hitBy.set('water', now);
                    survDamageEnemy(e, dmg, { color: '#7dd3fc', src: 'water', kb: { x: (dx / (d || 1)) * 7, z: (dz / (d || 1)) * 7 }, noSound: true });
                    survSpawnBurst(x, 1.5, z, 0x7dd3fc, 3, 3, 0.14);
                }
            }
        });
    });
}

function castSurvivorThunder(lv) {
    const count = 2 + Math.floor(lv / 2) + survSkillProj();
    const targets = survRandomTargets(count, 22);
    if (!targets.length) return false;
    const radius = 1.7 * survSkillArea();
    const dmg = 20 + 9 * lv;
    targets.forEach((t, idx) => {
        setTimeout(() => {
            if (!surv.active || state.matchEnded) return;
            survLightningStrike(t.x, t.z, radius, dmg);
            if (lv >= 3) {
                const next = surv.enemies.find(e => !e.dying && e !== t && Math.hypot(e.x - t.x, e.z - t.z) < 6);
                if (next) {
                    const chain = survMakeBolt(new THREE.Vector3(t.x, 1.5, t.z), new THREE.Vector3(next.x, 1.5, next.z), 0xfde047, 0.07, 6, 0.9);
                    survAddFx(chain, 0.2, (fx, d, k) => fx.obj.children.forEach(c => { c.material.opacity = 1 - k; }));
                    survDamageEnemy(next, dmg * 0.6, { color: '#fde047', src: 'thunder', noSound: true });
                }
            }
        }, idx * 90);
    });
    survSfx('zap', 0.12);
    return true;
}

function survLightningStrike(x, z, radius, dmg) {
    const bolt = survMakeBolt(new THREE.Vector3(x + (Math.random() - 0.5) * 2, 16, z + (Math.random() - 0.5) * 2), new THREE.Vector3(x, 0.2, z), 0xfef08a, 0.14, 9, 1.6);
    survAddFx(bolt, 0.25, (fx, d, k) => fx.obj.children.forEach(c => { c.material.opacity = (Math.random() < 0.7 ? 1 : 0.3) * (1 - k); }));
    survSpawnRing(x, z, radius * 1.4, 0xfde047, 0.3);
    survSpawnBurst(x, 0.5, z, 0xfef08a, 6, 5, 0.16);
    surv.enemies.forEach(e => {
        if (e.dying) return;
        if (Math.hypot(e.x - x, e.z - z) < radius + e.radius) {
            survDamageEnemy(e, dmg, { color: '#fde047', src: 'thunder', noSound: true, stun: 0.2 });
        }
    });
}

function castSurvivorEarth(lv) {
    const target = survFindTargets(1, 16)[0];
    if (!target) return false;
    const baseA = Math.atan2(target.z - state.pos.z, target.x - state.pos.x);
    const lines = 1 + survSkillProj();
    const spikes = 5 + lv;
    const radius = 1.35 * survSkillArea();
    const dmg = 18 + 8 * lv;
    const ox = state.pos.x;
    const oz = state.pos.z;
    for (let l = 0; l < lines; l++) {
        const a = baseA + (l === 0 ? 0 : (l % 2 ? 1 : -1) * Math.ceil(l / 2) * 0.45);
        for (let s = 0; s < spikes; s++) {
            const x = ox + Math.cos(a) * (1.8 + s * 1.55);
            const z = oz + Math.sin(a) * (1.8 + s * 1.55);
            setTimeout(() => {
                if (!surv.active || state.matchEnded) return;
                survEarthSpike(x, z, radius, dmg);
            }, s * 55);
        }
    }
    survSfx('boom', 0.15);
    return true;
}

function survEarthSpike(x, z, radius, dmg) {
    const spike = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.8, flatShading: true, transparent: true, opacity: 1 });
    for (let i = 0; i < 3; i++) {
        const c = new THREE.Mesh(surv.gfx.coneGeo, mat);
        c.position.set((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8);
        c.rotation.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5);
        c.scale.set(0.9 + Math.random() * 0.5, 1, 0.9 + Math.random() * 0.5);
        spike.add(c);
    }
    spike.position.set(x, 0, z);
    survAddFx(spike, 0.75, (fx, d, k) => {
        const grow = k < 0.15 ? k / 0.15 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        fx.obj.children.forEach((c, idx) => {
            c.scale.y = 2.2 * grow * (0.8 + idx * 0.15);
            c.position.y = c.scale.y * 0.45 - 0.2;
        });
        mat.opacity = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
    });
    survSpawnRing(x, z, radius, 0xd6a35c, 0.3, 0.12);
    survSpawnBurst(x, 0.4, z, 0x92400e, 3, 4, 0.2);
    surv.enemies.forEach(e => {
        if (e.dying || e.def.flying) return;
        if (Math.hypot(e.x - x, e.z - z) < radius + e.radius) {
            survDamageEnemy(e, dmg, { color: '#fcd34d', src: 'earth', stun: 0.5, noSound: true });
        }
    });
}

const SURV_SKILL_CASTERS = {
    fire: { cd: lv => 2.4 - 0.15 * lv, cast: castSurvivorFire },
    ice: { cd: lv => 4.6 - 0.25 * lv, cast: castSurvivorIce },
    wind: { cd: lv => 5.2 - 0.3 * lv, cast: castSurvivorWind },
    thunder: { cd: lv => 3.0 - 0.15 * lv, cast: castSurvivorThunder },
    earth: { cd: lv => 4.2 - 0.2 * lv, cast: castSurvivorEarth }
};

function updateSurvivorSkills(dt) {
    Object.entries(surv.skills).forEach(([key, lv]) => {
        const caster = SURV_SKILL_CASTERS[key];
        if (!caster) return;
        surv.skillTimers[key] = (surv.skillTimers[key] ?? 0.5) - dt * (surv.buffs.frenzy > 0 ? 1.5 : 1);
        if (surv.skillTimers[key] > 0) return;
        const cast = caster.cast(lv);
        if (cast) surv.skillCd[key] = survSkillCd(caster.cd(lv));
        surv.skillTimers[key] = cast ? surv.skillCd[key] : 0.25;
        // Không có mục tiêu: chiêu đã sẵn sàng, giữ viền đầy thay vì nhảy liên tục.
        surv.skillIdle[key] = !cast;
    });
    updateSurvivorTornados(dt);
    updateSurvivorWaterOrbs(dt);
}
