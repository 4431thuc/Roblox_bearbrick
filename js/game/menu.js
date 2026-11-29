'use strict';
// Sảnh: tab chế độ, hình minh họa, thẻ map + nút ▶ Vào chơi, hộp chi tiết map, âm thanh, chọn skin/vũ khí, nút lưu.

// Menu & HUD Button Bindings
// Thứ tự tab ở sảnh (cũng là thứ tự di chuyển bằng phím mũi tên). Tab đầu tiên được chọn sẵn.
const modeTabs = ['survivor', 'office', 'climb', 'bomber', 'hunt', 'runner'];
function selectModeTab(mode, focus = false) {
    modeTabs.forEach(id => {
        const selected = id === mode;
        const tab = document.getElementById(`mode-tab-${id}`);
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        document.getElementById(`mode-panel-${id}`).classList.toggle('hidden', !selected);
        if (selected && focus) tab.focus();
    });
}
modeTabs.forEach((mode, index) => {
    const tab = document.getElementById(`mode-tab-${mode}`);
    tab.addEventListener('click', () => selectModeTab(mode));
    tab.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % modeTabs.length;
        else if (event.key === 'ArrowLeft') next = (index + modeTabs.length - 1) % modeTabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = modeTabs.length - 1;
        else return;
        event.preventDefault();
        selectModeTab(modeTabs[next], true);
    });
});

