'use strict';
// Shop skin: giá, mua, icon skin trên canvas, danh sách skin, vũ khí Boom, chọn vũ khí Sinh tồn.

// ==========================================
// SKIN SHOP RENDERER & PURCHASE UNLOCK LOGIC
// ==========================================
function getSkinCostLabel(skinInfo) {
    return skinInfo.vip
        ? `${skinInfo.gemCost}💎 + ${skinInfo.targetCost}🎯`
        : `${skinInfo.gemCost}💎 ${L('hoặc', 'or')} ${skinInfo.targetCost}🎯`;
}

function canAffordSkin(skinInfo) {
    return skinInfo.vip
        ? state.totalStarsAllTime >= skinInfo.gemCost && state.totalTargetsAllTime >= skinInfo.targetCost
        : state.totalStarsAllTime >= skinInfo.gemCost || state.totalTargetsAllTime >= skinInfo.targetCost;
}

function handleSkinClick(skinKey) {
    const skinInfo = SKINS[skinKey];
    if (!skinInfo) return;

    if (state.unlockedSkins.includes(skinKey)) {
        applySkinSelection(skinKey, false);
        return;
    }

    if (!canAffordSkin(skinInfo)) {
        sound.playDamage();
        showToast(L(`🔒 Cần ${getSkinCostLabel(skinInfo)} để mở khóa ${skinInfo.name}!`, `🔒 You need ${getSkinCostLabel(skinInfo)} to unlock ${skinInfo.name}!`));
        return;
    }

    if (skinInfo.vip) {
        state.totalStarsAllTime -= skinInfo.gemCost;
        state.totalTargetsAllTime -= skinInfo.targetCost;
    } else if (state.totalStarsAllTime >= skinInfo.gemCost) {
        state.totalStarsAllTime -= skinInfo.gemCost;
    } else {
        state.totalTargetsAllTime -= skinInfo.targetCost;
    }

    state.unlockedSkins.push(skinKey);
    sound.playVictory();
    applySkinSelection(skinKey, true);
    renderSkinShopUI();
    updateMenuStatsUI();
    updateObjectiveHUD();
    saveManager.saveNow(true);
    showToast(L(`🎉 Đã mở khóa ${skinInfo.name} với ${getSkinCostLabel(skinInfo)}!`, `🎉 Unlocked ${skinInfo.name} for ${getSkinCostLabel(skinInfo)}!`));
}

