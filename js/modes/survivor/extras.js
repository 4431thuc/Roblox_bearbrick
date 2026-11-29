'use strict';
// Sinh tồn — hút máu, thanh máu nhân vật, vòng giáp ảo, cột kỹ năng + viền hồi chiêu + số sát thương, skin vũ khí (shop), radar, thống kê sát thương, hồi sinh bằng gem.

// ---------- v3: hút máu, giáp ảo, skin vũ khí, radar, thanh máu, viền hồi chiêu ----------
const SURV_LIFESTEAL_PCT = [0, 0.05, 0.1, 0.2, 0.3];
const SURV_BAR_HEIGHT = { walker: 2.5, runner: 2.4, archer: 2.9, brute: 3.9, exploder: 2.0, boss_tiger: 5.6, boss_demon: 7.2 };
const SURV_WEAPON_BASE_PAL = { shaft: 0x3730a3, gold: 0xfacc15, glow: 0x22d3ee, aura: 0x22d3ee, tassel: 0xdc2626, wood: 0x7c2d12, steel: 0xe2e8f0, plate: 0x1e3a8a };
const SURV_WEAPON_SKINS = {
    spear: {
        azure: { name: 'Thương Thanh Ngọc', gem: 0, target: 0, pal: {} },
        inferno: { name: 'Hỏa Long Thương', gem: 20, target: 25, pal: { shaft: 0x7f1d1d, gold: 0xfde047, glow: 0xfb923c, aura: 0xf97316, tassel: 0xfacc15, wood: 0x451a03, steel: 0xfed7aa, plate: 0x7c2d12 } },
        void: { name: 'Huyết Ảnh Thương', gem: 36, target: 50, pal: { shaft: 0x1e1b4b, gold: 0xe879f9, glow: 0xe879f9, aura: 0xa21caf, tassel: 0x111827, wood: 0x1e1b4b, steel: 0xf5d0fe, plate: 0x3b0764 } }
    },
    bow: {
        wood: { name: 'Cung Gỗ Cổ', gem: 0, target: 0, pal: {} },
        jade: { name: 'Cung Ngọc Bích', gem: 15, target: 20, pal: { wood: 0x14532d, gold: 0x86efac, glow: 0x4ade80, aura: 0x4ade80, tassel: 0x16a34a, steel: 0xdcfce7, plate: 0x14532d } },
        frost: { name: 'Cung Băng Tuyết', gem: 28, target: 40, pal: { wood: 0x0e7490, gold: 0xe0f2fe, glow: 0x7dd3fc, aura: 0x7dd3fc, tassel: 0xf8fafc, steel: 0xe0f2fe, plate: 0x155e75 } }
    },
    sword: {
        steel: { name: 'Kiếm Thép Xanh', gem: 0, target: 0, pal: {} },
        gold: { name: 'Kiếm Hoàng Kim', gem: 15, target: 20, pal: { steel: 0xfef3c7, gold: 0xfbbf24, glow: 0xfde047, aura: 0xfde047, wood: 0x78350f, plate: 0x92400e, tassel: 0xb45309 } },
        dark: { name: 'Kiếm Huyết Ám', gem: 28, target: 40, pal: { steel: 0x475569, gold: 0xef4444, glow: 0xf43f5e, aura: 0xf43f5e, wood: 0x111827, plate: 0x450a0a, tassel: 0x7f1d1d } }
    }
};
const SURV_WEAPON_GROUPS = [['spear', '🔱 Thương'], ['bow', '🏹 Cung'], ['sword', '🛡️ Kiếm']];
// Tên tiếng Anh: i18nData tráo khi đổi ngôn ngữ (js/core/i18n.js)
[['🔱 Spear'], ['🏹 Bow'], ['🛡️ Sword']].forEach(([en], i) => i18nData(SURV_WEAPON_GROUPS[i], { 1: en }));
Object.entries({
    spear: { azure: 'Jade Azure Spear', inferno: 'Fire Dragon Spear', void: 'Blood Shadow Spear' },
    bow: { wood: 'Ancient Wooden Bow', jade: 'Emerald Bow', frost: 'Snowfrost Bow' },
    sword: { steel: 'Blue Steel Sword', gold: 'Golden Sword', dark: 'Blood Dark Sword' }
}).forEach(([w, names]) => Object.entries(names).forEach(([k, name]) => i18nData(SURV_WEAPON_SKINS[w][k], { name })));