function drawModeArt(mode) {
    const ctx = document.getElementById(`mode-art-${mode}`).getContext('2d');
    const colors = {
        climb: ['#172554', '#312e81'],
        hunt: ['#1e1b4b', '#4c1d3c'],
        runner: ['#042f2e', '#164e63'],
        bomber: ['#431407', '#713f12'],
        survivor: ['#14532d', '#3b0764'],
        office: ['#0c4a6e', '#3f1d4b']
    };
    const gradient = ctx.createLinearGradient(0, 0, 600, 180);
    gradient.addColorStop(0, colors[mode][0]);
    gradient.addColorStop(1, colors[mode][1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 600, 180);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (const [x, y] of [[35, 29], [98, 52], [170, 23], [275, 38], [365, 20], [465, 45], [560, 24]]) {
        ctx.fillRect(x, y, 3, 3);
    }
    if (mode === 'climb') {
        [[35, 142], [130, 116], [230, 91], [330, 66], [430, 42]].forEach(([x, y], i) => {
            ctx.fillStyle = ['#38bdf8', '#818cf8', '#c084fc', '#f472b6', '#fbbf24'][i];
            ctx.fillRect(x, y, 80, 14);
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.fillRect(x, y, 80, 3);
        });
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath(); ctx.moveTo(468, 16); ctx.lineTo(480, 27); ctx.lineTo(468, 38); ctx.lineTo(456, 27); ctx.fill();
    } else if (mode === 'hunt') {
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(80, 140); ctx.lineTo(80, 46); ctx.lineTo(220, 46); ctx.lineTo(220, 105); ctx.lineTo(315, 105); ctx.moveTo(360, 40); ctx.lineTo(360, 140); ctx.lineTo(520, 140); ctx.stroke();
        ctx.fillStyle = '#fda4af';
        ctx.beginPath(); ctx.arc(455, 78, 35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff1f2';
        ctx.beginPath(); ctx.arc(455, 78, 23, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e11d48';
        ctx.beginPath(); ctx.arc(455, 78, 11, 0, Math.PI * 2); ctx.fill();
    } else if (mode === 'runner') {
        // Side view: three lanes, a spike pit, a platform with a ramp and coins.
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 70, 600, 110);
        ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2;
        for (const y of [106, 142]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(600, y); ctx.stroke(); }
        ctx.fillStyle = '#12060a'; ctx.fillRect(215, 70, 110, 110);
        ctx.fillStyle = '#e5e7eb';
        for (let x = 219; x < 321; x += 14) { ctx.beginPath(); ctx.moveTo(x, 180); ctx.lineTo(x + 7, 138); ctx.lineTo(x + 14, 180); ctx.fill(); }
        ctx.fillStyle = '#f43f5e'; ctx.fillRect(213, 70, 4, 110); ctx.fillRect(323, 70, 4, 110);
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(390, 98, 70, 34);
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.moveTo(460, 98); ctx.lineTo(540, 132); ctx.lineTo(460, 132); ctx.fill();
        ctx.fillStyle = '#fbbf24';
        for (const [cx, cy] of [[60, 124], [95, 124], [130, 124], [240, 56], [270, 46], [300, 56], [405, 84], [430, 84]]) {
            ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#fb7185'; ctx.fillRect(150, 100, 22, 30);
    } else if (mode === 'survivor') {
        // Đồng cỏ, sông, hiệp khách ở giữa, quái kéo tới từ 4 phía.
        ctx.fillStyle = '#166534'; ctx.fillRect(0, 0, 600, 180);
        ctx.fillStyle = '#b08452'; ctx.fillRect(282, 0, 36, 180);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.moveTo(0, 128);
        for (let x = 0; x <= 600; x += 20) ctx.lineTo(x, 132 + Math.sin(x / 40) * 10);
        for (let x = 600; x >= 0; x -= 20) ctx.lineTo(x, 150 + Math.sin(x / 40) * 10);
        ctx.fill();
        ctx.fillStyle = '#92400e'; ctx.fillRect(276, 122, 48, 36);
        for (const [tx, ty, c] of [[60, 50, '#22c55e'], [130, 30, '#f9a8d4'], [470, 40, '#22c55e'], [540, 70, '#f9a8d4'], [420, 100, '#15803d']]) {
            ctx.fillStyle = c; ctx.beginPath(); ctx.arc(tx, ty, 20, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(103,232,249,0.5)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(300, 82, 46, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#f1f5f9'; ctx.fillRect(288, 66, 24, 30);
        ctx.fillStyle = '#fef3c7'; ctx.fillRect(286, 46, 28, 22);
        ctx.fillStyle = '#7c3aed'; ctx.fillRect(286, 50, 28, 5);
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(300, 42, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(306, 92); ctx.lineTo(352, 40); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        for (const [ex, ey] of [[200, 80], [400, 84], [300, 12], [175, 120], [430, 30], [240, 30]]) {
            ctx.fillRect(ex - 9, ey - 9, 18, 18);
            ctx.fillStyle = '#fde047'; ctx.fillRect(ex - 6, ey - 4, 12, 3); ctx.fillStyle = '#ef4444';
        }
        ctx.fillStyle = '#16a34a';
        ctx.beginPath(); ctx.arc(520, 140, 9, 0, Math.PI * 2); ctx.arc(538, 136, 8, 0, Math.PI * 2); ctx.arc(554, 140, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.arc(360, 60, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.arc(245, 85, 8, 0, Math.PI * 2); ctx.fill();
    } else if (mode === 'office') {
        // bàn cờ 7 cột: nửa trên đối thủ, nửa dưới đội ta, vạch băng vàng ở giữa, vài Bearbrick nhân viên
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 7; col++) {
                ctx.fillStyle = row < 2 ? ((row + col) % 2 ? '#7c3a46' : '#9a4a57') : ((row + col) % 2 ? '#1e6f8f' : '#2a86a8');
                ctx.fillRect(160 + col * 40, 14 + row * 38, 38, 36);
            }
        }
        ctx.fillStyle = '#facc15'; ctx.fillRect(160, 88, 278, 4);
        const bear = (x, y, body, head) => {
            ctx.fillStyle = head; ctx.beginPath(); ctx.arc(x - 9, y - 22, 5, 0, Math.PI * 2); ctx.arc(x + 9, y - 22, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillRect(x - 12, y - 22, 24, 18);
            ctx.fillStyle = body; ctx.fillRect(x - 9, y - 4, 18, 14);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 6, y - 16, 3, 3); ctx.fillRect(x + 3, y - 16, 3, 3);
        };
        bear(200, 70, '#ef4444', '#fde68a'); bear(320, 66, '#7c3aed', '#fef3c7'); bear(400, 72, '#f97316', '#d6a77a');
        bear(220, 150, '#0ea5e9', '#fef3c7'); bear(300, 154, '#22c55e', '#e7c39a'); bear(380, 150, '#eab308', '#fde68a');
        ctx.fillStyle = '#fbbf24'; ctx.font = '900 18px Inter, sans-serif'; ctx.fillText('★★', 285, 120);
    } else {
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 7; col++) {
                ctx.fillStyle = (row + col) % 2 ? '#a3a87a' : '#d9dfb2';
                ctx.fillRect(150 + col * 44, 25 + row * 44, 42, 42);
                if (row === 1 && col % 2 === 1) {
                    ctx.fillStyle = '#64748b'; ctx.fillRect(154 + col * 44, 29 + row * 44, 34, 34);
                }
            }
        }
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(260, 91, 20, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(265, 72); ctx.lineTo(274, 61); ctx.lineTo(283, 64); ctx.stroke();
        ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.arc(286, 61, 5, 0, Math.PI * 2); ctx.fill();
    }
}
modeTabs.forEach(drawModeArt);

const mapChoices = [
    { button: 'btn-start-climb-1', mode: 'climb', map: 'map1', modeName: 'Leo map', title: 'Map 1: Tháp Không Gian', progress: 'climb-map1-progress', description: 'Vượt chướng ngại, leo lên đỉnh và nhặt đủ gem. Đứng im hoặc vào hồ nước để hồi máu.' },
    { button: 'btn-start-climb-2', mode: 'climb', map: 'map2', modeName: 'Leo map', title: 'Map 2: Pháo Đài Không Gian', progress: 'climb-map2-progress', description: 'Leo qua pháo đài với ray trượt và vòng xoay, thu thập gem để chiến thắng.' },
    { button: 'btn-start-hunt-map1', mode: 'hunt', map: 'map1', modeName: 'Săn bia', title: 'Map 1: Mê Cung Cổ Điển', progress: 'hunt-map1-progress', description: 'Tìm và bắn các bia đứng yên trước khi chúng phát nổ. Chiến thắng tăng độ khó và số bia.' },
    { button: 'btn-start-hunt-map2', mode: 'hunt', map: 'map2', modeName: 'Săn bia', title: 'Map 2: Mê Cung Chuyển Động', progress: 'hunt-map2-progress', description: 'Săn các bia di chuyển chậm trong mê cung. Hạ đủ bia trước khi chúng phát nổ.' },
    { button: 'btn-start-runner', mode: 'runner', map: 'map1', modeName: 'Chạy vô tận', title: 'Đường Chạy Vô Tận', description: 'Chạy ngang 3 làn, vuốt đổi làn, chạm để nhảy qua hố chông và leo bục, dốc. 20 vòng tròn = 1 Gem.', details: 'Vuốt lên/xuống đổi làn • Chạm bất kỳ đâu để nhảy • Nhặt 💥 để tông phá, 🌉 để ủi qua hố' },
    { button: 'btn-start-bomber-map1', mode: 'bomber', map: 'map1', modeName: 'Bomber Adventure', title: 'Map 1: Đảo Bomber', progress: 'bomber-map1-progress', description: 'Đặt bom hạ quái, tìm nâng cấp và đối đầu Boss. Bom nổ theo bốn hướng: hãy chạy khỏi vùng nổ!' },
    { button: 'btn-start-bomber-map2', mode: 'bomber', map: 'map2', modeName: 'Bomber Adventure', title: 'Map 2: Đảo Nước', progress: 'bomber-map2-progress', description: 'Vũng nước chặn đường đi nhưng bom và tia điện có thể nổ xuyên qua.' },
    { button: 'btn-start-office', mode: 'office', map: 'map1', modeName: 'Cờ công sở', title: 'Cờ Công Sở: Đấu 7 doanh nghiệp', progress: 'office-progress', description: 'Auto chess bối cảnh văn phòng: mua tướng từ thẻ CV, xếp lên sàn 7×4, ghép 3 bản thành 1 sao cao hơn, kích tộc hệ ngành và vai trò. Hai đội tự đánh; công ty còn trụ lại cuối cùng thắng. Có sảnh riêng, cửa hàng skin và thành tích.' },
    { button: 'btn-start-survivor-map1', mode: 'survivor', map: 'map1', modeName: 'Hiệp Khách Sinh Tồn', title: 'Level 1: Thảo Nguyên Giang Hồ', progress: 'survivor-map1-progress', description: 'Đứng giữa đồng cỏ vô tận, quái kéo tới từ tứ phương. Chỉ cần di chuyển: hiệp khách tự đánh thường và ra chiêu. Hạ quái nhặt EXP, lên cấp chọn 1/3 thẻ: Hỏa, Băng, Phong, Thủy, Lôi, Thổ hoặc nâng sát thương, tốc đánh, tầm, phạm vi... Vượt 15 ải (Boss ở ải 5, 10, 15) để thắng. Mỗi ải +1~3 💎.' },
    { button: 'btn-start-survivor-map2', mode: 'survivor', map: 'map2', modeName: 'Hiệp Khách Sinh Tồn', title: 'Level 2: Rừng Phong Huyết Lang', progress: 'survivor-map2-progress', description: 'Rừng phong đỏ: quái nhiều máu hơn (x1.8), đánh đau hơn (x1.5), chạy nhanh hơn và có thêm Man Tướng khổng lồ cùng Hỏa Dược Quỷ tự nổ. Mỗi ải +2~3 💎.' }
];
// Bản tiếng Anh của thẻ map: i18nData tráo các trường này khi đổi ngôn ngữ (js/core/i18n.js)
const MAP_CHOICES_EN = {
    'btn-start-climb-1': { modeName: 'Climb', title: 'Map 1: Sky Tower', description: 'Get past obstacles, climb to the top and collect every gem. Stand still or step into the pool to heal.' },
    'btn-start-climb-2': { modeName: 'Climb', title: 'Map 2: Sky Fortress', description: 'Climb the fortress past sliding rails and spinners, collecting gems to win.' },
    'btn-start-hunt-map1': { modeName: 'Target Hunt', title: 'Map 1: Classic Maze', description: 'Find and shoot the standing targets before they explode. Each win raises the difficulty and the target count.' },
    'btn-start-hunt-map2': { modeName: 'Target Hunt', title: 'Map 2: Moving Maze', description: 'Hunt slowly moving targets in the maze. Hit enough of them before they explode.' },
    'btn-start-runner': { modeName: 'Endless Run', title: 'Endless Runway', description: 'Run across 3 lanes: swipe to switch lanes, tap to jump over spike pits and climb ledges and ramps. 20 rings = 1 Gem.', details: 'Swipe up/down to switch lanes • Tap anywhere to jump • Grab 💥 to smash through, 🌉 to bridge pits' },
    'btn-start-bomber-map1': { title: 'Map 1: Bomber Island', description: 'Place bombs to defeat monsters, find upgrades and face the Boss. Bombs blast in four directions: get out of the way!' },
    'btn-start-bomber-map2': { title: 'Map 2: Water Island', description: 'Puddles block the way, but bombs and electric bolts blast right through them.' },
    'btn-start-office': { modeName: 'Office Chess', title: 'Office Chess: Take on 7 companies', description: 'Auto chess in an office: hire units from CV cards, place them on a 7×4 floor, merge 3 copies into a higher star and activate trade and role traits. Both teams fight on their own; the last company standing wins. Has its own lobby, skin shop and achievements.' },
    'btn-start-survivor-map1': { modeName: 'Wandering Swordsman Survivor', title: 'Level 1: Jianghu Grassland', description: 'Stand in an endless meadow as monsters close in from every side. Just move: the swordsman attacks and casts skills on his own. Defeat monsters for EXP; on level up pick 1 of 3 cards: Fire, Ice, Wind, Water, Thunder, Earth, or boosts to damage, attack speed, range, area... Clear 15 waves (Bosses at waves 5, 10, 15) to win. Each wave gives +1~3 💎.' },
    'btn-start-survivor-map2': { modeName: 'Wandering Swordsman Survivor', title: 'Level 2: Blood Wolf Maple Forest', description: 'Red maple forest: monsters have more HP (x1.8), hit harder (x1.5), run faster, and giant Barbarian Generals and self-destructing Powder Demons join in. Each wave gives +2~3 💎.' }
};
mapChoices.forEach(c => i18nData(c, MAP_CHOICES_EN[c.button]));
const mapPlayLabel = choice => `${L('Vào chơi', 'Play')} ${choice.title}`;
onLangChange(() => mapChoices.forEach(c => {
    const b = document.getElementById(`${c.button}-play`);
    if (b) b.setAttribute('aria-label', mapPlayLabel(c));
}));
const mapInfoModal = document.getElementById('map-info-modal');
let selectedMap = null;
function closeMapInfo(restoreFocus = true) {
    mapInfoModal.classList.add('hidden');
    if (restoreFocus && selectedMap) document.getElementById(selectedMap.button).focus();
    selectedMap = null;
}
// Vào game thật sự chỉ qua nút ▶ Vào chơi (trên thẻ map hoặc trong hộp chi tiết).
function launchMapChoice(choice) {
    if (!choice) return;
    if (choice.mode === 'survivor' && choice.map === 'map2' && (state.survivorWins.map1 || 0) < 1) {
        sound.playDamage();
        showToast(L('🔒 Hãy vượt 15 ải Level 1 để mở khóa Level 2!', '🔒 Clear all 15 waves of Level 1 to unlock Level 2!'));
        return;
    }
    closeMapInfo(false);
    if (choice.mode === 'office') {
        officeEnter(); // js/modes/office/main.js: sảnh riêng của Cờ công sở
        return;
    }
    startGameMode(choice.mode, choice.map);
}
mapChoices.forEach(choice => {
    const infoButton = document.getElementById(choice.button);
    const card = document.createElement('div');
    card.className = 'mode-map-card';
    infoButton.parentNode.insertBefore(card, infoButton);
    card.appendChild(infoButton);
    const hint = document.createElement('span');
    hint.className = 'mode-map-info-hint';
    hint.textContent = L('ⓘ Xem chi tiết', 'ⓘ Details');
    infoButton.appendChild(hint);
    const playButton = document.createElement('button');
    playButton.type = 'button';
    playButton.id = `${choice.button}-play`;
    playButton.className = 'mode-play-button';
    playButton.textContent = L('▶ Vào chơi', '▶ Play');
    playButton.setAttribute('aria-label', mapPlayLabel(choice));
    playButton.addEventListener('click', event => {
        event.stopPropagation();
        launchMapChoice(choice);
    });
    card.appendChild(playButton);
    infoButton.addEventListener('click', () => {
        selectedMap = choice;
        document.getElementById('map-info-mode').textContent = choice.modeName;
        document.getElementById('map-info-title').textContent = choice.title;
        document.getElementById('map-info-description').textContent = choice.description;
        document.getElementById('map-info-progress').textContent = choice.progress
            ? document.getElementById(choice.progress).textContent : choice.details;
        mapInfoModal.classList.remove('hidden');
        document.getElementById('map-info-play').focus();
    });
});
document.getElementById('map-info-close').addEventListener('click', () => closeMapInfo());
document.getElementById('map-info-cancel').addEventListener('click', () => closeMapInfo());
mapInfoModal.addEventListener('click', event => {
    if (event.target === mapInfoModal) closeMapInfo();
});
mapInfoModal.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        event.preventDefault();
        closeMapInfo();
    } else if (event.key === 'Tab') {
        const first = document.getElementById('map-info-close');
        const last = document.getElementById('map-info-play');
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault(); last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault(); first.focus();
        }
    }
});
document.getElementById('map-info-play').addEventListener('click', () => launchMapChoice(selectedMap));
['spear', 'bow', 'sword'].forEach(weapon => {
    document.getElementById(`survivor-weapon-${weapon}`).addEventListener('click', () => setSurvivorWeapon(weapon));
});
renderSurvivorWeaponPicker();
document.getElementById('btn-back-menu').addEventListener('click', pauseForExitConfirmation);
document.getElementById('btn-exit-cancel').addEventListener('click', resumeFromExitConfirmation);
document.getElementById('btn-exit-confirm').addEventListener('click', enterMainMenu);
document.getElementById('btn-result-menu').addEventListener('click', enterMainMenu);
document.getElementById('btn-result-revive').addEventListener('click', reviveSurvivor);
document.getElementById('btn-result-replay').addEventListener('click', () => {
    const mapId = state.gameMode === 'hunt' ? state.huntMapId : state.gameMode === 'bomber' ? state.bomberMapId
        : state.gameMode === 'survivor' ? state.survivorMapId : state.climbMapId;
    startGameMode(state.gameMode, mapId);
});

function syncAudioLabels() {
    const muted = sound.muted;
    document.getElementById('audio-icon').textContent = muted ? '🔇' : '🔊';
    document.getElementById('audio-label').textContent = muted ? L('TẮT', 'OFF') : L('BẬT', 'ON');
    document.getElementById('menu-audio-icon').textContent = muted ? '🔇' : '🔊';
    document.getElementById('menu-audio-label').textContent = muted ? L('Tắt tiếng', 'Muted') : L('Âm thanh', 'Sound');
}

const handleToggleAudio = () => {
    sound.toggleMute();
    syncAudioLabels();
    saveManager.scheduleSave();
    showToast(sound.muted ? L('🔇 Đã tắt âm thanh', '🔇 Sound off') : L('🔊 Đã bật âm thanh', '🔊 Sound on'));
};
document.getElementById('btn-audio').addEventListener('click', handleToggleAudio);
document.getElementById('menu-btn-audio').addEventListener('click', handleToggleAudio);

const btnFire = document.getElementById('btn-fire');
btnFire.addEventListener('mousedown', (e) => { e.stopPropagation(); shootLaser(); });
btnFire.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); shootLaser(); });

