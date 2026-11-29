'use strict';
// Ngôn ngữ toàn web (Tiếng Việt / English): LANG, L(vi, en), từ điển chữ tĩnh của index.html, setLang() đổi và vẽ lại.
// Chữ do JS sinh ra viết L('tiếng Việt', 'English') ngay tại chỗ. Dữ liệu tạo lúc nạp file (tên skin, chiêu, quái...)
// đăng ký bằng i18nData(obj, { field: 'English' }) để setLang() tráo trường đó. Cờ công sở có i18n riêng
// (js/modes/office/i18n/i18n.js) nhưng dùng chung LANG và L() ở đây.

// Đọc ngôn ngữ từ save chính ngay lúc nạp, để mọi chữ tạo lúc khởi động đã đúng ngôn ngữ
let LANG = (() => {
    try {
        const s = JSON.parse(localStorage.getItem('roblox_bearbrick_3d_save_v4') || '{}');
        return s && s.lang === 'en' ? 'en' : 'vi';
    } catch (e) {
        return 'vi';
    }
})();
const L = (vi, en) => (LANG === 'en' ? en : vi);
const LOC = () => (LANG === 'en' ? 'en-US' : 'vi-VN');

// ---------- dữ liệu tạo lúc nạp file ----------
const I18N_DATA = [];
function i18nData(obj, en) {
    const vi = {};
    for (const k in en) vi[k] = obj[k];
    I18N_DATA.push([obj, vi, en]);
    if (LANG === 'en') Object.assign(obj, en);
    return obj;
}