function survLifesteal(dealt) {
    const pct = SURV_LIFESTEAL_PCT[Math.min(4, surv.stats.lifesteal || 0)] || 0;
    if (!pct || state.hp <= 0 || state.hp >= state.maxHp) return;
    surv.lifeAcc += dealt * pct;
    if (surv.lifeAcc >= 1) {
        const heal = Math.floor(surv.lifeAcc);
        surv.lifeAcc -= heal;
        state.hp = Math.min(state.maxHp, state.hp + heal);
        updateHealthHUD();
    }
}

// Thanh máu của chính nhân vật: xanh là máu, xanh nhạt phía trên là giáp ảo.
function createSurvivorPlayerBar() {
    const g = surv.gfx;
    const group = new THREE.Group();
    const bg = new THREE.Mesh(g.barGeo, g.barBgMat);
    bg.scale.set(2.44, 0.3, 1);
    bg.renderOrder = 25;
    group.add(bg);
    const hp = new THREE.Mesh(g.barGeo, g.playerHpMat);
    hp.scale.set(2.2, 0.18, 1);
    hp.position.z = 0.01;
    hp.renderOrder = 26;
    group.add(hp);
    const armor = new THREE.Mesh(g.barGeo, g.armorBarMat);
    armor.scale.set(2.2, 0.12, 1);
    armor.position.set(0, 0.26, 0.01);
    armor.renderOrder = 26;
    armor.visible = false;
    group.add(armor);
    group.position.set(0, 3.4, 0);
    surv.group.add(group);
    return { group, hp, armor };
}

function updateSurvivorPlayerBar() {
    const b = surv.playerBar;
    if (!b) return;
    const ratio = THREE.MathUtils.clamp(state.hp / state.maxHp, 0, 1);
    b.group.position.set(state.pos.x, 3.4, state.pos.z);
    b.group.quaternion.copy(camera.quaternion);
    b.group.scale.setScalar(surv.barScale || 1);
    b.hp.scale.x = 2.2 * Math.max(0.001, ratio);
    b.hp.position.x = -(2.2 * (1 - ratio)) / 2;
    const aRatio = THREE.MathUtils.clamp(surv.armor / state.maxHp, 0, 1);
    b.armor.visible = aRatio > 0;
    b.armor.scale.x = 2.2 * Math.max(0.001, aRatio);
    b.armor.position.x = -(2.2 * (1 - aRatio)) / 2;
}

// Vòng khiên ảo quay quanh nhân vật khi còn giáp ảo.
function updateSurvivorArmorRing(dt) {
    if (surv.armor > 0) {
        if (!surv.armorRing) {
            const ring = new THREE.Group();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const plate = new THREE.Mesh(surv.gfx.armorPlateGeo, surv.gfx.armorPlateMat);
                plate.position.set(Math.cos(a) * 1.55, 1.25, Math.sin(a) * 1.55);
                plate.rotation.y = Math.PI / 2 - a;
                plate.castShadow = true;
                ring.add(plate);
            }
            surv.group.add(ring);
            surv.armorRing = ring;
        }
        surv.armorRing.visible = true;
        surv.armorRing.position.set(state.pos.x, 0, state.pos.z);
        surv.armorRing.rotation.y += dt * 2.4;
    } else if (surv.armorRing) {
        surv.armorRing.visible = false;
    }
}

// Cột bên phải: vũ khí, chiêu thức và buff. Viền quanh icon là thời gian hồi chiêu / thời gian buff còn lại.
// ---------- v4: thống kê sát thương theo chiêu, hồi sinh bằng gem ----------
const SURV_REVIVE_COST = 5;

function survFmtDmg(n) {
    const v = Math.round(n || 0);
    if (v >= 10000) return `${(v / 1000).toFixed(1)}k`;
    return `${v}`;
}

// Ghi sát thương của một nguồn (thương/cung/kiếm hoặc từng chiêu): số ải dùng để hiện trên nút, số trận dùng cho kết quả.
function survRecordSkillDamage(src, amount) {
    if (!amount || amount <= 0) return;
    surv.skillDmgWave[src] = (surv.skillDmgWave[src] || 0) + amount;
    surv.skillDmgTotal[src] = (surv.skillDmgTotal[src] || 0) + amount;
}

