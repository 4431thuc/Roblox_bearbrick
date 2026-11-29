// Smoke test chế độ Cờ công sở (chuyển từ Game_2_office_chess/tools/smoke-test.js).
// Mở index.html bằng Chrome/Edge headless → sảnh chính → tab ♟️ Cờ công sở → ▶ Vào chơi → sảnh cờ
// → tự mua, xếp tướng, đánh N vòng → về sảnh chính. Báo mọi exception / console.error / warning.
// Dùng:  node tools/smoke-office.js [--rounds 6] [--size 1400x900] [--shot out.png] [--lobby-shot lobby.png]
//                                   [--combat-shot fight.png] [--menu-shot menu.png] [--lang <thư mục ảnh>]
// Yêu cầu: Node 22+ (fetch + WebSocket sẵn), Chrome hoặc Edge, mạng (Tailwind, Three.js từ CDN).
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};
const file = path.resolve(path.join(__dirname, '..', 'index.html'));
const ROUNDS = +opt('--rounds', 6);
const [W, H] = opt('--size', '1400x900').split('x').map(Number);
const mobile = W < 800;
const BROWSERS = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const exe = BROWSERS.find(p => fs.existsSync(p));
if (!exe) {
  console.error('Không tìm thấy Chrome/Edge. Đặt biến môi trường CHROME=<đường dẫn>.');
  process.exit(2);
}
const port = 9300 + Math.floor(Math.random() * 600);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'bb-office-smoke-'));
const ch = spawn(
  exe,
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${prof}`,
    `--window-size=${W},${H}`,
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const done = code => {
  try {
    ch.kill();
  } catch {}
  process.exit(code);
};

(async () => {
  let tabs;
  for (let i = 0; i < 60 && !tabs; i++) {
    try {
      tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    } catch {
      await sleep(200);
    }
  }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0;
  const pend = {};
  const errors = [];
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && pend[m.id]) {
      pend[m.id](m);
      delete pend[m.id];
    }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      errors.push('EXC: ' + (d.exception?.description || d.text) + ' @' + (d.url || '') + ':' + d.lineNumber);
    }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type))
      errors.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
  });
  const send = (method, params = {}) =>
    new Promise(r => {
      const i = ++id;
      pend[i] = r;
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const ev = async x => {
    const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true });
    return r.result.exceptionDetails
      ? 'ERR ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text)
      : r.result.result.value;
  };
  const snap = async name => {
    if (!name) return;
    const s = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(name, Buffer.from(s.result.data, 'base64'));
  };
  await send('Runtime.enable');
  await send('Page.enable');
  if (mobile)
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: 'file:///' + file.replace(/\\/g, '/') });
  for (let i = 0; i < 120 && (await ev(`typeof officeEnter === 'function' && typeof state === 'object'`)) !== true; i++)
    await sleep(250);
  await sleep(800);
  const o = {};
  // --lang <thư mục>: đổi sang English ở sảnh chính, tìm chữ tiếng Việt còn sót (chỉ chữ đang hiện),
  // vào thử Sinh tồn / Boom / Leo map và Cờ công sở bằng English, rồi đổi lại Tiếng Việt từ header cờ.
  if (opt('--lang')) {
    const dir = opt('--lang');
    const leftover = root => `(()=>{const R=${root},V=/[\\u00C0-\\u024F\\u1E00-\\u1EFF]/,out=new Set(),w=document.createTreeWalker(R,NodeFilter.SHOW_TEXT);
      for(let n=w.nextNode();n;n=w.nextNode()){const el=n.parentElement;if(!el||el.closest('script,style')||(R===document.body&&el.closest('#office-root')))continue;
      if(!el.getClientRects().length)continue;const t=n.data.trim();if(t&&V.test(t))out.add(t.slice(0,70))}return [...out]})()`;
    const L = (o.lang = { left: {} });
    await ev(`document.querySelector('#menu-btn-lang').click()`);
    await sleep(300);
    L.menu = await ev(`({lang: LANG, html: document.documentElement.lang, code: document.querySelector('#menu-btn-lang .lang-code').textContent,
      officeTab: document.querySelector('#mode-tab-office').textContent, saved: (saveManager.saveNow(true), JSON.parse(localStorage.getItem(saveManager.STORAGE_KEY)).lang)})`);
    await ev(`document.querySelector('#btn-toggle-game-modes').click()`);
    const tabs = await ev(`modeTabs`);
    L.left.modes = [];
    for (const t of tabs) {
      await ev(`selectModeTab('${t}')`);
      L.left.modes.push(...(await ev(leftover('document.body'))));
    }
    await ev(`selectModeTab('survivor')`);
    await snap(path.join(dir, 'menu-en.png'));
    await ev(`document.querySelector('#btn-toggle-skin-shop').click()`);
    L.left.shop = await ev(leftover('document.body'));
    await ev(`document.querySelector('#skin-shop-tab-weapons').click()`);
    L.left.shop.push(...(await ev(leftover('document.body'))));
    await ev(`document.querySelector('#btn-toggle-skin-shop').click()`);
    for (const [mode, map] of [['survivor', 'map1'], ['bomber', 'map1'], ['climb', 'map1']]) {
      await ev(`startGameMode('${mode}', '${map}')`);
      await sleep(2500);
      L.left[mode] = await ev(leftover('document.body'));
      await snap(path.join(dir, `${mode}-en.png`));
      await ev(`enterMainMenu()`);
      await sleep(400);
    }
    await ev(`officeEnter()`);
    await sleep(2500);
    L.office = await ev(`({brand: document.querySelector('#office-root h1').textContent, unit0: U[0].n, exit: document.querySelector('#exitBtn').textContent})`);
    L.left.officeLobby = await ev(leftover('OFFICE_ROOT'));
    await snap(path.join(dir, 'office-lobby-en.png'));
    await ev(`enterGame(true)`);
    await sleep(1500);
    L.left.officeGame = await ev(leftover('OFFICE_ROOT'));
    await snap(path.join(dir, 'office-game-en.png'));
    await ev(`document.querySelector('#langBtn').click()`);
    await sleep(300);
    L.back = await ev(`({lang: LANG, brand: document.querySelector('#office-root h1').textContent, unit0: U[0].n,
      officeTab: document.querySelector('#mode-tab-office').textContent, play: document.querySelector('#btn-start-climb-1-play').textContent})`);
    await ev(`toLobby(); officeExit()`);
    await sleep(500);
  }
  // sảnh chính → tab Cờ công sở → ▶ Vào chơi
  o.enter = await ev(`(()=>{document.querySelector('#btn-toggle-game-modes').click();document.querySelector('#mode-tab-office').click();
    const p=document.querySelector('#btn-start-office-play'); if(!p) return 'no play button'; p.click();
    return {screen: state.screen, rootVisible: !document.querySelector('#office-root').hidden, inLobby: inLobby()}})()`);
  await sleep(2500);
  await snap(opt('--lobby-shot'));
  o.data = await ev(
    `({r3d: !!(window.R3D && R3D.on), portraits: Object.keys(PR3.cache).length, units:U.length, style: CHIBI.style, missingVIS:U.filter(u=>!VIS[u.id]).length})`,
  );
  o.lobby = await ev(
    `(()=>{const r={};document.querySelector('#ltabs [data-t=shop]').click();r.themes=document.querySelectorAll('#shopBody .tcard').length;document.querySelector('#stabs [data-s=skin]').click();r.skinRows=document.querySelectorAll('#shopBody .sk').length;document.querySelector('#ltabs [data-t=ach]').click();r.ach=document.querySelectorAll('#achList .ach').length;document.querySelector('#ltabs [data-t=home]').click();return r})()`,
  );
  // --roster out.png [--roster-skins ,tet,he,vang]: ảnh toàn thân mọi tướng + 3 quái (kiểm tra model Bearbrick, skin luân phiên)
  if (opt('--roster')) {
    const url = await ev(`(()=>{const SKINS_ROSTER=${JSON.stringify((opt('--roster-skins','')).split(','))};const list=[...U,UD.kh,UD.dt,UD.tt],n=11,s=150,c=document.createElement('canvas');
      c.width=n*s;c.height=Math.ceil(list.length/n)*(s+18);const x=c.getContext('2d');x.fillStyle='#0b1230';x.fillRect(0,0,c.width,c.height);
      x.font='bold 12px Inter';x.fillStyle='#fff';x.textAlign='center';
      list.forEach((d,i)=>{const X=(i%n)*s,Y=Math.floor(i/n)*(s+18);const sk=d.creep?'':SKINS_ROSTER[i%SKINS_ROSTER.length];x.drawImage(sprite(d,sk),X,Y,s,s);x.fillText(d.n+(sk?' · '+sk:''),X+s/2,Y+s+12)});
      return c.toDataURL()})()`);
    fs.writeFileSync(opt('--roster'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await ev(`enterGame(true)`);
  // --themes <thư mục>: chụp sân của từng giao diện (theme-<key>.png), rồi trả về giao diện ban đầu
  if (opt('--themes')) {
    const keys = await ev('Object.keys(THEMES)'),
      cur = await ev('P.equip.theme');
    for (const k of keys) {
      await ev(`P.equip.theme='${k}'; drawBG();`);
      await sleep(900);
      await snap(path.join(opt('--themes'), `theme-${k}.png`));
    }
    await ev(`P.equip.theme='${cur}'; drawBG();`);
  }
  await ev(`document.querySelector('#helpBtn').click()`);
  await ev(`closeModal()`);
  const auto = `(()=>{ if(C) return 'combat'; if(G.over) return 'over';
    if(!document.querySelector('#modal').hidden){const c=document.querySelector('#modal .icard'); if(c) c.click(); else closeModal();}
    while(G.bag&&G.bag.length){const i=G.board.findIndex(u=>u&&(u.items||[]).length<3); if(i<0)break; equipAt(0,{a:'board',i});}
    for(let k=0;k<5;k++){ if(G.gold>=6){ const j=G.shop.findIndex(x=>x&&UD[x].cost<=G.gold-2); if(j>=0) buy(j);} }
    if(G.gold>=8&&G.lvl<8) buyXP();
    const free=[...Array(56).keys()].filter(i=>i>=28&&!G.board[i]);
    G.bench.forEach((u,b)=>{ if(u && G.board.filter(Boolean).length<G.lvl && free.length){ G.board[free.shift()]=u; G.bench[b]=null; } });
    renderUI(); startCombat(); speed=3; return 'r'+G.round; })()`;
  const trace = [];
  let fightShot = opt('--combat-shot');
  for (let t = 0; t < ROUNDS * 60; t++) {
    const s = await ev(auto);
    if (s !== 'combat') trace.push(s);
    else if (fightShot && (await ev('C && C.t > 4'))) {
      await snap(fightShot);
      fightShot = null;
    }
    if (s === 'over' || String(s).startsWith('ERR')) break;
    if (+String(s).slice(1) >= ROUNDS) break;
    await sleep(500);
  }
  o.trace = trace.join(' ');
  o.state = await ev(
    `({round:G.round, hp:G.hp, lvl:G.lvl, board:G.board.filter(Boolean).map(u=>u.id+'★'+u.star).join(', '), kills:G.stats.kills})`,
  );
  await snap(opt('--shot'));
  // hết ván: chữ VICTORY bay lên (overlay của game chính) rồi mới hiện bảng kết quả
  o.gemsBefore = await ev('state.totalStarsAllTime');
  o.result = await ev(`(()=>{if(C){C.over=true;C=null;} gameOver(true); const ov=document.querySelector('#result-sequence-overlay');
    return {overlay: !ov.classList.contains('hidden'), label: document.querySelector('#result-sequence-label').textContent, modalBefore: !document.querySelector('#modal').hidden}})()`);
  await sleep(3600);
  o.result.modalAfter = await ev(`!document.querySelector('#modal').hidden && document.querySelector('#modal h2').textContent`);
  o.result.gemRow = await ev(`!!document.querySelector('#modal .reward .gem')`);
  o.result.gemsAfter = await ev('state.totalStarsAllTime');
  await ev('closeModal()');
  // meta: mua giao diện + skin bằng huy chương, nhận thành tích, xuất → xóa → nạp lại save
  o.meta = await ev(`(()=>{const r={}; toLobby(); P.medals += 2000; renderLobby();
    document.querySelector('#ltabs [data-t=shop]').click(); document.querySelector('#stabs [data-s=theme]').click();
    const bt=document.querySelector('#shopBody [data-buytheme]'); const tk=bt&&bt.dataset.buytheme; bt&&bt.click();
    r.boughtTheme = tk && P.own.themes.includes(tk);
    document.querySelector('#stabs [data-s=skin]').click();
    const bs=document.querySelector('#shopBody [data-buyskin]'); const sk=bs&&bs.dataset.buyskin; bs&&bs.click();
    r.boughtSkin = sk && P.own.skins.includes(sk.replace('|','|'));
    document.querySelector('#ltabs [data-t=ach]').click();
    const cl=document.querySelector('#achList [data-claim]'); const before=P.medals; cl&&cl.click(); r.claimed = cl ? P.medals > before : 'none ready';
    document.querySelector('#ltabs [data-t=home]').click();
    const snap = officeSaveData(); r.medals = P.medals;
    saveManager.resetAllData(); r.afterReset = P.medals + '/' + P.own.themes.length + '/' + state.totalStarsAllTime;
    officeLoadSaveData(snap); r.afterLoad = P.medals === snap.profile.medals && P.own.themes.length === snap.profile.own.themes.length;
    return r})()`);
  // file JSON thật: payload như exportToJsonFile → xóa dữ liệu → importFromJsonFile
  o.meta.jsonFile = await ev(`(async()=>{const p=saveManager.buildPayload(); p.officeChess=officeSaveData(); const want=[P.medals,state.totalStarsAllTime];
    saveManager.resetAllData(); saveManager.importFromJsonFile(new File([JSON.stringify(p)],'save.json'));
    await new Promise(r=>setTimeout(r,500)); return P.medals===want[0] && state.totalStarsAllTime===want[1] && p.officeChess.profile.medals===want[0]})()`);
  // ra sảnh chính rồi vào lại: OFFICE.reload nạp lại ván, sảnh hiện số huy chương mới
  await ev(`officeExit()`);
  o.meta.menuText = await ev(`document.querySelector('#office-progress').textContent`);
  await ev(`officeEnter()`);
  await sleep(600);
  o.meta.reenter = await ev(`({reload: OFFICE.reload, medalsShown: document.querySelector('#medv').textContent, round: G.round})`);
  // về sảnh cờ rồi về sảnh chính
  o.exit = await ev(`(()=>{if(C){C.over=true;C=null;} toLobby(); document.querySelector('#exitBtn').click();
    return {screen: state.screen, rootHidden: document.querySelector('#office-root').hidden, auOn: AU.on.m}})()`);
  await sleep(800);
  await snap(opt('--menu-shot'));
  console.log(JSON.stringify(o, null, 1));
  // cảnh báo có sẵn của game chính (Tailwind CDN), không liên quan chế độ cờ; Chrome headless
  // không cho khóa chuột khi --lang vào thử Leo map / Boom (requestPointerLock), không phải lỗi game
  const errs = [...new Set(errors)].filter(
    e => !e.includes('cdn.tailwindcss.com should not be used') && !e.includes('not valid for pointer lock'),
  );
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'OK — không có lỗi JS');
  ws.close();
  done(errs.length || trace.some(s => String(s).startsWith('ERR')) ? 1 : 0);
})().catch(e => {
  console.error(e);
  done(1);
});