// ---------- chữ tĩnh trong index.html (ngoài #office-root) ----------
// Khóa là đoạn chữ đã gộp khoảng trắng (thực thể HTML đã giải mã, & chứ không phải &amp;).
const I18N_DOM = {
    'Kéo ngang bất kỳ đâu trên màn hình để xoay 360° ngắm nhân vật': 'Drag sideways anywhere on the screen to spin your character 360°',
    '💎 Gem Tích Lũy': '💎 Total Gems',
    '🎯 Bia Đã Hạ': '🎯 Targets Hit',
    '⭐ Tổng độ khó': '⭐ Total Difficulty',
    'Âm thanh': 'Sound',
    'Vuốt / Kéo chuột ngang để xoay 360° Bearbrick & Trang phục VIP': 'Swipe / drag sideways to spin your Bearbrick & VIP outfit 360°',
    'Nền': 'BG',
    'Chủ đề background': 'Background theme',
    '🎒 Phụ kiện': '🎒 Accessories',
    '🔫 Vũ khí': '🔫 Weapons',
    'Chọn trang phục': 'Choose outfit',
    'Phụ kiện sẽ ra mắt sau': 'Accessories coming soon',
    'Vũ khí Boom • 💣 dùng trong chế độ Boom': 'Boom weapons • 💣 used in Boom mode',
    'Bom thường': 'Classic bomb',
    'Mặc định • Miễn phí': 'Default • Free',
    'Máy chích điện': 'Stun gun',
    'Miễn phí • Tia sét': 'Free • Lightning',
    '⚔️ Skin vũ khí Hiệp Khách • bấm để trang bị hoặc mở khóa': '⚔️ Swordsman weapon skins • tap to equip or unlock',
    'Tự động lưu Local': 'Auto-saved locally',
    '⬇️ Tải JSON': '⬇️ Export JSON',
    '⬆️ Nạp JSON': '⬆️ Import JSON',
    '🗑️ Xóa': '🗑️ Reset',
    'Chế độ chơi': 'Game modes',
    'Chế độ': 'Modes',
    'Chọn cuộc phiêu lưu': 'Choose your adventure',
    'Bấm ▶ Vào chơi để bắt đầu': 'Press ▶ Play to start',
    '⚔️ Sinh tồn': '⚔️ Survivor',
    '♟️ Cờ công sở': '♟️ Office Chess',
    '🏔️ Leo map': '🏔️ Climb',
    '🎯 Săn bia': '🎯 Target Hunt',
    '🏃 Chạy': '🏃 Run',
    'Vũ khí hiệp khách': 'Swordsman weapon',
    '🔱 Thương': '🔱 Spear',
    '🏹 Cung': '🏹 Bow',
    '🛡️ Kiếm & Khiên': '🛡️ Sword & Shield',
    '🌿 Level 1: Thảo Nguyên Giang Hồ': '🌿 Level 1: Jianghu Grassland',
    '🍁 Level 2: Rừng Phong Huyết Lang': '🍁 Level 2: Blood Wolf Maple Forest',
    '♟️ Cờ Công Sở: Đấu 7 doanh nghiệp': '♟️ Office Chess: Take on 7 companies',
    'Tuyển nhân sự, ghép sao, trụ lại cuối cùng': 'Hire staff, merge stars, be the last one standing',
    '🌈 Map 1: Tháp Không Gian': '🌈 Map 1: Sky Tower',
    '🏰 Map 2: Pháo Đài Không Gian': '🏰 Map 2: Sky Fortress',
    '💣 Map 1: Đảo Bomber': '💣 Map 1: Bomber Island',
    '💧 Map 2: Đảo Nước': '💧 Map 2: Water Island',
    '🎯 Map 1: Mê Cung Cổ Điển': '🎯 Map 1: Classic Maze',
    '⚡ Map 2: Mê Cung Chuyển Động': '⚡ Map 2: Moving Maze',
    '🚄 Đường Chạy Vô Tận': '🚄 Endless Runway',
    'Chạy, né chướng ngại và nhặt gem': 'Run, dodge obstacles and grab gems',
    'Quay lại': 'Back',
    '▶ Vào chơi': '▶ Play',
    'Bậc: 0': 'Step: 0',
    'Cao nhất: Bậc 0': 'Best: Step 0',
    '🛠 DEV MODE • Không mất máu': '🛠 DEV MODE • No damage',
    'Đổi Súng (Q / 1-2)': 'Switch Gun (Q / 1-2)',
    'Tia Sét': 'Lightning',
    'Lưu Tiến Trình': 'Save Progress',
    'Hồi sinh (R)': 'Respawn (R)',
    'Thoát': 'Exit',
    '⚠️ NGUY HIỂM 3S!': '⚠️ DANGER 3S!',
    'Điều khiển Bearbrick': 'Bearbrick controls',
    'Di chuyển': 'Move',
    'Nhảy': 'Jump',
    'Chuột': 'Mouse',
    'Bắn súng': 'Shoot',
    'Chuột phải': 'Right click',
    'Ném bom dầu gội': 'Throw shampoo bomb',
    'Đổi loại súng': 'Switch gun',
    'Hồi sinh': 'Respawn',
    '⚔️ Tự đánh & ra chiêu': '⚔️ Auto attack & skills',
    'Chọn thẻ': 'Pick a card',
    'Đặt bom': 'Place bomb',
    'ĐỔI SÚNG': 'SWITCH',
    'ĐẶT BOM': 'BOMB',
    '(Chuột phải)': '(Right click)',
    'BẮN': 'FIRE',
    'NHẢY': 'JUMP',
    '⬆️ LÊN CẤP!': '⬆️ LEVEL UP!',
    'Chọn 1 thẻ nâng cấp • phím 1 / 2 / 3': 'Pick 1 upgrade card • keys 1 / 2 / 3',
    'Bạn đã hoàn thành xuất sắc thử thách và nhận được phần thưởng!': 'You aced the challenge and earned your reward!',
    '🔄 Chơi Lại Map': '🔄 Replay Map',
    '🏠 Về Màn Hình Chính': '🏠 Main Menu',
    'Thoát màn chơi?': 'Leave the level?',
    'Bạn có chắc muốn thoát về sảnh không?': 'Are you sure you want to return to the lobby?',
    'Không, tiếp tục': 'No, keep playing',
    'Có, thoát': 'Yes, leave',
    'Thông báo': 'Notice',
    'HOÀN THÀNH MAP!': 'MAP COMPLETE!',
    'Đổi ngôn ngữ (Tiếng Việt / English)': 'Switch language (Tiếng Việt / English)',
    'ⓘ Xem chi tiết': 'ⓘ Details',
    // thuộc tính aria-label / title
    'Kho điểm và thành tích': 'Points and achievements',
    'Danh mục cửa hàng': 'Shop categories',
    'Trang phục đang chọn': 'Selected outfit',
    'Mô hình 3D vũ khí Boom đang chọn': '3D model of the selected Boom weapon',
    'Vũ khí Boom': 'Boom weapon',
    'Minh họa hiệp khách đứng giữa, quái kéo tới từ bốn phía': 'Illustration: the swordsman in the middle, monsters closing in from all sides',
    'Minh họa bàn cờ văn phòng với các Bearbrick nhân viên': 'Illustration: an office board with Bearbrick staff',
    'Minh họa leo qua các bậc và nhặt gem': 'Illustration: climbing steps and collecting gems',
    'Minh họa đặt bom trong mê cung': 'Illustration: placing bombs in a maze',
    'Minh họa săn bia trong mê cung': 'Illustration: hunting targets in a maze',
    'Minh họa chạy trên ba làn đường': 'Illustration: running across three lanes',
    'Đóng thông tin map': 'Close map info',
    'Tải JSON': 'Export JSON'
};
const I18N_ATTRS = ['aria-label', 'title', 'placeholder'];
const I18N_TEXT_SRC = new WeakMap(); // text node -> câu tiếng Việt gốc
const I18N_ATTR_SRC = new WeakMap(); // element -> { attr: câu tiếng Việt gốc }
// Tra ngược tiếng Anh -> tiếng Việt: cho chữ JS đã tạo sẵn bằng tiếng Anh lúc khởi động (vd. "▶ Play").
// Mỗi bản tiếng Anh phải khác nhau và khác mọi chữ tiếng Anh có sẵn trong HTML (Background, Skin...).
const I18N_DOM_VI = {};
for (const vi in I18N_DOM) I18N_DOM_VI[I18N_DOM[vi]] = vi;
const i18nNorm = s => s.replace(/\s+/g, ' ').trim();
const i18nSkip = el => !el || Boolean(el.closest('#office-root, script, style'));