// Cột bên phải: sát thương của ải hiện tại (vàng = cao nhất), vũ khí, chiêu và buff.
function updateSurvivorSkillColumn() {
    const col = document.getElementById('surv-skill-col');
    if (!col) return;
    const wave = surv.skillDmgWave || {};
    const maxWave = Math.max(0, ...Object.values(wave));
    const dmgLabel = (key) => {
        if (!key) return '<span class="surv-dmg surv-dmg-empty"></span>';
        const v = wave[key] || 0;
        const top = v > 0 && v === maxWave;
        return `<span class="surv-dmg${top ? ' surv-dmg-top' : ''}">${survFmtDmg(v)}</span>`;
    };
    const card = (ringId, dmgKey, title, color, icon, lvText, extraClass = '') =>
        `<div class="surv-skill-wrap">${dmgLabel(dmgKey)}<div class="surv-skill${extraClass}" data-ring="${ringId}" style="--c:${color}" title="${title}"><span>${icon}</span><b class="surv-skill-lv">${lvText}</b></div></div>`;

    const weapon = SURV_WEAPONS[state.survivorWeapon];
    const weaponLv = 1 + (surv.stats.atk_dmg || 0) + (surv.stats.atk_extra || 0) + (surv.stats.atk_range || 0);
    const items = [card('weapon', 'weapon', weapon.name, '#67e8f9', weapon.icon, weaponLv)];
    Object.entries(surv.skills).forEach(([key, lv]) => {
        const d = SURV_SKILLS[key];
        items.push(card(`skill:${key}`, key, d.name, d.color, d.icon, lv));
    });
    Object.entries(surv.buffs).forEach(([key, t]) => {
        if (t <= 0) return;
        const d = SURV_ITEMS[key];
        const hex = '#' + d.color.toString(16).padStart(6, '0');
        items.push(card(`buff:${key}`, null, d.name, hex, d.icon, `${Math.ceil(t)}s`, ' surv-skill-buff'));
    });
    const html = items.join('');
    if (col.dataset.html !== html) {
        col.innerHTML = html;
        col.dataset.html = html;
    }
}