document.getElementById('btn-place-bomber-bomb').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    placeBomberBomb();
});

const btnBomb = document.getElementById('btn-bomb');
const startAimBomb = (e) => { e.preventDefault(); e.stopPropagation(); sound.init(); state.isAimingBomb = true; };
const releaseBomb = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (state.isAimingBomb) {
        state.isAimingBomb = false;
        throwShampooBomb();
    }
};
btnBomb.addEventListener('mousedown', startAimBomb);
btnBomb.addEventListener('mouseup', releaseBomb);
btnBomb.addEventListener('mouseleave', () => { state.isAimingBomb = false; });
btnBomb.addEventListener('touchstart', startAimBomb, { passive: false });
btnBomb.addEventListener('touchend', releaseBomb, { passive: false });
btnBomb.addEventListener('touchcancel', () => { state.isAimingBomb = false; });

const btnModePlasma = document.getElementById('mode-plasma');
const btnModeLightning = document.getElementById('mode-lightning');
const ammoBadge = document.getElementById('ammo-badge');
const avatarAmmoDot = document.getElementById('avatar-ammo-dot');

function setWeaponMode(mode, silent = false) {
    state.weaponMode = mode;
    const isLightning = mode === 'lightning';

    if (isLightning) {
        btnModeLightning.className = 'ammo-btn bg-purple-500/30 border-2 border-purple-400 text-white py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95';
        btnModePlasma.className = 'ammo-btn bg-slate-800/60 border-2 border-transparent hover:border-cyan-400/50 text-slate-300 py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95';
        ammoBadge.textContent = L('TIA SÉT', 'LIGHTNING');
        ammoBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/25 text-purple-300 border border-purple-400/40';
        avatarAmmoDot.textContent = '⚡';
        btnFire.className = 'touch-btn bg-gradient-to-tr from-indigo-600 to-purple-500 hover:from-indigo-500 hover:to-purple-400 text-white w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center font-extrabold tracking-wide border-2 border-white/45 shadow-[0_0_25px_rgba(168,85,247,0.75)]';
        player.gunCoreMat.color.setHex(0xc084fc);
        player.gunCoreMat.emissive.setHex(0x9333ea);
        player.muzzleFlashMat.color.setHex(0xe879f9);
        if (!silent) {
            saveManager.scheduleSave();
            showToast(L('⚡ Đã chuyển sang SÚNG TIA SÉT', '⚡ Switched to the LIGHTNING GUN'));
        }
    } else {
        btnModePlasma.className = 'ammo-btn bg-cyan-500/25 border-2 border-cyan-400 text-white py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95';
        btnModeLightning.className = 'ammo-btn bg-slate-800/60 border-2 border-transparent hover:border-purple-400/50 text-slate-300 py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95';
        ammoBadge.textContent = 'PLASMA';
        ammoBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30';
        avatarAmmoDot.textContent = '🔥';
        btnFire.className = 'touch-btn bg-gradient-to-tr from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center font-extrabold tracking-wide border-2 border-white/45 shadow-[0_0_25px_rgba(244,63,94,0.7)]';
        player.gunCoreMat.color.setHex(0x22d3ee);
        player.gunCoreMat.emissive.setHex(0x06b6d4);
        player.muzzleFlashMat.color.setHex(0x67e8f9);
        if (!silent) {
            saveManager.scheduleSave();
            showToast(L('🔥 Đã chuyển sang SÚNG PLASMA', '🔥 Switched to the PLASMA GUN'));
        }
    }
}