// Câu gốc của một chuỗi đang hiển thị: chuỗi do ta dịch trước đó, hoặc chính nó nếu là khóa tiếng Việt.
function i18nSource(cur, prev) {
    if (prev !== undefined && (cur === prev || cur === I18N_DOM[prev])) return prev;
    if (Object.prototype.hasOwnProperty.call(I18N_DOM, cur)) return cur;
    return Object.prototype.hasOwnProperty.call(I18N_DOM_VI, cur) ? I18N_DOM_VI[cur] : undefined;
}

function applyDomLang(root = document.body) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: n => (i18nSkip(n.parentElement) || !n.data.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const cur = i18nNorm(n.data);
        const vi = i18nSource(cur, I18N_TEXT_SRC.get(n));
        if (vi === undefined) continue;
        I18N_TEXT_SRC.set(n, vi);
        const want = L(vi, I18N_DOM[vi]);
        if (cur !== want) n.data = n.data.match(/^\s*/)[0] + want + n.data.match(/\s*$/)[0];
    }
    root.querySelectorAll(I18N_ATTRS.map(a => `[${a}]`).join(',')).forEach(el => {
        if (i18nSkip(el)) return;
        const src = I18N_ATTR_SRC.get(el) || {};
        I18N_ATTRS.forEach(a => {
            if (!el.hasAttribute(a)) return;
            const cur = i18nNorm(el.getAttribute(a));
            const vi = i18nSource(cur, src[a]);
            if (vi === undefined) return;
            src[a] = vi;
            const want = L(vi, I18N_DOM[vi]);
            if (cur !== want) el.setAttribute(a, want);
        });
        I18N_ATTR_SRC.set(el, src);
    });
}

// ---------- đổi ngôn ngữ ----------
const I18N_HOOKS = []; // các hàm vẽ lại chữ (menu, cửa hàng, Cờ công sở...) đăng ký bằng onLangChange
function onLangChange(fn) {
    I18N_HOOKS.push(fn);
}
function syncLangUI() {
    document.documentElement.lang = LANG;
    document.querySelectorAll('.lang-code').forEach(el => (el.textContent = LANG.toUpperCase()));
    applyDomLang();
}
function setLang(lang, save = true) {
    LANG = lang === 'en' ? 'en' : 'vi';
    I18N_DATA.forEach(([obj, vi, en]) => Object.assign(obj, LANG === 'en' ? en : vi));
    I18N_HOOKS.forEach(fn => {
        try {
            fn();
        } catch (e) {
            console.error(e);
        }
    });
    syncLangUI();
    if (save && typeof saveManager !== 'undefined') saveManager.scheduleSave();
}
const toggleLang = () => setLang(LANG === 'en' ? 'vi' : 'en');
