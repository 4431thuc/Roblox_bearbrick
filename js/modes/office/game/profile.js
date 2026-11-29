'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- profile & save game (localStorage) ---------- */
const PKEY = 'bb-office-profile',
  GKEY = 'bb-office-game';
function loadP(src) {
  let p = src || null;
  if (!p) {
    try {
      p = JSON.parse(localStorage.getItem(PKEY) || 'null');
    } catch (e) {}
  }
  const d = {
    medals: 0,
    best: 0,
    c: {
      games: 0,
      top1: 0,
      top4: 0,
      kills: 0,
      roundWins: 0,
      star3: 0,
      goldTrait: 0,
      combos: 0,
      equips: 0,
      streakSum: 0,
      bestStreak: 0,
    },
    own: { themes: ['go'], skins: [] },
    equip: { theme: 'go', skins: {} },
    claimed: {},
    pick: {},
  };
  if (!p || typeof p !== 'object') return d;
  return {
    ...d,
    ...p,
    c: { ...d.c, ...(p.c || {}) },
    own: { themes: p.own?.themes || ['go'], skins: p.own?.skins || [] },
    equip: { theme: p.equip?.theme || 'go', skins: p.equip?.skins || {} },
    claimed: p.claimed || {},
    pick: p.pick || {},
  };
}
let P = loadP();
migrateAch();
function saveP() {
  try {
    localStorage.setItem(PKEY, JSON.stringify(P));
  } catch (e) {}
}
function saveGame() {
  try {
    if (G && !G.over) localStorage.setItem(GKEY, JSON.stringify(G));
    else localStorage.removeItem(GKEY);
  } catch (e) {}
}
function loadGame() {
  try {
    return JSON.parse(localStorage.getItem(GKEY) || 'null');
  } catch (e) {
    return null;
  }
}
/* ---- Bearbrick: đồng bộ với saveManager của game chính (js/game/save.js) ----
   Dữ liệu cờ vẫn lưu ở key riêng (PKEY, GKEY); chỉ khi xuất/nạp JSON hoặc xóa dữ liệu thì saveManager gọi các hàm này.
   officeSaveData() → { profile, game }; officeLoadSaveData(d) ghi lại vào localStorage; officeResetData() xóa sạch.
   OFFICE.reload: lần vào chế độ kế tiếp sẽ nạp lại ván từ localStorage (main.js officeEnter). */
const officeGemReward = place => (place === 1 ? 5 : place <= 4 ? 2 : 1);
function officeSaveData() {
  const g = OFFICE.booted ? (G && !G.over ? G : null) : loadGame();
  return { profile: JSON.parse(JSON.stringify(P)), game: g && g.board && !g.over ? JSON.parse(JSON.stringify(g)) : null };
}
function officeLoadSaveData(d) {
  if (!d || typeof d !== 'object') return false;
  if (d.profile && typeof d.profile === 'object') {
    P = loadP(d.profile);
    migrateAch();
    saveP();
  }
  try {
    if (d.game && d.game.board && !d.game.over) localStorage.setItem(GKEY, JSON.stringify(d.game));
    else localStorage.removeItem(GKEY);
  } catch (e) {}
  OFFICE.reload = true;
  return true;
}
function officeResetData() {
  try {
    localStorage.removeItem(PKEY);
    localStorage.removeItem(GKEY);
  } catch (e) {}
  P = loadP({});
  OFFICE.reload = true;
}
/* dòng tiến độ trên thẻ map ở sảnh chính */
function officeProgressText() {
  if (!P.c.games) return L(`🏅 ${P.medals} huy chương • Chưa chơi ván nào`, `🏅 ${P.medals} medals • No games yet`);
  return L(`🏅 ${P.medals} huy chương • ${P.c.games} ván • Hạng cao nhất #${P.best}`, `🏅 ${P.medals} medals • ${P.c.games} games • Best #${P.best}`);
}
const achVal = a => (a.k === 'skins' ? P.own.skins.length : a.k === 'themes' ? P.own.themes.length : P.c[a.k] || 0);
const newStats = () => ({ maxStreak: 0, kills: 0, roundWins: 0, combos: 0, equips: 0, star3: 0, goldTrait: 0 });
