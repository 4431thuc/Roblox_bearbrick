'use strict';
// Sinh tồn — EXP rơi ra và vật phẩm nhặt (hồi máu, bom băng/lửa/sét, nam châm, giáp ảo, buff tạm thời).

// ---------- EXP & vật phẩm ----------
function survDropOrb(x, z, value) {
    if (surv.orbs.length > 220) {
        let best = null;
        let bestD = Infinity;
        surv.orbs.forEach(o => {
            const d = (o.x - x) ** 2 + (o.z - z) ** 2;
            if (d < bestD) { bestD = d; best = o; }
        });
        if (best) { best.value += value; return; }
    }
    const matIndex = value >= 10 ? 2 : value >= 3 ? 1 : 0;
    const mesh = new THREE.Mesh(surv.gfx.orbGeo, surv.gfx.orbMats[matIndex]);
    mesh.scale.setScalar(matIndex === 2 ? 1.5 : matIndex === 1 ? 1.2 : 1);
    mesh.position.set(x, 0.6, z);
    surv.group.add(mesh);
    surv.orbs.push({ mesh, x, z, value, magnet: false, phase: Math.random() * 6 });
}

function updateSurvivorOrbs(dt) {
    const magnetR = 2.6 * (1 + 0.4 * (surv.stats.magnet || 0));
    for (let i = surv.orbs.length - 1; i >= 0; i--) {
        const o = surv.orbs[i];
        const dx = state.pos.x - o.x;
        const dz = state.pos.z - o.z;
        const d = Math.hypot(dx, dz);
        if (!o.magnet && d < magnetR) o.magnet = true;
        if (o.magnet) {
            const sp = 14 + (magnetR - Math.min(d, magnetR)) * 6;
            o.x += (dx / (d || 1)) * Math.min(d, sp * dt);
            o.z += (dz / (d || 1)) * Math.min(d, sp * dt);
        }
        o.mesh.position.set(o.x, 0.6 + Math.sin(surv.elapsed * 4 + o.phase) * 0.15, o.z);
        o.mesh.rotation.y += dt * 3;
        if (d < 0.9) {
            surv.group.remove(o.mesh);
            surv.orbs.splice(i, 1);
            survGainExp(o.value);
        }
    }
}

// ---------- vật phẩm rơi ra (cứ hạ đủ SURV_ITEM_EVERY quái thì rơi 1 món) ----------
const SURV_ITEM_EVERY = 20;
const SURV_ITEM_LIFE = 35;
const SURV_ITEMS = {
    heal10: { name: 'Trà Sâm', icon: '🍵', color: 0x4ade80, kind: 'heal', weight: 3, desc: 'Hồi 10% máu' },
    heal20: { name: 'Đùi Gà Nướng', icon: '🍗', color: 0x22c55e, kind: 'heal', weight: 2, desc: 'Hồi 20% máu' },
    iceBomb: { name: 'Bom Băng', icon: '🧊', color: 0x7dd3fc, kind: 'bomb', weight: 2, desc: 'Đóng băng rồi đập vỡ mọi quái quanh bom' },
    fireBomb: { name: 'Hỏa Lôi Đạn', icon: '💣', color: 0xf97316, kind: 'bomb', weight: 1.5, desc: 'Nổ lửa lớn thiêu rụi quái xung quanh' },
    thunderStorm: { name: 'Lôi Bạo Trận', icon: '🌩️', color: 0xfde047, kind: 'bomb', weight: 1.2, desc: 'Sét giáng xuống mọi quái trên màn hình' },
    magnet: { name: 'Nam Châm Thần', icon: '🧲', color: 0x60a5fa, kind: 'util', weight: 1.2, desc: 'Hút toàn bộ EXP trên map' },
    frenzy: { name: 'Cuồng Nộ', icon: '⚡', color: 0xfacc15, kind: 'buff', weight: 1.5, time: 10, desc: 'x2 tốc đánh, hồi chiêu nhanh 50% trong 10 giây' },
    fireRing: { name: 'Hỏa Vòng Hộ Thể', icon: '🔥', color: 0xfb7185, kind: 'buff', weight: 1.5, time: 10, desc: 'Vòng lửa quanh người gây sát thương liên tục 10 giây' },
    rage: { name: 'Sát Khí', icon: '💢', color: 0xef4444, kind: 'buff', weight: 1.2, time: 10, desc: '+60% sát thương trong 10 giây' },
    swift: { name: 'Khinh Công Phù', icon: '👟', color: 0x34d399, kind: 'buff', weight: 1, time: 8, desc: '+50% tốc chạy trong 8 giây' },
    armor: { name: 'Giáp Ảo Phù', icon: '🪖', color: 0x93c5fd, kind: 'armor', weight: 1.6, desc: 'Thêm 20% máu tối đa thành giáp ảo, hấp thụ sát thương trước khi trừ máu (tối đa 60%)' },
    shield: { name: 'Kim Cang Thuẫn', icon: '🛡️', color: 0xfbbf24, kind: 'buff', weight: 1, time: 6, desc: 'Bất tử trong 6 giây' }
};
// Tên/mô tả tiếng Anh: i18nData tráo khi đổi ngôn ngữ (js/core/i18n.js)
Object.entries({
    heal10: ['Ginseng Tea', 'Heal 10% HP'],
    heal20: ['Roast Drumstick', 'Heal 20% HP'],
    iceBomb: ['Frost Bomb', 'Freeze, then shatter every monster around the bomb'],
    fireBomb: ['Fire Thunder Shell', 'A huge fire blast burns nearby monsters'],
    thunderStorm: ['Thunderstorm Array', 'Lightning strikes every monster on screen'],
    magnet: ['Divine Magnet', 'Pull in all EXP on the map'],
    frenzy: ['Frenzy', 'x2 attack speed and 50% faster cooldowns for 10 seconds'],
    fireRing: ['Fire Guard Ring', 'A ring of fire around you deals damage for 10 seconds'],
    rage: ['Killing Intent', '+60% damage for 10 seconds'],
    swift: ['Lightfoot Charm', '+50% move speed for 8 seconds'],
    armor: ['Phantom Armor Charm', 'Turn 20% of max HP into phantom armor that absorbs damage before HP (up to 60%)'],
    shield: ['Diamond Shield', 'Invincible for 6 seconds']
}).forEach(([k, [name, desc]]) => i18nData(SURV_ITEMS[k], { name, desc }));

