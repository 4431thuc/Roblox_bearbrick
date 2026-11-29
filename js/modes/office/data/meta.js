'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- meta: skins, themes, items, combos, profile ---------- */
const SKINT = {
  tet: { n: 'Tết Sum Vầy', body: '#c8102e', trim: '#ffd21f', hc: '#ffd21f', base: 20, mul: 6 },
  he: { n: 'Hè Biển Xanh', body: '#16a9bd', trim: '#ffffff', hc: '#ff7aa8', acc: 'shades', base: 20, mul: 6 },
  vang: { n: 'Hoàng Kim', body: '#e2b21c', trim: '#fff6b8', hc: '#ffd21f', base: 50, mul: 15 },
};
const skinPrice = (k, d) => (SKINT[k].base + d.cost * SKINT[k].mul) * 2;
const skinOf = d => (d.creep ? '' : P.equip.skins[d.id] || '');
const THEMES = {
  go: {
    n: 'Văn Phòng Gỗ',
    p: 0,
    e: ['#e2c3b2', '#eacfbf'],
    m: ['#dccaa4', '#e7d8b8'],
    tape: ['#1b1a17', '#ffd21f'],
    bench: ['#8a6a3e', '#a07c4a'],
    deco: 'plank',
    ink: 'rgba(80,40,20,.35)',
  },
  ct: {
    g: 'xd',
    n: 'Công Trường',
    p: 300,
    e: ['#b9b4ab', '#c4bfb6'],
    m: ['#a9a39a', '#b5afa6'],
    tape: ['#ff7a1a', '#ffffff'],
    bench: ['#5d5a55', '#77736d'],
    deco: 'crack',
    ink: 'rgba(40,40,40,.4)',
  },
  bv: {
    g: 'yt',
    n: 'Bệnh Viện',
    p: 300,
    e: ['#e3f1f0', '#f4fbfb'],
    m: ['#d6ecea', '#e9f6f5'],
    tape: ['#12a5a5', '#ffffff'],
    bench: ['#8fb2b2', '#b4d3d3'],
    deco: 'cross',
    ink: 'rgba(18,120,120,.4)',
  },
  nh: {
    g: 'at',
    n: 'Nhà Hàng',
    p: 300,
    e: ['#f1e4d0', '#c9433a'],
    m: ['#f1e4d0', '#2a2a2a'],
    tape: ['#e8452c', '#ffd21f'],
    bench: ['#6b3b22', '#8a4e2c'],
    deco: 'none',
    ink: 'rgba(60,20,10,.45)',
  },
  sv: {
    g: 'it',
    n: 'Phòng Server',
    p: 450,
    e: ['#1d2346', '#232a52'],
    m: ['#141a36', '#192042'],
    tape: ['#38e0ff', '#7b5cf0'],
    bench: ['#0c1024', '#1a1f3a'],
    deco: 'grid',
    ink: 'rgba(120,200,255,.45)',
  },
  tr: {
    g: 'gd',
    n: 'Sân Trường',
    p: 300,
    e: ['#3f7d4f', '#468a58'],
    m: ['#3a7449', '#417f52'],
    tape: ['#ffffff', '#a0703f'],
    bench: ['#7a4a26', '#94603a'],
    deco: 'chalk',
    ink: 'rgba(255,255,255,.45)',
  },
  kinh: {
    g: 'vp',
    n: 'Tòa Nhà Kính',
    p: 450,
    e: ['#cfe3f2', '#dcecf8'],
    m: ['#c3dbee', '#d2e5f4'],
    tape: ['#4aa3e8', '#ffffff'],
    bench: ['#5d7a92', '#7894ab'],
    deco: 'glass',
    ink: 'rgba(30,70,110,.45)',
  },
  tet: {
    g: 'kd',
    n: 'Hội Chợ Tết',
    p: 600,
    e: ['#c8102e', '#d62a3f'],
    m: ['#b30e28', '#c21a33'],
    tape: ['#ffd21f', '#c8102e'],
    bench: ['#5a0a14', '#7a1020'],
    deco: 'flower',
    ink: 'rgba(255,214,77,.5)',
  },
};
const ITEMS = {
  cafe: {
    n: 'Cà Phê Sữa Đá',
    i: '☕',
    d: '+25% tốc đánh',
    f: f => {
      f.asM += 0.25;
    },
  },
  ghe: {
    n: 'Ghế Công Thái Học',
    i: '🪑',
    d: '+450 máu',
    f: f => {
      f.maxHp += 450;
      f.hp += 450;
    },
  },
  ao: {
    n: 'Áo Đồng Phục',
    i: '👕',
    d: '+35 giáp',
    f: f => {
      f.ar += 35;
    },
  },
  but: {
    n: 'Bút Ký Hợp Đồng',
    i: '🖋️',
    d: '+25% sát thương',
    f: f => {
      f.dmgM += 0.25;
    },
  },
  the: {
    n: 'Thẻ Nhân Viên Xuất Sắc',
    i: '🏅',
    d: '+20% chí mạng (x2 sát thương)',
    f: f => {
      f.crit += 0.2;
    },
  },
  nuoc: {
    n: 'Nước Tăng Lực',
    i: '🥤',
    d: '+18% hút máu',
    f: f => {
      f.ls += 0.18;
    },
  },
  o: {
    n: 'Ô Che Nắng',
    i: '☂️',
    d: '+18% né đòn',
    f: f => {
      f.dodge += 0.18;
    },
  },
  so: {
    n: 'Sổ Tay Kế Hoạch',
    i: '📒',
    d: 'Vào trận với +40% năng lượng',
    f: f => {
      if (f.skill) f.mana = Math.min(f.maxMana - 1, f.mana + f.maxMana * 0.4);
    },
  },
  banhmi: {
    n: 'Bánh Mì Pate',
    i: '🥖',
    d: '+250 máu, khiên 200 đầu trận',
    f: f => {
      f.maxHp += 250;
      f.hp += 250;
      f.shield += 200;
    },
  },
  tainghe: {
    n: 'Tai Nghe Chống Ồn',
    i: '🎧',
    d: 'Vận chiêu nhanh hơn 40%, +10% tốc đánh',
    f: f => {
      f.ctM = 0.6;
      f.asM += 0.1;
    },
  },
};
const ITEM_ROUNDS = [5, 10, 15];
const COMBO = {
  xd: { n: 'Đổ Móng Thần Tốc', d: 'Đổ bê tông lên cụm địch đông nhất, cả đội nhận khiên.' },
  yt: { n: 'Ca Trực Đêm', d: 'Cả đội hồi 25% máu tối đa và được giải choáng.' },
  at: { n: 'Lẩu Thập Cẩm', d: 'Nồi lẩu sôi trào: bỏng toàn bộ địch, cả đội hồi máu.' },
  kd: { n: 'Chốt Deal Nghìn Tỷ', d: 'Mưa tiền đè lên toàn bộ địch; đội bạn nhận thêm 2 vàng.' },
  it: { n: 'Sập Server', d: 'Toàn bộ địch mất kết nối: choáng 1,5 giây và nhận sát thương.' },
  gd: { n: 'Họp Phụ Huynh', d: 'Địch bị gọi lên bảng: −35% tốc đánh 4 giây và nhận sát thương.' },
  vp: { n: 'Nấu Xói', d: 'Tin đồn lan khắp tầng: địch −40% sát thương 4 giây, mất máu vì stress.' },
  bk: { n: 'Bức Tường Thép', d: 'Cả đội nhận khiên cực dày.' },
  cc: { n: 'Tăng Ca Xuyên Đêm', d: 'Cả đội +60% tốc đánh 4 giây.' },
  rm: { n: 'Họp Zoom Đứt Mạng', d: 'Bắn 8 tệp đính kèm nặng vào kẻ địch ngẫu nhiên.' },
  dl: { n: 'Đâm Sau Lưng Kép', d: 'Hai sát thủ cùng lao vào kẻ địch yếu nhất.' },
  hc: { n: 'Tiếp Tế Hậu Cần', d: 'Cả đội hồi máu và nhận khiên.' },
  sep: { n: 'Họp Ban Giám Đốc', d: 'Cả đội +40% sát thương và tốc đánh 5 giây.' },
};
const PLACE = [0, 50, 35, 25, 15, 10, 6, 4, 2];
const ACH = [
  {
    id: 'games',
    k: 'games',
    n: ['Nhân viên lâu năm', 'Veteran Employee'],
    d: ['Chơi xong {g} ván', 'Finish {g} games'],
    g: [1, 10, 20, 30, 50, 75, 100, 150, 200, 300],
    r: 20,
    old: ['g1', 'g10'],
  },
  {
    id: 'kills',
    k: 'kills',
    n: ['Thợ săn đầu người', 'Headhunter'],
    d: ['Hạ gục tổng {g} nhân sự', 'Defeat {g} staff in total'],
    g: [50, 150, 300, 500, 1000, 2000, 3500, 5000],
    r: 30,
    old: ['k50', 'k300'],
  },
  {
    id: 'roundWins',
    k: 'roundWins',
    n: ['Nhân viên của năm', 'Employee of the Year'],
    d: ['Thắng tổng {g} vòng đấu', 'Win {g} rounds in total'],
    g: [20, 50, 100, 200, 350, 500, 800],
    r: 30,
    old: ['w20', 'w100'],
  },
  {
    id: 'top4',
    k: 'top4',
    n: ['Lọt top 4', 'Top 4'],
    d: ['Kết thúc {g} ván trong top 4', 'Finish {g} games in the top 4'],
    g: [1, 5, 10, 25, 50, 100],
    r: 30,
    old: ['t4'],
  },
  {
    id: 'top1',
    k: 'top1',
    n: ['Tập đoàn số 1', 'Number One Corp'],
    d: ['Về nhất {g} ván', 'Win {g} games'],
    g: [1, 3, 5, 10, 25, 50],
    r: 60,
    old: ['t1'],
  },
  {
    id: 'star3',
    k: 'star3',
    n: ['Giám đốc', 'Director'],
    d: ['Có tướng 3★ trong {g} ván', 'Have a 3★ unit in {g} games'],
    g: [1, 5, 10, 25, 50],
    r: 40,
    old: ['s3'],
  },
  {
    id: 'goldTrait',
    k: 'goldTrait',
    n: ['Mốc vàng', 'Gold Tier'],
    d: ['Vào trận với tộc hệ mốc vàng ở {g} ván', 'Enter combat with a gold-tier trait in {g} games'],
    g: [1, 5, 10, 25, 50],
    r: 40,
    old: ['gt'],
  },
  {
    id: 'combos',
    k: 'combos',
    n: ['Phối hợp ăn ý', 'Perfect Teamwork'],
    d: ['Tung {g} chiêu kết hợp', 'Trigger {g} combo skills'],
    g: [10, 30, 60, 100, 200, 400],
    r: 40,
    old: ['cb'],
  },
  {
    id: 'equips',
    k: 'equips',
    n: ['Đồ nghề đầy đủ', 'Fully Equipped'],
    d: ['Trang bị {g} vật phẩm', 'Equip {g} items'],
    g: [10, 30, 60, 100, 200],
    r: 30,
    old: ['eq'],
  },
  {
    id: 'skins',
    k: 'skins',
    n: ['Tủ đồ công sở', 'Office Wardrobe'],
    d: ['Sở hữu {g} skin tướng', 'Own {g} unit skins'],
    g: [3, 10, 20, 40, 70, U.length * 3],
    r: 30,
    old: ['sk'],
  },
  {
    id: 'themes',
    k: 'themes',
    n: ['Kiến trúc sư', 'Architect'],
    d: ['Sở hữu {g} giao diện sân', 'Own {g} board themes'],
    g: [3, 5, 8],
    r: 40,
    old: ['th'],
  },
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const achTier = t => Math.min(+P.claimed[t.id] || 0, t.g.length);
const achRew = (t, i) => Math.round((t.r * (1 + i * 0.5)) / 5) * 5;
const achReady = t => {
  const i = achTier(t);
  return i < t.g.length && achVal(t) >= t.g[i];
};
function migrateAch() {
  ACH.forEach(t => {
    const n = t.old.filter(o => P.claimed[o]).length;
    t.old.forEach(o => delete P.claimed[o]);
    if (n && typeof P.claimed[t.id] !== 'number') P.claimed[t.id] = n;
  });
}
