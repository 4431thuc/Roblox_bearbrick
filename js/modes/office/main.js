'use strict';
/* ---------- Cờ công sở — boot + vào/ra chế độ từ sảnh chính Bearbrick ----------
   officeEnter(): ẩn giao diện game chính, dừng render chính (main.js kiểm tra OFFICE.active), hiện #office-root,
   lần đầu thì khởi động (nạp save, R3D.init, vòng lặp frame). officeExit(): ngược lại, về enterMainMenu(). */
addEventListener('resize', () => {
  if (OFFICE.active) fit();
});
const drawer = (side, on) => {
  OFFICE_ROOT.classList.toggle(side === 'L' ? 'openL' : 'openR', on);
  if (on) OFFICE_ROOT.classList.remove(side === 'L' ? 'openR' : 'openL');
  sfx('click');
};
$('#edgeL').onclick = () => drawer('L', true);
$('#edgeR').onclick = () => drawer('R', true);
$('#scrim').onclick = () => {
  OFFICE_ROOT.classList.remove('openL', 'openR');
};
OFFICE_ROOT.querySelectorAll('[data-close]').forEach(
  b => (b.onclick = () => OFFICE_ROOT.classList.remove('openL', 'openR')),
);
$('#exitBtn').onclick = () => {
  sfx('click');
  officeExit();
};
/* nạp ván đang dở từ localStorage (hoặc ván mới) */
function officeLoadGame() {
  const g = loadGame();
  if (g && g.board && !g.over) {
    G = g;
    while (G.bench.length < 10) G.bench.push(null);
    G.stats = G.stats || newStats();
    G.bag = G.bag || [];
    C = null;
    if (!G.foe || !G.foe.length) pickOpp();
  } else {
    newGame();
  }
}
function officeBoot() {
  OFFICE.booted = true;
  applyLang();
  $('#dmgBtn').setAttribute('aria-pressed', SET.dmg);
  if (window.R3D) R3D.init();
  drawBG();
  officeLoadGame();
  OFFICE.reload = false;
  renderUI();
  renderStats();
  requestAnimationFrame(t => {
    last = t;
    frame(t);
  });
}
function officeEnter() {
  OFFICE.active = true;
  state.screen = 'office';
  document.body.classList.add('office-on');
  OFFICE_ROOT.hidden = false;
  if (typeof sound !== 'undefined') sound.syncBackgroundMusic?.(state.backgroundTheme, 'office');
  ainit();
  setAudio();
  $('#sndBtn').setAttribute('aria-pressed', !sound.muted);
  if (!OFFICE.booted) officeBoot();
  else if (OFFICE.reload) {
    // dữ liệu vừa được nạp từ JSON / xóa ở sảnh chính (game/save.js): nạp lại ván, giao diện sân, ảnh tướng
    OFFICE.reload = false;
    C = null;
    officeLoadGame();
    PR3.cache = {};
    drawBG();
    renderUI();
    renderStats();
  }
  OP.sync();
  toLobby();
  last = performance.now();
  setTimeout(fit, 0);
}
function officeExit() {
  if (C) {
    C.over = true;
    C = null;
  }
  saveGame();
  OFFICE.active = false;
  setAudio();
  OFFICE_ROOT.hidden = true;
  OFFICE_ROOT.classList.remove('openL', 'openR');
  document.body.classList.remove('office-on');
  enterMainMenu();
  updateMenuStatsUI();
}