function drawSkinAvatarIcon(canvas, skinInfo, skinKey) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const color = (value) => `#${value.toString(16).padStart(6, '0')}`;
    const roundedRect = (x, y, width, height, radius, fill) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + width, y, x + width, y + height, radius);
        ctx.arcTo(x + width, y + height, x, y + height, radius);
        ctx.arcTo(x, y + height, x, y, radius);
        ctx.arcTo(x, y, x + width, y, radius);
        ctx.closePath();
        ctx.fill();
    };

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const background = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    background.addColorStop(0, color(skinInfo.head));
    background.addColorStop(1, color(skinInfo.body));
    roundedRect(0, 0, canvas.width, canvas.height, 12, background);

    if (skinKey === 'thor' || skinKey === 'spiderman') {
        roundedRect(22, 53, 36, 24, 8, skinKey === 'thor' ? '#b91c1c' : '#1d4ed8');
    }
    roundedRect(29, 51, 22, 27, 7, color(skinInfo.body));

    if (skinKey === 'batman') {
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.moveTo(20, 33);
        ctx.lineTo(22, 10);
        ctx.lineTo(35, 25);
        ctx.lineTo(45, 25);
        ctx.lineTo(58, 10);
        ctx.lineTo(60, 33);
        ctx.closePath();
        ctx.fill();
    } else {
        roundedRect(12, 27, 15, 20, 7, color(skinInfo.ears));
        roundedRect(53, 27, 15, 20, 7, color(skinInfo.ears));
    }

    roundedRect(19, 20, 42, 38, 12, color(skinInfo.head));

    if (skinKey === 'thor') {
        roundedRect(20, 17, 40, 8, 4, '#cbd5e1');
        roundedRect(14, 24, 8, 7, 3, '#e2e8f0');
        roundedRect(58, 24, 8, 7, 3, '#e2e8f0');
    } else if (skinKey === 'spiderman') {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.lineWidth = 1;
        for (let offset = -20; offset <= 20; offset += 10) {
            ctx.beginPath();
            ctx.moveTo(40 + offset, 21);
            ctx.lineTo(40 + offset * 0.45, 57);
            ctx.moveTo(20, 39 + offset * 0.35);
            ctx.lineTo(60, 39 + offset * 0.35);
            ctx.stroke();
        }
    }

    if (skinKey === 'hiepkhach') {
        roundedRect(19, 20, 42, 9, 6, '#111827');
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(40, 14, 7, 0, Math.PI * 2);
        ctx.fill();
        roundedRect(26, 11, 28, 3, 1.5, '#facc15');
        roundedRect(19, 28, 42, 5, 2, '#7c3aed');
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(64, 76);
        ctx.lineTo(74, 8);
        ctx.stroke();
        ctx.fillStyle = '#cffafe';
        ctx.beginPath();
        ctx.moveTo(74, 2);
        ctx.lineTo(77, 12);
        ctx.lineTo(71, 12);
        ctx.closePath();
        ctx.fill();
    }

    if (skinKey === 'maczt') {
        roundedRect(22, 33, 36, 10, 4, '#0f172a');
        roundedRect(25, 35, 30, 5, 2, '#38bdf8');
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(59, 45, 3, 0, Math.PI * 2);
        ctx.fill();
    } else if (skinKey === 'spiderman') {
        roundedRect(23, 34, 15, 6, 4, '#fff');
        roundedRect(42, 34, 15, 6, 4, '#fff');
    } else if (skinKey !== 'batman') {
        ctx.fillStyle = color(skinInfo.eyes);
        ctx.beginPath();
        ctx.arc(31, 36, 3, 0, Math.PI * 2);
        ctx.arc(49, 36, 3, 0, Math.PI * 2);
        ctx.fill();
    } else {
        roundedRect(24, 34, 13, 4, 2, '#facc15');
        roundedRect(43, 34, 13, 4, 2, '#facc15');
    }

    ctx.fillStyle = color(skinInfo.snout);
    ctx.beginPath();
    ctx.ellipse(40, 47, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color(skinInfo.nose);
    ctx.beginPath();
    ctx.ellipse(40, 45, 3.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (skinKey === 'captain') {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(40, 65, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(40, 65, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.arc(40, 65, 2.5, 0, Math.PI * 2);
        ctx.fill();
    } else if (skinKey === 'batman') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(40, 65, 4, 0, Math.PI * 2);
        ctx.fill();
    }
}

function createSkinIconButton(skinKey, compact = false) {
    const skinInfo = SKINS[skinKey];
    const unlocked = state.unlockedSkins.includes(skinKey);
    const selected = state.skin === skinKey;
    const canAfford = !unlocked && canAffordSkin(skinInfo);
    const costLabel = getSkinCostLabel(skinInfo);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = unlocked ? skinInfo.name : `${skinInfo.name} — ${costLabel}`;
    btn.setAttribute('aria-label', unlocked ? skinInfo.name : `${skinInfo.name}, ${costLabel}`);
    btn.className = `relative ${compact ? 'h-10' : 'h-14'} rounded-xl border-2 ${selected ? 'border-amber-400 ring-2 ring-amber-300/40' : skinInfo.vip ? 'border-amber-300/60' : canAfford ? 'border-emerald-400' : 'border-white/15'} bg-gradient-to-br ${skinInfo.gradient} shadow-md transition-transform hover:scale-105 flex items-center justify-center overflow-hidden`;

    const preview = document.createElement('canvas');
    preview.width = 80;
    preview.height = 80;
    preview.className = compact ? 'w-7 h-7 rounded-md' : 'w-11 h-11 rounded-lg';
    preview.setAttribute('aria-hidden', 'true');
    drawSkinAvatarIcon(preview, skinInfo, skinKey);
    btn.appendChild(preview);

    if (!unlocked) {
        const lock = document.createElement('span');
        lock.className = 'absolute top-0 right-0.5 text-[10px] drop-shadow';
        lock.textContent = canAfford ? '🔓' : '🔒';
        btn.appendChild(lock);
        if (!compact) {
            const cost = document.createElement('span');
            cost.className = 'absolute bottom-0.5 px-1 rounded bg-slate-950/85 text-[8px] font-black text-amber-300 leading-tight';
            cost.textContent = costLabel;
            btn.appendChild(cost);
        }
    } else if (selected || skinInfo.vip) {
        const badge = document.createElement('span');
        badge.className = 'absolute top-0 right-0.5 text-[10px] drop-shadow';
        badge.textContent = selected ? '✅' : '👑';
        btn.appendChild(badge);
    }

    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleSkinClick(skinKey);
    });
    return btn;
}

