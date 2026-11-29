'use strict';
/* ---------- Cờ công sở — core: board geometry, helpers, language, settings ----------
   Chế độ chép từ repo Game_2_office_chess. OFFICE: trạng thái nhúng vào game Bearbrick (đang mở hay không,
   gốc DOM #office-root). Mọi class trạng thái (inlobby, openL, dragging...) đặt trên OFFICE_ROOT thay vì body. */
const OFFICE_ROOT = document.getElementById('office-root');
const OFFICE = { active: false, booted: false };
const CELL = 72,
  COLS = 7,
  ROWS = 8,
  BW = COLS * CELL,
  BH = ROWS * CELL,
  GAP = 14,
  SLOT = BW / 10,
  BENCHY = BH + GAP,
  CH = BENCHY + SLOT + 6;
let PX = 56,
  PT = 60,
  TW = BW + PX * 2,
  TH = CH + PT;
const $ = s => document.querySelector(s);
// LANG, L(vi, en), LOC() dùng chung với game chính: js/core/i18n.js
const SET = { dmg: true };
try {
  Object.assign(SET, JSON.parse(localStorage.getItem('bb-office-set') || '{}'));
} catch (e) {}
const rnd = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