btnModePlasma.addEventListener('click', () => setWeaponMode('plasma'));
btnModeLightning.addEventListener('click', () => setWeaponMode('lightning'));
document.getElementById('btn-switch-ammo').addEventListener('click', () => {
    setWeaponMode(state.weaponMode === 'plasma' ? 'lightning' : 'plasma');
});

// Collapsible In-Game Drawer
const btnAvatarToggle = document.getElementById('btn-avatar-toggle');
const avatarDrawer = document.getElementById('avatar-drawer');
const avatarToggleChevron = document.getElementById('avatar-toggle-chevron');
let isAvatarExpanded = false;

btnAvatarToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    isAvatarExpanded = !isAvatarExpanded;
    btnAvatarToggle.setAttribute('aria-expanded', String(isAvatarExpanded));
    avatarDrawer.classList.toggle('hidden', !isAvatarExpanded);
    avatarToggleChevron.textContent = isAvatarExpanded ? '▲' : '▼';
});

function applySkinSelection(skinKey, silent = false) {
    const skinInfo = SKINS[skinKey] || SKINS.chrome;
    state.skin = skinKey;
    player.applySkin(skinKey);
    syncShowcaseWeapons();

    const badgeRing = document.getElementById('avatar-badge-ring');
    if (badgeRing && skinInfo.gradient) {
        badgeRing.className = `w-10 h-10 rounded-xl bg-gradient-to-br ${skinInfo.gradient} flex items-center justify-center font-extrabold text-slate-950 shadow-lg text-lg border-2 border-amber-400 transition-all`;
    }

    renderSkinShopUI();

    if (!silent) {
        saveManager.scheduleSave();
        showToast(L(`✨ Đã trang bị: ${skinInfo.name}`, `✨ Equipped: ${skinInfo.name}`));
    }
}

