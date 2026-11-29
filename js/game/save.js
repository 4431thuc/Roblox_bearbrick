'use strict';
// LocalSaveManager: lưu/nạp localStorage, xuất/nhập JSON, xóa dữ liệu (payload version ở buildPayload).

// ==========================================
// LOCAL SAVE MANAGER (LocalStorage + JSON File Export/Import)
// ==========================================
const DEFAULT_UNLOCKED_SKINS = ['chrome', 'cyber', 'maczt', 'hiepkhach'];

class LocalSaveManager {
    constructor() {
        this.STORAGE_KEY = 'roblox_bearbrick_3d_save_v4';
        this.debounceTimer = null;
        this.menuSaveTimeEl = document.getElementById('menu-save-time');
    }

    buildPayload() {
        return {
            version: 13,
            game: 'Roblox Bearbrick 3D World',
            savedAt: new Date().toISOString(),
            backgroundTheme: state.backgroundTheme,
            climbMapLevels: { ...state.climbMapLevels },
            huntMapLevels: { ...state.huntMapLevels },
            bomberMapLevel: state.bomberMapLevels.map1,
            bomberMapLevels: { ...state.bomberMapLevels },
            bomberWeapon: state.bomberWeapon,
            survivorWeapon: state.survivorWeapon,
            survivorWins: { ...state.survivorWins },
            survivorWeaponOwned: JSON.parse(JSON.stringify(state.survivorWeaponOwned)),
            survivorWeaponEquipped: { ...state.survivorWeaponEquipped },
            skin: state.skin || 'chrome',
            unlockedSkins: Array.isArray(state.unlockedSkins) ? [...state.unlockedSkins] : [...DEFAULT_UNLOCKED_SKINS],
            weaponMode: state.weaponMode || 'plasma',
            muted: Boolean(sound.muted),
            totalStarsAllTime: Number(state.totalStarsAllTime) || 0,
            runnerCoinBank: Math.max(0, Math.floor(Number(state.runnerCoinBank) || 0)) % 20,
            totalTargetsAllTime: Number(state.totalTargetsAllTime) || 0,
            completedMaps: { ...state.completedMaps }
        };
    }

    formatTimeLabel(isoStr) {
        if (!isoStr) return 'Tự động lưu Local';
        try {
            const d = new Date(isoStr);
            if (isNaN(d.getTime())) return 'Đã lưu cục bộ';
            const hh = String(d.getHours()).padStart(2, '0');
            const mm = String(d.getMinutes()).padStart(2, '0');
            return `Đã lưu: ${hh}:${mm}`;
        } catch {
            return 'Đã lưu cục bộ';
        }
    }