// Kết quả cuối trận: tổng sát thương của từng chiêu trong cả trận, sắp xếp từ cao xuống thấp.
function renderSurvivorMatchDamage() {
    const box = document.getElementById('result-skill-dmg');
    if (!box) return;
    const entries = Object.entries(surv.skillDmgTotal || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const nameOf = key => key === 'weapon'
        ? `${SURV_WEAPONS[state.survivorWeapon].icon} ${SURV_WEAPONS[state.survivorWeapon].name}`
        : `${SURV_SKILLS[key].icon} ${SURV_SKILLS[key].name}`;
    const total = entries.reduce((sum, [, v]) => sum + v, 0);
    box.innerHTML = entries.length
        ? `<div class="font-extrabold text-amber-200 mb-1.5">⚔️ ${L('Sát thương cả trận', 'Total match damage')} • ${survFmtDmg(total)}</div>` +
          entries.map(([k, v]) => `<div class="flex items-center justify-between gap-2 py-0.5"><span class="truncate">${nameOf(k)}</span><b class="tabular-nums text-white whitespace-nowrap">${survFmtDmg(v)} • ${Math.round((v / total) * 100)}%</b></div>`).join('')
        : `<div class="text-slate-400">${L('Chưa có sát thương từ vũ khí hay chiêu.', 'No damage from weapons or skills yet.')}</div>`;
    box.classList.remove('hidden');
}

function hideSurvivorResultExtras() {
    ['result-skill-dmg', 'btn-result-revive'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
}

function showSurvivorReviveButton() {
    const btn = document.getElementById('btn-result-revive');
    if (!btn) return;
    btn.textContent = L(`💎 Hồi sinh tại ải ${surv.wave} (${SURV_REVIVE_COST} 💎)`, `💎 Revive on wave ${surv.wave} (${SURV_REVIVE_COST} 💎)`);
    btn.classList.toggle('opacity-50', state.totalStarsAllTime < SURV_REVIVE_COST);
    btn.classList.remove('hidden');
}

// Hồi sinh: trả 5 gem, đầy máu, dọn quái và đạn cũ, rồi đánh lại ải hiện tại với toàn bộ chiêu và chỉ số đã có.
function reviveSurvivor() {
    if (state.gameMode !== 'survivor' || !surv.active || !state.matchEnded) return;
    if (state.totalStarsAllTime < SURV_REVIVE_COST) {
        sound.playDamage();
        showToast(L(`🔒 Cần ${SURV_REVIVE_COST} 💎 để hồi sinh`, `🔒 You need ${SURV_REVIVE_COST} 💎 to revive`));
        return;
    }
    state.totalStarsAllTime -= SURV_REVIVE_COST;
    clearResultPresentation();
    hideSurvivorResultExtras();
    document.getElementById('result-modal').classList.add('hidden');
    surv.enemies.forEach(survRemoveEnemyVisuals);
    surv.enemies.length = 0;
    surv.enemyShots.forEach(s => { surv.group.remove(s.mesh); s.mesh.material.dispose(); });
    surv.enemyShots.length = 0;
    surv.projectiles.forEach(p => survDisposeFxObject({ obj: p.obj, ownGeo: Boolean(p.ownGeo), ownMat: true }));
    surv.projectiles.length = 0;
    surv.fx.forEach(survDisposeFxObject);
    surv.fx.length = 0;
    state.matchEnded = false;
    state.hp = state.maxHp;
    state.vel.set(0, 0, 0);
    surv.hurtTimer = 0;
    surv.choosing = false;
    surv.inBreak = false;
    player.root.scale.setScalar(1);
    player.root.visible = true;
    updateHealthHUD();
    startSurvivorWave(surv.wave);
    saveManager.saveNow(true);
    showToast(L(`💎 Đã hồi sinh! Chiến tiếp ải ${surv.wave}`, `💎 Revived! Back to wave ${surv.wave}`));
}

function updateSurvivorRings() {
    const col = document.getElementById('surv-skill-col');
    if (!col || col.classList.contains('hidden')) return;
    col.querySelectorAll('[data-ring]').forEach(el => {
        const id = el.dataset.ring;
        let p = 1;
        if (id === 'weapon') {
            p = surv.atkIdle ? 1 : 1 - surv.atkTimer / (surv.atkTotal || 1);
        } else if (id.startsWith('skill:')) {
            const key = id.slice(6);
            if (!SURV_SKILL_CASTERS[key] || surv.skillIdle[key]) {
                p = 1;
            } else {
                const total = surv.skillCd[key] || 0.5;
                p = 1 - (surv.skillTimers[key] ?? total) / total;
            }
        } else if (id.startsWith('buff:')) {
            const key = id.slice(5);
            p = (surv.buffs[key] || 0) / SURV_ITEMS[key].time;
        }
        el.style.setProperty('--p', THREE.MathUtils.clamp(p, 0, 1).toFixed(3));
    });
}

function refreshSurvivorWeaponLook() {
    const w = state.survivorWeapon;
    const skins = SURV_WEAPON_SKINS[w];
    const skin = skins[state.survivorWeaponEquipped[w]] || skins[Object.keys(skins)[0]];
    player.setMeleePalette({ ...SURV_WEAPON_BASE_PAL, ...skin.pal });
}

function renderSurvivorWeaponSkinShop() {
    const box = document.getElementById('survivor-weapon-skin-shop');
    if (!box) return;
    box.innerHTML = '';
    SURV_WEAPON_GROUPS.forEach(([weapon, label]) => {
        const row = document.createElement('div');
        row.className = 'flex flex-col sm:flex-row sm:items-stretch gap-1';
        const title = document.createElement('div');
        title.className = 'sm:w-14 shrink-0 flex items-center text-[10px] font-extrabold text-violet-100';
        title.textContent = label;
        row.appendChild(title);
        const grid = document.createElement('div');
        grid.className = 'grid grid-cols-1 sm:grid-cols-3 gap-1 flex-1 min-w-0 w-full';
        Object.entries(SURV_WEAPON_SKINS[weapon]).forEach(([key, skin]) => {
            const owned = state.survivorWeaponOwned[weapon].includes(key);
            const equipped = state.survivorWeaponEquipped[weapon] === key;
            const glow = '#' + (skin.pal.glow || SURV_WEAPON_BASE_PAL.glow).toString(16).padStart(6, '0');
            const status = equipped ? L('✅ Đang dùng', '✅ Equipped') : owned ? L('Trang bị', 'Equip') : `${skin.gem}💎 ${L('hoặc', 'or')} ${skin.target}🎯`;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `rounded-lg border px-1.5 py-1.5 text-left text-[10px] font-bold transition active:scale-95 min-w-0 ${equipped ? 'border-violet-300/80 bg-violet-500/30 text-white' : 'border-white/10 bg-slate-900/60 text-slate-200 hover:border-violet-300/50'}`;
            btn.innerHTML = `<span class="flex items-center gap-1 min-w-0"><span class="inline-block shrink-0 w-2 h-2 rounded-full" style="background:${glow};box-shadow:0 0 6px ${glow}"></span><span class="truncate">${skin.name}</span></span><span class="block text-[9px] font-medium text-slate-400 mt-0.5 truncate">${status}</span>`;
            btn.addEventListener('click', () => handleSurvivorWeaponSkinClick(weapon, key));
            grid.appendChild(btn);
        });
        row.appendChild(grid);
        box.appendChild(row);
    });
}

function handleSurvivorWeaponSkinClick(weapon, key) {
    const skin = SURV_WEAPON_SKINS[weapon] && SURV_WEAPON_SKINS[weapon][key];
    if (!skin) return;
    const owned = state.survivorWeaponOwned[weapon];
    if (!owned.includes(key)) {
        if (!canAffordSkin({ vip: false, gemCost: skin.gem, targetCost: skin.target })) {
            sound.playDamage();
            showToast(L(`🔒 Cần ${skin.gem}💎 hoặc ${skin.target}🎯 để mở ${skin.name}!`, `🔒 You need ${skin.gem}💎 or ${skin.target}🎯 to unlock ${skin.name}!`));
            return;
        }
        if (state.totalStarsAllTime >= skin.gem) state.totalStarsAllTime -= skin.gem;
        else state.totalTargetsAllTime -= skin.target;
        owned.push(key);
        sound.playVictory();
        showToast(L(`🎉 Đã mở ${skin.name}!`, `🎉 Unlocked ${skin.name}!`));
    }
    state.survivorWeaponEquipped[weapon] = key;
    if (state.survivorWeapon === weapon) refreshSurvivorWeaponLook();
    updateMenuStatsUI();
    saveManager.saveNow(true);
}

// Radar kiểu bắn bia: bắc ở trên, nhân vật ở giữa. Chấm đỏ là quái, chấm cam viền vàng là boss (luôn hiện ở rìa), chấm màu là vật phẩm.
function renderSurvivorRadar() {
    const ctx = mmCtx;
    const size = minimapCanvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const rad = size * 0.44;
    const range = 46;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    [0.5, 1].forEach(f => {
        ctx.beginPath();
        ctx.arc(cx, cy, rad * f, 0, Math.PI * 2);
        ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(cx, cy - rad);
    ctx.lineTo(cx, cy + rad);
    ctx.moveTo(cx - rad, cy);
    ctx.lineTo(cx + rad, cy);
    ctx.stroke();

    const toScreen = (wx, wz) => ({
        x: ((wx - state.pos.x) / range) * rad,
        y: ((wz - state.pos.z) / range) * rad
    });
    const drawDot = (dx, dy, r, color, outline) => {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        if (outline) {
            ctx.lineWidth = 1.2;
            ctx.strokeStyle = outline;
            ctx.stroke();
        }
    };

    surv.items.forEach(it => {
        const p = toScreen(it.x, it.z);
        if (Math.hypot(p.x, p.y) > rad) return;
        drawDot(p.x, p.y, 3.2, '#' + SURV_ITEMS[it.key].color.toString(16).padStart(6, '0'), '#ffffff');
    });
    surv.enemies.forEach(e => {
        if (e.dying || e.def.boss) return;
        const p = toScreen(e.x, e.z);
        if (Math.hypot(p.x, p.y) > rad) return;
        drawDot(p.x, p.y, 2.1, e.def.flying ? '#f472b6' : '#ef4444');
    });
    surv.enemies.forEach(e => {
        if (e.dying || !e.def.boss) return;
        let p = toScreen(e.x, e.z);
        const d = Math.hypot(p.x, p.y);
        if (d > rad - 4) p = { x: p.x / d * (rad - 4), y: p.y / d * (rad - 4) };
        drawDot(p.x, p.y, 4.2, '#fb923c', '#fde047');
    });
    ctx.beginPath();
    ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#67e8f9';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
}

function survExpNeed(level) {
    return Math.round(4 + (level - 1) * 3 + Math.pow(level - 1, 1.4));
}

function survGainExp(value) {
    surv.exp += value;
    while (surv.exp >= surv.expNeed) {
        surv.exp -= surv.expNeed;
        surv.level++;
        surv.expNeed = survExpNeed(surv.level);
        surv.pendingLevelUps++;
    }
    if (surv.pendingLevelUps > 0 && !surv.choosing) openSurvivorLevelUp();
    surv.hudDirty = true;
}