// Pointer Lock
const btnPointerLock = document.getElementById('btn-pointer-lock');
const lockLabel = document.getElementById('lock-label');
const lockIndicator = document.getElementById('lock-indicator');
btnPointerLock.addEventListener('click', () => {
    if (document.pointerLockElement === domElem) document.exitPointerLock();
    else domElem.requestPointerLock?.();
});
document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === domElem;
    lockLabel.textContent = locked ? L('Đang khóa (ESC)', 'Locked (ESC)') : 'Shift-Lock';
    lockIndicator.className = locked ? 'w-2 h-2 rounded-full bg-amber-400 animate-pulse' : 'w-2 h-2 rounded-full bg-emerald-400';
});

document.getElementById('btn-reset').addEventListener('click', () => respawnPlayer());
document.getElementById('touch-jump').addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (state.isGrounded && state.screen === 'playing' && !state.matchEnded) {
        state.vel.y = JUMP_FORCE;
        state.isGrounded = false;
        sound.playJump();
    }
}, { passive: false });

// Save / Export / Import / Reset Buttons
document.getElementById('btn-save-local').addEventListener('click', (e) => { e.stopPropagation(); saveManager.saveNow(false); });
document.getElementById('btn-export-json').addEventListener('click', (e) => { e.stopPropagation(); saveManager.exportToJsonFile(); });
document.getElementById('menu-btn-export').addEventListener('click', () => saveManager.exportToJsonFile());

const inputImportJson = document.getElementById('input-import-json');
document.getElementById('menu-btn-import').addEventListener('click', () => {
    inputImportJson.value = '';
    inputImportJson.click();
});
inputImportJson.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) saveManager.importFromJsonFile(file);
});
document.getElementById('menu-btn-reset').addEventListener('click', () => saveManager.resetAllData());