function survItemTexture(key) {
    const cache = surv.gfx.itemTex || (surv.gfx.itemTex = {});
    if (cache[key]) return cache[key];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const color = `#${new THREE.Color(SURV_ITEMS[key].color).getHexString()}`;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.55, `${color}cc`);
    grad.addColorStop(1, `${color}00`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '72px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(SURV_ITEMS[key].icon, 64, 70);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    cache[key] = tex;
    return tex;
}

function survPickItemKey() {
    const lowHp = state.hp < state.maxHp * 0.5;
    const entries = Object.entries(SURV_ITEMS).map(([key, def]) => [key, def.weight * (def.kind === 'heal' && lowHp ? 2.2 : 1)]);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * total;
    for (const [key, w] of entries) {
        r -= w;
        if (r <= 0) return key;
    }
    return 'heal10';
}

function survDropItem(key, x, z) {
    if (!surv.group || !SURV_ITEMS[key]) return;
    const def = SURV_ITEMS[key];
    const group = new THREE.Group();
    const disc = new THREE.Mesh(surv.gfx.discGeo, survGlowMat(def.color, 0.55));
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.1;
    disc.scale.setScalar(1.2);
    group.add(disc);
    const beam = new THREE.Mesh(surv.gfx.cylGeo, survGlowMat(def.color, 0.22));
    beam.scale.set(0.55, 6, 0.55);
    beam.position.y = 3;
    group.add(beam);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: survItemTexture(key), transparent: true, depthWrite: false }));
    sprite.scale.set(2.6, 2.6, 1);
    sprite.position.y = 2;
    sprite.renderOrder = 12;
    group.add(sprite);
    group.position.set(x, 0, z);
    surv.group.add(group);
    surv.items.push({ key, group, disc, sprite, x, z, life: SURV_ITEM_LIFE, phase: Math.random() * 6 });
    survSpawnRing(x, z, 2.4, def.color, 0.5);
}

function survCountKillForItem(x, z) {
    surv.itemKillCounter = (surv.itemKillCounter || 0) + 1;
    if (surv.itemKillCounter >= SURV_ITEM_EVERY) {
        surv.itemKillCounter = 0;
        survDropItem(survPickItemKey(), x, z);
    }
}

