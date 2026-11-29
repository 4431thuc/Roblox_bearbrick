'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- i18n ---------- */
const EN = {
  units: UNIT_EN,
  tr: {
    xd: ['Construction', 'CON', v => `Construction members +${v} armor`],
    yt: ['Healthcare', 'MED', v => `Team heals ${v}% max HP every 2s`],
    at: ['Food & Drink', 'F&B', v => `Team lifesteal ${v}% of damage`],
    kd: ['Business', 'BIZ', v => `+${v} gold per round`],
    it: ['IT', 'IT', v => `IT members +${v}% attack speed`],
    gd: ['Education', 'EDU', v => `Team +${v}% damage`],
    vp: ['Office', 'OFF', v => `Office members dodge ${v}% of attacks`],
    bk: ['Bodyguard', 'BG', v => `Bodyguards +${v}% HP`],
    cc: ['Grinder', 'GR', v => `Grinders +${v}% damage`],
    rm: ['Remote', 'RM', v => `Remote +${v}% attack speed`],
    dl: ['Backstabber', 'BS', v => `Backstabbers crit ${v}% (x2). Always leap behind enemies at the start`],
    hc: ['Support', 'SUP', v => `Team gains a ${v} shield at the start`],
    sep: ['Boss', 'BOSS', v => `Team +${v}% HP and damage`],
  },
  combo: {
    xd: ['Lightning Foundation', 'Pour concrete on the densest enemy cluster; the team gains shields.'],
    yt: ['Night Shift', 'Team heals 25% max HP and is cleansed of stuns.'],
    at: ['Hotpot Party', 'Boiling hotpot burns all enemies; the team heals.'],
    kd: ['Billion-Dollar Deal', 'Money rain crushes all enemies; your team earns 2 extra gold.'],
    it: ['Server Crash', 'All enemies disconnect: 1.5s stun and damage.'],
    gd: ['Parent Meeting', 'Enemies are called to the board: −35% attack speed for 4s and damage.'],
    vp: ['Office Gossip', 'Rumours spread across the floor: enemies −40% damage for 4s and lose HP from stress.'],
    bk: ['Steel Wall', 'The team gains a massive shield.'],
    cc: ['All-Nighter', 'Team +60% attack speed for 4s.'],
    rm: ['Zoom Call Dropped', 'Fire 8 heavy attachments at random enemies.'],
    dl: ['Double Backstab', 'Both backstabbers dash at the weakest enemy.'],
    hc: ['Supply Drop', 'The team heals and gains shields.'],
    sep: ['Board of Directors', 'Team +40% damage and attack speed for 5s.'],
  },
  items: {
    cafe: ['Iced Milk Coffee', '+25% attack speed'],
    ghe: ['Ergonomic Chair', '+450 HP'],
    ao: ['Company Uniform', '+35 armor'],
    but: ['Contract Pen', '+25% damage'],
    the: ['Employee of the Month', '+20% crit chance (x2 damage)'],
    nuoc: ['Energy Drink', '+18% lifesteal'],
    o: ['Sun Umbrella', '+18% dodge'],
    so: ['Planner Notebook', 'Start combat with +40% energy'],
    banhmi: ['Bánh Mì Pâté', '+250 HP, 200 shield at the start'],
    tainghe: ['Noise-Cancelling Headphones', 'Cast 40% faster, +10% attack speed'],
  },
  ach: {
    g1: ['First Day at Work', 'Finish 1 game'],
    g10: ['Veteran Employee', 'Finish 10 games'],
    k50: ['Mass Layoffs', 'Defeat 50 staff in total'],
    k300: ['Headhunter', 'Defeat 300 staff in total'],
    w20: ['Green KPI', 'Win 20 rounds in total'],
    w100: ['Employee of the Year', 'Win 100 rounds in total'],
    t4: ['Top 4', 'Finish a game in the top 4'],
    t1: ['Number One Corp', 'Win a game'],
    s3: ['First Director', 'Promote a unit to 3★'],
    gt: ['Gold Tier', 'Enter combat with a trait at gold tier'],
    cb: ['Perfect Teamwork', 'Trigger 10 combo skills'],
    eq: ['Fully Equipped', 'Equip 10 items'],
    sk: ['Office Wardrobe', 'Own 3 unit skins'],
    th: ['Architect', 'Own 3 board themes'],
  },
  themes: {
    go: 'Wooden Office',
    kinh: 'Glass Tower',
    ct: 'Construction Site',
    bv: 'Hospital',
    nh: 'Restaurant',
    sv: 'Server Room',
    tr: 'School Yard',
    tet: 'Lunar New Year Fair',
  },
  skint: { tet: 'Lunar New Year', he: 'Summer Beach', vang: 'Golden' },
  bots: {
    'Tập Đoàn Bê Tông Vững': 'Solid Concrete Group',
    'Bệnh Viện Tư Vạn An': 'Van An Private Hospital',
    'Chuỗi Phở Ông Tư': "Uncle Tu's Pho Chain",
    'Startup Deadline Corp': 'Startup Deadline Corp',
    'Trường Liên Cấp Ánh Dương': 'Sunshine K-12 School',
    'Cty TNHH Một Mình Tao': 'Me, Myself & I LLC',
    'Phần Mềm Bug Free': 'Bug Free Software',
  },
  waves: ['Grumpy clients', 'Flaky partners', 'Inspection team'],
  rank: ['', 'Staff', 'Team Lead', 'Director'],
  medal: ['Bronze', 'Silver', 'Gold'],
};
const VIS0 = { waves: [...WAVES], rank: [...RANK], medal: [...MEDALN] };
const bn = b => (b ? (LANG === 'en' ? EN.bots[b.name] || b.name : b.name) : '');
function applyLang() {
  const en = LANG === 'en';
  U.forEach(d => {
    if (!d._vi) d._vi = [d.n, d.skill.n, d.skill.d];
    const e = EN.units[d.id];
    d.n = en && e ? e[0] : d._vi[0];
    d.skill.n = en && e ? e[1] : d._vi[1];
    d.skill.d = en && e ? e[2] : d._vi[2];
  });
  ['kh', 'dt', 'tt'].forEach(id => {
    const d = UD[id];
    if (!d._vi) d._vi = [d.n];
    d.n = en ? EN.units[id][0] : d._vi[0];
  });
  for (const k in TR) {
    const T = TR[k];
    if (!T._vi) T._vi = [T.n, T.a, T.f];
    const e = EN.tr[k];
    T.n = en ? e[0] : T._vi[0];
    T.a = en ? e[1] : T._vi[1];
    T.f = en ? e[2] : T._vi[2];
  }
  for (const k in COMBO) {
    const c = COMBO[k];
    if (!c._vi) c._vi = [c.n, c.d];
    c.n = en ? EN.combo[k][0] : c._vi[0];
    c.d = en ? EN.combo[k][1] : c._vi[1];
  }
  for (const k in ITEMS) {
    const c = ITEMS[k];
    if (!c._vi) c._vi = [c.n, c.d];
    c.n = en ? EN.items[k][0] : c._vi[0];
    c.d = en ? EN.items[k][1] : c._vi[1];
  }
  for (const k in THEMES) {
    const t = THEMES[k];
    if (!t._vi) t._vi = t.n;
    t.n = en ? EN.themes[k] : t._vi;
  }
  for (const k in SKINT) {
    const t = SKINT[k];
    if (!t._vi) t._vi = t.n;
    t.n = en ? EN.skint[k] : t._vi;
  }
  [
    ['waves', WAVES],
    ['rank', RANK],
    ['medal', MEDALN],
  ].forEach(([k, a]) => a.forEach((_, i) => (a[i] = en ? EN[k][i] : VIS0[k][i])));
  // bản Bearbrick: không đổi title/lang của trang chính, chỉ dịch trong #office-root
  OFFICE_ROOT.querySelectorAll('[data-l]').forEach(el => {
    const h = HT[el.dataset.l];
    if (h) el.innerHTML = h[en ? 1 : 0];
  });
  OFFICE_ROOT.querySelectorAll('[data-lt]').forEach(el => {
    const h = HT[el.dataset.lt];
    if (h) {
      el.title = h[en ? 1 : 0];
      el.setAttribute('aria-label', h[en ? 1 : 0]);
    }
  });
}
const HT = {
  brand: ['Cờ Công Sở', 'Office Chess'],
  rep: ['Uy tín', 'Reputation'],
  strk: ['Chuỗi', 'Streak'],
  tHome: ['Về sảnh', 'Back to lobby'],
  tDmg: ['Ẩn/hiện số sát thương', 'Show/hide damage numbers'],
  tSnd: ['Bật/tắt âm thanh (dùng chung với game chính)', 'Sound on/off (shared with the main game)'],
  tExit: ['Về sảnh chính Bearbrick', 'Back to main lobby'],
  exitL: ['◀ Sảnh chính', '◀ Main lobby'],
  tSfx: ['Âm thanh', 'Sound effects'],
  tLang: ['Đổi ngôn ngữ cho cả web (Tiếng Việt / English)', 'Switch language for the whole site (Tiếng Việt / English)'],
  tHelp: ['Luật chơi', 'How to play'],
  medals: ['huy chương', 'medals'],
  lobby: ['Sảnh', 'Lobby'],
  shop: ['Cửa hàng', 'Shop'],
  ach: ['Thành tích', 'Achievements'],
  ready: ['Sẵn sàng vào ca?', 'Ready to clock in?'],
  earnH: ['Cách nhận huy chương', 'How to earn medals'],
  picksH: ['Top 8 tướng hay dùng', 'Top 8 most fielded units'],
  earnL: [
    '<li>Mỗi nhân sự đối thủ bị hạ gục: <b>+1</b></li><li>Mỗi vòng đấu thắng: <b>+3</b></li><li>Hạng cuối ván: #1 <b>+50</b>, #2 +35, #3 +25, #4 +15, #5 +10, #6 +6, #7 +4, #8 +2</li><li>Hoàn thành thành tích: thưởng thêm, nhận ở tab Thành tích</li>',
    '<li>Each enemy staff defeated: <b>+1</b></li><li>Each round won: <b>+3</b></li><li>Final placement: #1 <b>+50</b>, #2 +35, #3 +25, #4 +15, #5 +10, #6 +6, #7 +4, #8 +2</li><li>Achievements: extra rewards, claim them in the Achievements tab</li>',
  ],
  useH: ['Dùng huy chương', 'Spending medals'],
  useL: [
    '<li>Cửa hàng bán <b>7 giao diện sân</b>, mỗi cái gắn với một ngành; sở hữu là tướng ngành đó <b>+5% máu và công</b>.</li><li>Mỗi tướng có <b>3 skin</b>: Tết Sum Vầy, Hè Biển Xanh, Hoàng Kim. Tướng mặc skin <b>+10% máu và công</b>.</li><li>Tiến độ lưu trong trình duyệt này.</li>',
    '<li>The shop sells <b>7 board themes</b>, each tied to a trade; owning one gives that trade <b>+5% HP and ATK</b>.</li><li>Every unit has <b>3 skins</b>: Lunar New Year, Summer Beach, Golden. A unit wearing a skin gets <b>+10% HP and ATK</b>.</li><li>Progress is saved in this browser.</li>',
  ],
  sTheme: ['Giao diện sân', 'Board themes'],
  sSkin: ['Skin tướng', 'Unit skins'],
  closeL: ['Đóng ◀', 'Close ◀'],
  closeR: ['▶ Đóng', '▶ Close'],
  traits: ['Tộc hệ trên sàn', 'Active traits'],
  stats: ['Thống kê trận', 'Battle stats'],
  mDD: ['Sát thương', 'Damage'],
  mDT: ['Chống chịu', 'Tanked'],
  mHD: ['Hồi phục', 'Healing'],
  sMine: ['Đội bạn', 'Your team'],
  sFoe: ['Đối thủ', 'Opponent'],
  edgeL: ['◀ Tộc hệ', '◀ Traits'],
  edgeR: ['Xếp hạng ▶', 'Ranking ▶'],
  pwA: ['Lực chiến của bạn', 'Your power'],
  roll: ['Lọc CV mới (phím D)', 'Reroll (key D)'],
  xp: ['Mở rộng', 'Level up'],
  kD: ['Phím D', 'Key D'],
  kF: ['Phím F', 'Key F'],
  rank: ['Bảng xếp hạng doanh nghiệp', 'Company ranking'],
  log: ['Nhật ký', 'Log'],
  prof: ['Hồ sơ nhân sự', 'Staff profile'],
  profE: [
    'Bấm vào một tướng trên sân hoặc ghế chờ, hoặc rê chuột lên thẻ CV để xem hồ sơ và kỹ năng.',
    'Tap a unit on the board or bench, or hover a CV card, to see its profile and skill.',
  ],
  pwrT: [
    'Lực chiến ước tính từ máu, giáp, sát thương, tốc đánh, kỹ năng, tộc hệ và vật phẩm',
    'Power estimated from HP, armor, damage, attack speed, skills, traits and items',
  ],
  bankT: ['Ngân sách', 'Budget'],
};
