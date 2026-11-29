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
const achVal = a => (a.k === 'skins' ? P.own.skins.length : a.k === 'themes' ? P.own.themes.length : P.c[a.k] || 0);
const newStats = () => ({ maxStreak: 0, kills: 0, roundWins: 0, combos: 0, equips: 0, star3: 0, goldTrait: 0 });