function updateSurvivorItems(dt) {
    for (let i = surv.items.length - 1; i >= 0; i--) {
        const it = surv.items[i];
        it.life -= dt;
        const bob = Math.sin(surv.elapsed * 3 + it.phase);
        it.sprite.position.y = 2 + bob * 0.25;
        it.disc.scale.setScalar(1.2 + bob * 0.12);
        it.group.visible = it.life > 6 || Math.sin(surv.elapsed * 14) > -0.3;
        const d = Math.hypot(state.pos.x - it.x, state.pos.z - it.z);
        if (d < 1.8 || it.life <= 0) {
            survDisposeFxObject({ obj: it.group, ownGeo: false, ownMat: true });
            surv.items.splice(i, 1);
            if (d < 1.8) applySurvivorItem(it.key, it.x, it.z);
        }
    }
}

// Sát thương vật phẩm: quái thường chết luôn, Boss mất % máu tối đa.
function survItemKill(e, bossPct, color) {
    if (e.dying) return;
    if (e.def.boss) {
        survDamageEnemy(e, e.maxHp * bossPct, { noCrit: true, color, noSound: true, raw: true });
    } else {
        survShowPopup(e.x, e.y + 3, e.z, L('DIỆT', 'KO'), color, false);
        survDamageEnemy(e, e.hp + 9999, { noCrit: true, silentPopup: true, noSound: true, raw: true });
    }
}

function applySurvivorItem(key, x, z) {
    const def = SURV_ITEMS[key];
    survSfx('gem', 0.1);
    survSpawnRing(state.pos.x, state.pos.z, 3, def.color, 0.4);
    if (def.kind === 'heal') {
        const heal = Math.round(state.maxHp * (key === 'heal20' ? 0.2 : 0.1));
        state.hp = Math.min(state.maxHp, state.hp + heal);
        updateHealthHUD();
        survShowPopup(state.pos.x, 4.6, state.pos.z, `+${heal} HP`, '#4ade80', true);
    } else if (key === 'iceBomb') {
        survIceBomb(x, z);
    } else if (key === 'fireBomb') {
        survFireBomb(x, z);
    } else if (key === 'thunderStorm') {
        survThunderStorm();
    } else if (key === 'magnet') {
        surv.orbs.forEach(o => { o.magnet = true; });
    } else if (def.kind === 'armor') {
        surv.armor = Math.min(state.maxHp * 0.6, surv.armor + state.maxHp * 0.2);
    } else if (def.kind === 'buff') {
        surv.buffs[key] = def.time;
        syncSurvivorBuffVisuals();
    }
    showToast(`${def.icon} ${def.name}: ${def.desc}`);
    surv.hudDirty = true;
}

function survIceBomb(x, z) {
    const radius = 13;
    const frozen = [];
    const bomb = new THREE.Mesh(surv.gfx.sphereGeo, new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 1.2, transparent: true, opacity: 0.9, roughness: 0.05 }));
    bomb.position.y = 0.8;
    bomb.scale.setScalar(0.7);
    const ring = new THREE.Mesh(surv.gfx.ringGeo, survGlowMat(0xbae6fd, 0.95));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    holder.add(bomb);
    holder.add(ring);
    survSfx('zap', 0.1);
    survAddFx(holder, 1.25, (fx, d, k) => {
        const t = fx.t;
        if (t < 0.55) {
            // vòng băng tỏa ra, đóng băng quái chạm phải
            const r = radius * (t / 0.55);
            ring.scale.set(Math.max(0.1, r), Math.max(0.1, r), 4);
            bomb.scale.setScalar(0.7 + Math.sin(t * 30) * 0.08);
            surv.enemies.forEach(e => {
                if (e.dying || e.iceFrozen) return;
                if (Math.hypot(e.x - x, e.z - z) <= r + e.radius) {
                    e.iceFrozen = true;
                    e.stunTimer = Math.max(e.stunTimer, 1);
                    e.slowTimer = Math.max(e.slowTimer, 3);
                    const cube = new THREE.Mesh(surv.gfx.boxGeo, new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x0ea5e9, emissiveIntensity: 0.5, transparent: true, opacity: 0.6, roughness: 0.05 }));
                    const s = e.def.boss ? 5 : e.radius * 2.4;
                    cube.scale.set(s, s * 1.3, s);
                    cube.position.set(e.x, e.y + s * 0.6, e.z);
                    surv.group.add(cube);
                    frozen.push({ e, cube });
                }
            });
        } else {
            ring.material.opacity = Math.max(0, 0.95 * (1 - (t - 0.55) / 0.4));
            bomb.scale.setScalar(Math.max(0.01, 0.7 * (1 - (t - 0.55) / 0.3)));
        }
        if (t >= 1.0 && !fx.data.shattered) {
            // đập vỡ: quái thường chết, Boss mất 12% máu
            fx.data.shattered = true;
            survSfx('boom', 0.1);
            survSpawnRing(x, z, radius, 0xe0f2fe, 0.5);
            frozen.forEach(({ e, cube }) => {
                survDisposeFxObject({ obj: cube, ownGeo: false, ownMat: true });
                e.iceFrozen = false;
                if (!e.dying) {
                    survSpawnBurst(e.x, e.y + 1, e.z, 0xbae6fd, 6, 6, 0.22);
                    survItemKill(e, 0.12, '#bae6fd');
                }
            });
            frozen.length = 0;
        }
        if (k >= 1 && frozen.length) {
            frozen.forEach(({ e, cube }) => { e.iceFrozen = false; survDisposeFxObject({ obj: cube, ownGeo: false, ownMat: true }); });
            frozen.length = 0;
        }
    });
}