function renderSkinShopUI() {
    const menuContainer = document.getElementById('menu-skin-selector');
    const drawerContainer = document.getElementById('skin-selector');
    const selectedPreview = document.getElementById('menu-skin-preview');
    const skinKeys = Object.keys(SKINS);

    if (selectedPreview) {
        const selectedSkin = SKINS[state.skin] || SKINS.chrome;
        drawSkinAvatarIcon(selectedPreview, selectedSkin, state.skin);
        selectedPreview.title = selectedSkin.name;
        selectedPreview.setAttribute('aria-label', selectedSkin.name);
    }

    if (menuContainer) {
        menuContainer.innerHTML = '';
        skinKeys.forEach(key => {
            menuContainer.appendChild(createSkinIconButton(key));
        });
    }

    if (drawerContainer) {
        drawerContainer.innerHTML = '';
        skinKeys.forEach(key => {
            drawerContainer.appendChild(createSkinIconButton(key, true));
        });
    }
    renderBomberWeaponShop();
}

let bomberPreviewRenderer = null;
let bomberPreviewScene = null;
let bomberPreviewCamera = null;
let bomberPreviewModel = null;
let bomberPreviewWeapon = null;

function renderSurvivorWeaponPicker() {
    ['spear', 'bow', 'sword'].forEach(weapon => {
        const button = document.getElementById(`survivor-weapon-${weapon}`);
        if (button) button.setAttribute('aria-pressed', String(state.survivorWeapon === weapon));
    });
    const desc = document.getElementById('survivor-weapon-desc');
    if (desc) desc.textContent = SURV_WEAPONS[state.survivorWeapon].desc;
}

function setSurvivorWeapon(weapon) {
    if (!SURV_WEAPONS[weapon]) return;
    state.survivorWeapon = weapon;
    renderSurvivorWeaponPicker();
    syncShowcaseWeapons();
    saveManager.scheduleSave();
    showToast(L(`${SURV_WEAPONS[weapon].icon} Hiệp khách dùng ${SURV_WEAPONS[weapon].name}`, `${SURV_WEAPONS[weapon].icon} The swordsman wields the ${SURV_WEAPONS[weapon].name}`));
}

function renderBomberWeaponShop() {
    ['bomb', 'electric'].forEach(weapon => {
        const button = document.getElementById(`bomber-weapon-${weapon}`);
        const selected = state.bomberWeapon === weapon;
        button.setAttribute('aria-pressed', String(selected));
        button.className = `relative rounded-lg border px-2 py-2 text-left text-xs font-bold ${
            selected ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100' : 'border-white/15 bg-slate-900/70 text-slate-200'
        }`;
    });
    const canvas = document.getElementById('bomber-weapon-preview');
    canvas.setAttribute('aria-label', state.bomberWeapon === 'electric'
        ? L('Mô hình 3D máy chích điện đang chọn', '3D model of the selected stun gun')
        : L('Mô hình 3D bom thường đang chọn', '3D model of the selected classic bomb'));
    if (!bomberPreviewScene || bomberPreviewWeapon === state.bomberWeapon) return;
    if (bomberPreviewModel) {
        bomberPreviewScene.remove(bomberPreviewModel);
        disposeBomberOverlay(bomberPreviewModel);
    }
    bomberPreviewModel = createBomberWeaponModel(state.bomberWeapon);
    bomberPreviewScene.add(bomberPreviewModel);
    bomberPreviewWeapon = state.bomberWeapon;
}

function initializeBomberWeaponPreview() {
    if (bomberPreviewRenderer) return;
    bomberPreviewRenderer = new THREE.WebGLRenderer({ canvas: document.getElementById('bomber-weapon-preview'), alpha: true, antialias: true });
    bomberPreviewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    bomberPreviewRenderer.setSize(360, 160, false);
    bomberPreviewScene = new THREE.Scene();
    bomberPreviewCamera = new THREE.PerspectiveCamera(36, 360 / 160, 0.1, 50);
    bomberPreviewCamera.position.set(3.4, 3.2, 6);
    bomberPreviewCamera.lookAt(0, 1, 0);
    bomberPreviewScene.add(new THREE.AmbientLight(0xffffff, 1.8));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(3, 5, 4);
    bomberPreviewScene.add(light);
    renderBomberWeaponShop();
}

['bomb', 'electric'].forEach(weapon => {
    document.getElementById(`bomber-weapon-${weapon}`).addEventListener('click', () => {
        state.bomberWeapon = weapon;
        renderBomberWeaponShop();
        saveManager.scheduleSave();
        showToast(weapon === 'electric' ? L('⚡ Đã chọn máy chích điện cho Boom!', '⚡ Stun gun selected for Boom!') : L('💣 Đã chọn bom thường cho Boom!', '💣 Classic bomb selected for Boom!'));
    });
});