    saveNow(silent = true) {
        try {
            const payload = this.buildPayload();
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payload));
            if (this.menuSaveTimeEl) this.menuSaveTimeEl.textContent = this.formatTimeLabel(payload.savedAt);
            if (!silent) showToast('💾 Đã lưu tiến trình game!');
            return true;
        } catch (err) {
            if (!silent) showToast('⚠️ Không thể lưu vào trình duyệt!');
            return false;
        }
    }

    scheduleSave(delayMs = 400) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => this.saveNow(true), delayMs);
    }

    applyLoadedData(data) {
        if (!data || typeof data !== 'object') return false;

        setBackgroundTheme(data.backgroundTheme, false);
        const legacyClimbMap1Cleared = Boolean(data.completedMaps && data.completedMaps.climb_map1);
        const legacyClimbMap2Cleared = Boolean(data.completedMaps && data.completedMaps.climb_map2);
        const legacyHuntCleared = Boolean(data.completedMaps && data.completedMaps.hunt_mode);
        const legacyBomberCleared = Boolean(data.completedMaps && data.completedMaps.bomber_map1);
        const normalizeLevel = value => {
            const level = Number(value);
            return Number.isFinite(level) && level >= 1 ? Math.floor(level) : 1;
        };
        if (data.climbMapLevels && typeof data.climbMapLevels === 'object') {
            state.climbMapLevels = {
                map1: normalizeLevel(data.climbMapLevels.map1),
                map2: normalizeLevel(data.climbMapLevels.map2)
            };
        } else {
            state.climbMapLevels = {
                map1: legacyClimbMap1Cleared ? 2 : 1,
                map2: legacyClimbMap2Cleared ? 2 : 1
            };
        }
        if (data.huntMapLevels && typeof data.huntMapLevels === 'object') {
            state.huntMapLevels = {
                map1: normalizeLevel(data.huntMapLevels.map1),
                map2: normalizeLevel(data.huntMapLevels.map2)
            };
        } else {
            state.huntMapLevels = { map1: legacyHuntCleared ? 2 : 1, map2: 1 };
        }
        const oldBomberLevel = data.bomberMapLevel !== undefined && data.bomberMapLevel !== null
            ? normalizeLevel(data.bomberMapLevel) : legacyBomberCleared ? 2 : 1;
        state.bomberMapLevels = data.bomberMapLevels && typeof data.bomberMapLevels === 'object'
            ? { map1: normalizeLevel(data.bomberMapLevels.map1), map2: normalizeLevel(data.bomberMapLevels.map2) }
            : { map1: oldBomberLevel, map2: 1 };
        state.bomberMapId = 'map1';
        state.bomberMapLevel = state.bomberMapLevels.map1;
        state.bomberWeapon = data.bomberWeapon === 'electric' ? 'electric' : 'bomb';
        state.survivorWeapon = ['spear', 'bow', 'sword'].includes(data.survivorWeapon) ? data.survivorWeapon : 'spear';
        state.survivorWeaponOwned = {};
        state.survivorWeaponEquipped = {};
        Object.keys(SURV_WEAPON_SKINS).forEach(weapon => {
            const keys = Object.keys(SURV_WEAPON_SKINS[weapon]);
            const savedOwned = data.survivorWeaponOwned && Array.isArray(data.survivorWeaponOwned[weapon]) ? data.survivorWeaponOwned[weapon] : [];
            const owned = Array.from(new Set([keys[0], ...savedOwned.filter(k => keys.includes(k))]));
            const savedEquipped = data.survivorWeaponEquipped ? data.survivorWeaponEquipped[weapon] : null;
            state.survivorWeaponOwned[weapon] = owned;
            state.survivorWeaponEquipped[weapon] = owned.includes(savedEquipped) ? savedEquipped : keys[0];
        });
        const normalizeWins = value => Math.max(0, Math.floor(Number(value) || 0));
        state.survivorWins = data.survivorWins && typeof data.survivorWins === 'object'
            ? { map1: normalizeWins(data.survivorWins.map1), map2: normalizeWins(data.survivorWins.map2) }
            : { map1: 0, map2: 0 };

        const hasPaidVipUnlocks = Number(data.version) >= 5;
        const savedUnlockedSkins = Array.isArray(data.unlockedSkins)
            ? data.unlockedSkins.filter(key => SKINS[key] && (!SKINS[key].vip || DEFAULT_UNLOCKED_SKINS.includes(key) || hasPaidVipUnlocks))
            : [];
        state.unlockedSkins = Array.from(new Set([...DEFAULT_UNLOCKED_SKINS, ...savedUnlockedSkins]));

        const validSkin = data.skin && SKINS[data.skin] && state.unlockedSkins.includes(data.skin) ? data.skin : 'chrome';
        applySkinSelection(validSkin, true);

        const validMode = data.weaponMode === 'lightning' ? 'lightning' : 'plasma';
        setWeaponMode(validMode, true);

        if (typeof data.muted === 'boolean') {
            sound.muted = data.muted;
            syncAudioLabels();
        }

        state.totalStarsAllTime = Math.max(0, Number(data.totalStarsAllTime) || 0);
        state.runnerCoinBank = Math.max(0, Math.floor(Number(data.runnerCoinBank) || 0)) % 20;
        state.totalTargetsAllTime = Math.max(0, Number(data.totalTargetsAllTime) || 0);
        if (data.completedMaps && typeof data.completedMaps === 'object') {
            state.completedMaps.climb_map1 = Boolean(data.completedMaps.climb_map1) || state.climbMapLevels.map1 > 1;
            state.completedMaps.climb_map2 = Boolean(data.completedMaps.climb_map2) || state.climbMapLevels.map2 > 1;
            state.completedMaps.hunt_mode = Boolean(data.completedMaps.hunt_mode) ||
                state.huntMapLevels.map1 > 1 || state.huntMapLevels.map2 > 1;
            state.completedMaps.bomber_map1 = Boolean(data.completedMaps.bomber_map1) || state.bomberMapLevels.map1 > 1;
            state.completedMaps.bomber_map2 = Boolean(data.completedMaps.bomber_map2) || state.bomberMapLevels.map2 > 1;
        } else {
            state.completedMaps.climb_map1 = state.climbMapLevels.map1 > 1;
            state.completedMaps.climb_map2 = state.climbMapLevels.map2 > 1;
            state.completedMaps.hunt_mode = state.huntMapLevels.map1 > 1 || state.huntMapLevels.map2 > 1;
            state.completedMaps.bomber_map1 = state.bomberMapLevels.map1 > 1;
            state.completedMaps.bomber_map2 = state.bomberMapLevels.map2 > 1;
        }
        if (this.menuSaveTimeEl) this.menuSaveTimeEl.textContent = this.formatTimeLabel(data.savedAt);
        updateMenuStatsUI();
        return true;
    }

    loadFromStorage() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) return false;
            return this.applyLoadedData(JSON.parse(raw));
        } catch {
            return false;
        }
    }

    exportToJsonFile() {
        try {
            const payload = this.buildPayload();
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payload));
            // Cờ công sở lưu ở key riêng (bb-office-*); chỉ gộp vào file JSON xuất ra
            payload.officeChess = officeSaveData();
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'roblox-bearbrick-save.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast('⬇️ Đã tải file roblox-bearbrick-save.json!');
        } catch {
            showToast('❌ Lỗi khi xuất file JSON!');
        }
    }

    importFromJsonFile(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const parsed = JSON.parse(e.target.result);
                if (this.applyLoadedData(parsed)) {
                    if (parsed.officeChess) officeLoadSaveData(parsed.officeChess);
                    updateMenuStatsUI();
                    this.saveNow(true);
                    showToast('⬆️ Đã nạp dữ liệu JSON thành công!');
                } else {
                    showToast('❌ File JSON không hợp lệ!');
                }
            } catch {
                showToast('❌ File JSON bị lỗi!');
            }
        };
        reader.readAsText(file);
    }

    resetAllData() {
        try { localStorage.removeItem(this.STORAGE_KEY); } catch {}
        officeResetData(); // Cờ công sở: huy chương, skin, thành tích, ván dở
        setBackgroundTheme('galaxy', false, true);
        state.totalStarsAllTime = 0;
        state.totalTargetsAllTime = 0;
        state.runnerCoinBank = 0;
        state.climbMapLevels = { map1: 1, map2: 1 };
        state.climbLevel = 1;
        state.huntMapLevels = { map1: 1, map2: 1 };
        state.huntMapId = 'map1';
        state.huntLevel = 1;
        state.huntGoal = 15;
        state.bomberMapLevel = 1;
        state.bomberMapId = 'map1';
        state.bomberMapLevels = { map1: 1, map2: 1 };
        state.bomberWeapon = 'bomb';
        state.survivorWeapon = 'spear';
        state.survivorWins = { map1: 0, map2: 0 };
        state.survivorWeaponOwned = { spear: ['azure'], bow: ['wood'], sword: ['steel'] };
        state.survivorWeaponEquipped = { spear: 'azure', bow: 'wood', sword: 'steel' };
        state.unlockedSkins = [...DEFAULT_UNLOCKED_SKINS];
        state.completedMaps = { climb_map1: false, climb_map2: false, hunt_mode: false, bomber_map1: false, bomber_map2: false };
        applySkinSelection('chrome', true);
        setWeaponMode('plasma', true);
        updateMenuStatsUI();
        if (this.menuSaveTimeEl) this.menuSaveTimeEl.textContent = 'Đã xóa dữ liệu';
        showToast('🗑️ Đã xóa dữ liệu lưu & đặt lại thành tích!');
    }
}

const saveManager = new LocalSaveManager();