function survFireBomb(x, z) {
    const radius = 11;
    survSfx('boom', 0.05);
    const ball = new THREE.Mesh(surv.gfx.sphereGeo, survGlowMat(0xf97316, 0.85));
    ball.position.set(x, 0.5, z);
    survAddFx(ball, 0.7, (fx, d, k) => {
        fx.obj.scale.set(radius * k, radius * 0.45 * (1 - k * 0.3), radius * k);
        fx.obj.material.opacity = 0.85 * (1 - k);
    });
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = radius * (0.35 + Math.random() * 0.55);
        const px = x + Math.cos(a) * r;
        const pz = z + Math.sin(a) * r;
        const sub = new THREE.Mesh(surv.gfx.sphereGeo, survGlowMat(i % 2 ? 0xfde047 : 0xef4444, 0.9));
        sub.position.set(px, 0.6, pz);
        const delay = 0.05 + Math.random() * 0.3;
        survAddFx(sub, 0.4 + delay, (fx, d, k) => {
            const tt = Math.max(0, (fx.t - delay) / 0.4);
            fx.obj.scale.setScalar(0.1 + 2.4 * tt);
            fx.obj.material.opacity = tt <= 0 ? 0 : 0.9 * (1 - tt);
        });
    }
    survSpawnRing(x, z, radius, 0xfde047, 0.6);
    survSpawnBurst(x, 1, z, 0xfb923c, 18, 10, 0.3);
    surv.enemies.forEach(e => {
        if (e.dying) return;
        if (Math.hypot(e.x - x, e.z - z) <= radius + e.radius) {
            e.burnTimer = Math.max(e.burnTimer, 3);
            e.burnDps = Math.max(e.burnDps, 20);
            survItemKill(e, 0.1, '#fdba74');
        }
    });
}

function survThunderStorm() {
    const targets = surv.enemies.filter(e => !e.dying &&
        Math.abs(e.x - state.pos.x) < surv.viewHalfW + 2 && Math.abs(e.z - state.pos.z) < surv.viewHalfH + 2)
        .sort((a, b) => Math.hypot(a.x - state.pos.x, a.z - state.pos.z) - Math.hypot(b.x - state.pos.x, b.z - state.pos.z));
    const holder = new THREE.Group();
    const schedule = targets.map((e, idx) => ({ e, at: Math.min(1.6, idx * 0.05), done: false }));
    survSfx('zap', 0.05);
    survAddFx(holder, 1.8, (fx) => {
        schedule.forEach(item => {
            if (item.done || fx.t < item.at) return;
            item.done = true;
            const e = item.e;
            if (e.dying) return;
            const bolt = survMakeBolt(new THREE.Vector3(e.x + (Math.random() - 0.5) * 2, 18, e.z), new THREE.Vector3(e.x, 0.3, e.z), 0xfef08a, 0.16, 9, 1.8);
            survAddFx(bolt, 0.25, (bfx, bd, bk) => bfx.obj.children.forEach(c => { c.material.opacity = (Math.random() < 0.7 ? 1 : 0.3) * (1 - bk); }));
            survSpawnRing(e.x, e.z, 2.4, 0xfde047, 0.3);
            survItemKill(e, 0.08, '#fde047');
            if (Math.random() < 0.3) survSfx('zap', 0.12);
        });
    });
}

