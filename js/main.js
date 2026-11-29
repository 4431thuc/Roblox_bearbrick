'use strict';
// Vòng lặp animate(), resize, nạp save, vào sảnh và gắn sự kiện panel khi trang đã tải.

// ==========================================
// 10. MAIN ANIMATION LOOP & INITIALIZATION
// ==========================================
window.addEventListener('resize', () => {
    perspectiveCamera.aspect = window.innerWidth / window.innerHeight;
    perspectiveCamera.updateProjectionMatrix();
    if (camera === bomberCamera) updateBomberCamera();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

saveManager.loadFromStorage();
setBackgroundTheme(state.backgroundTheme, false);
enterMainMenu();

// Đổi ngôn ngữ (js/core/i18n.js): vẽ lại chữ do JS sinh ở sảnh chính; chữ tĩnh trong HTML do applyDomLang() lo
onLangChange(() => {
    syncAudioLabels();
    setWeaponMode(state.weaponMode, true);
    updateMenuStatsUI();
});
document.getElementById('menu-btn-lang').addEventListener('click', () => {
    toggleLang();
    showToast(L('🌐 Đã chuyển sang Tiếng Việt', '🌐 Switched to English'));
});
syncLangUI();

const clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsedTime = clock.getElapsedTime();
    // Cờ công sở có renderer riêng (js/modes/office/): khi đang mở thì game chính không cập nhật, không vẽ
    if (state.screen === 'office') return;

    if (!state.isPaused) {
        updateSpaceBackdrop(dt, elapsedTime);
        if (state.screen === 'menu' && !state.isDragging) {
            state.menuTurntableYaw += dt * 0.18;
        }
        updateDynamicObstacles(dt, elapsedTime);
        const speed = updatePhysics(dt);
        updateBomberVisuals(dt);
        updateSurvivorWorld(dt);
        updateResultPresentation();
        player.animate(
            dt,
            speed,
            state.isGrounded,
            state.vel.y,
            elapsedTime,
            state.aimPitch,
            state.isAimingBomb,
            state.screen === 'menu'
        );
        updateBombAimPreview();
        updateProjectiles(dt, elapsedTime);
        updateCollectibles(elapsedTime);
        updateCamera();
        renderMiniMap(elapsedTime);
    }

    renderer.render(scene, camera);
    if (bomberPreviewRenderer && state.screen === 'menu' &&
        !document.getElementById('menu-skin-shop-panel').classList.contains('hidden') &&
        !document.getElementById('skin-shop-panel-weapons').classList.contains('hidden')) {
        bomberPreviewModel.rotation.y += dt * 0.8;
        bomberPreviewRenderer.render(bomberPreviewScene, bomberPreviewCamera);
    }
}

// Khởi động sau khi trang đã tải xong (an toàn cả khi sự kiện load đã xảy ra).
function onAppLoaded() {
    animate();
    window.addEventListener('pointerdown', () => sound.init(), { once: true });

    [
        { id: 'btn-background-galaxy', theme: 'galaxy' },
        { id: 'btn-background-noel', theme: 'noel' }
    ].forEach(({ id, theme }) => {
        document.getElementById(id).addEventListener('click', () => setBackgroundTheme(theme, true, true));
    });

    const menuPanels = [
        { buttonId: 'btn-toggle-background', panelId: 'background-theme-panel', iconId: 'background-toggle-icon' },
        { buttonId: 'btn-toggle-skin-shop', panelId: 'menu-skin-shop-panel', iconId: 'skin-shop-toggle-icon' },
        { buttonId: 'btn-toggle-game-modes', panelId: 'menu-game-modes-panel', iconId: 'game-modes-toggle-icon' }
    ];
    const dragHint = document.getElementById('menu-drag-hint');
    const updateDragHintVisibility = () => {
        const anyPanelOpen = menuPanels.some(({ panelId }) =>
            !document.getElementById(panelId).classList.contains('hidden')
        );
        dragHint.classList.toggle('hidden', anyPanelOpen);
    };

    menuPanels.forEach(menuPanel => {
        const button = document.getElementById(menuPanel.buttonId);
        button.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            const shouldOpen = document.getElementById(menuPanel.panelId).classList.contains('hidden');
            menuPanels.forEach(item => {
                const isOpen = shouldOpen && item.panelId === menuPanel.panelId;
                document.getElementById(item.panelId).classList.toggle('hidden', !isOpen);
                document.getElementById(item.buttonId).setAttribute('aria-expanded', String(isOpen));
                document.getElementById(item.iconId).textContent = isOpen ? '▲' : '▼';
            });
            updateDragHintVisibility();
        });
    });
    updateDragHintVisibility();

    const skinShopTabs = [
        { id: 'skins', button: 'skin-shop-tab-skins', panel: 'skin-shop-panel-skins' },
        { id: 'accessories', button: 'skin-shop-tab-accessories', panel: 'skin-shop-panel-accessories' },
        { id: 'weapons', button: 'skin-shop-tab-weapons', panel: 'skin-shop-panel-weapons' }
    ];
    skinShopTabs.forEach(tab => {
        const button = document.getElementById(tab.button);
        if (!button) return;
        button.addEventListener('click', () => {
            skinShopTabs.forEach(item => {
                const selected = item.id === tab.id;
                const tabButton = document.getElementById(item.button);
                const tabPanel = document.getElementById(item.panel);
                if (!tabButton || !tabPanel) return;
                tabButton.setAttribute('aria-selected', String(selected));
                tabButton.className = selected
                    ? 'rounded-lg border border-amber-400/50 bg-amber-500/20 text-amber-200 px-2 py-1.5 text-[10px] sm:text-xs font-bold transition'
                    : 'rounded-lg border border-white/10 bg-slate-950/40 text-slate-300 px-2 py-1.5 text-[10px] sm:text-xs font-bold transition';
                tabPanel.classList.toggle('hidden', !selected);
            });
            if (tab.id === 'weapons') initializeBomberWeaponPreview();
        });
    });
}
if (document.readyState === 'complete') onAppLoaded();
else window.addEventListener('load', onAppLoaded);