function syncSurvivorBuffVisuals() {
    const v = surv.buffVisuals;
    if ((surv.buffs.shield || 0) > 0 && !v.shield) {
        v.shield = new THREE.Mesh(surv.gfx.sphereGeo, survGlowMat(0xfbbf24, 0.22));
        v.shield.scale.set(2.2, 2.6, 2.2);
        surv.group.add(v.shield);
    } else if (!(surv.buffs.shield > 0) && v.shield) {
        survDisposeFxObject({ obj: v.shield, ownGeo: false, ownMat: true });
        v.shield = null;
    }
    if ((surv.buffs.fireRing || 0) > 0 && !v.fireRing) {
        const g = new THREE.Group();
        const torus = new THREE.Mesh(surv.gfx.ringGeo, survGlowMat(0xfb7185, 0.85));
        torus.rotation.x = Math.PI / 2;
        torus.scale.set(4.6, 4.6, 6);
        g.add(torus);
        for (let i = 0; i < 10; i++) {
            const flame = new THREE.Mesh(surv.gfx.coneGeo, survGlowMat(i % 2 ? 0xf97316 : 0xfde047, 0.8));
            const a = (i / 10) * Math.PI * 2;
            flame.position.set(Math.cos(a) * 4.6, 0.6, Math.sin(a) * 4.6);
            flame.scale.set(0.7, 1.4, 0.7);
            g.add(flame);
        }
        surv.group.add(g);
        v.fireRing = g;
    } else if (!(surv.buffs.fireRing > 0) && v.fireRing) {
        survDisposeFxObject({ obj: v.fireRing, ownGeo: false, ownMat: true });
        v.fireRing = null;
    }
    if ((surv.buffs.rage || 0) > 0 && !v.rage) {
        v.rage = new THREE.Mesh(surv.gfx.cylGeo, survGlowMat(0xef4444, 0.25));
        v.rage.scale.set(1.3, 4, 1.3);
        surv.group.add(v.rage);
    } else if (!(surv.buffs.rage > 0) && v.rage) {
        survDisposeFxObject({ obj: v.rage, ownGeo: false, ownMat: true });
        v.rage = null;
    }
}

function updateSurvivorBuffs(dt) {
    let changed = false;
    Object.keys(surv.buffs).forEach(key => {
        if (surv.buffs[key] > 0) {
            surv.buffs[key] -= dt;
            if (surv.buffs[key] <= 0) {
                delete surv.buffs[key];
                changed = true;
                showToast(L(`${SURV_ITEMS[key].icon} ${SURV_ITEMS[key].name} đã hết`, `${SURV_ITEMS[key].icon} ${SURV_ITEMS[key].name} wore off`));
            }
        }
    });
    if (changed) syncSurvivorBuffVisuals();
    const v = surv.buffVisuals;
    const px = state.pos.x;
    const pz = state.pos.z;
    if (v.shield) {
        v.shield.position.set(px, 1.9, pz);
        v.shield.material.opacity = surv.buffs.shield < 1.5 && Math.sin(surv.elapsed * 16) < 0 ? 0.08 : 0.22;
    }
    if (v.rage) {
        v.rage.position.set(px, 2, pz);
        v.rage.rotation.y += dt * 4;
        v.rage.material.opacity = 0.18 + Math.sin(surv.elapsed * 10) * 0.08;
    }
    if (v.fireRing) {
        v.fireRing.position.set(px, 0.3, pz);
        v.fireRing.rotation.y += dt * 2.6;
        v.fireRing.children.forEach((c, idx) => {
            if (idx > 0) c.scale.y = 1.2 + Math.abs(Math.sin(surv.elapsed * 12 + idx)) * 0.9;
        });
        surv.fireRingTick = (surv.fireRingTick || 0) - dt;
        if (surv.fireRingTick <= 0) {
            surv.fireRingTick = 0.3;
            const dmg = 14 + 2.5 * surv.wave;
            surv.enemies.forEach(e => {
                if (e.dying) return;
                const d = Math.hypot(e.x - px, e.z - pz);
                if (d < 5.4 + e.radius) {
                    survDamageEnemy(e, dmg, { color: '#fb7185', noSound: true, burn: { time: 1.5, dps: 6 }, kb: { x: ((e.x - px) / (d || 1)) * 3, z: ((e.z - pz) / (d || 1)) * 3 } });
                }
            });
        }
    }
}
