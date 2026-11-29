'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js renderer: lõi (scene, camera, ánh sáng, bloom, ánh xạ toạ độ, input) ----------
   Hệ toạ độ thế giới: 1 ô = 1 đơn vị. Sàn ở mặt phẳng y=0. Trục X sang phải, Z hướng về camera (phía người chơi).
   Toạ độ bàn cờ 2D (px, py) của logic → thế giới: x = px/CELL - 3.5, z = py/CELL - 4.
   Canvas WebGL (#cv3) nằm dưới #cv; #cv là lớp HUD trong suốt (thanh máu, chữ, cut-in) và vẫn nhận input. */
var R3D = {
  ok: false, // trình duyệt có WebGL + THREE (bắt buộc — game chỉ còn renderer 3D)
  on: false,
  ready: false,
  frameNo: 0,
  hud: [], // hàng đợi vẽ HUD (hàm nhận ctx) cho frame hiện tại
};
(function detectWebGL() {
  if (typeof THREE === 'undefined') return;
  try {
    const c = document.createElement('canvas');
    R3D.ok = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) {}
})();

/* ---- ánh xạ toạ độ ---- */
const W3 = {
  x: px => px / CELL - 3.5,
  z: py => py / CELL - 4,
  // chân tướng (logic đặt py thấp hơn tâm ô 8px)
  foot: (px, py, out = new THREE.Vector3()) => out.set(px / CELL - 3.5, 0, (py - 8) / CELL - 4),
  ground: (x, y, out = new THREE.Vector3()) => out.set(x / CELL - 3.5, 0.03, (y - 8) / CELL - 4),
  // 1 đơn vị chiều cao thế giới ≈ 65px chiều dọc của sprite 2D
  VH: 58,
};
/* Điểm "trên không" của hiệu ứng 2D (x, y): nếu gần một tướng thì neo vào tướng đó (y lệch lên = độ cao),
   nếu không thì đặt trên mặt phẳng cao 0,7. */
W3.air = function (x, y, out = new THREE.Vector3()) {
  let best = null,
    bd = 1e9;
  if (C)
    for (const f of C.f) {
      if (!f.alive) continue;
      const dx = Math.abs(f.px - x),
        dy = f.py - y;
      if (dx < 34 && dy > -16 && dy < 120) {
        const d = dx + Math.abs(dy - 24) * 0.3;
        if (d < bd) {
          bd = d;
          best = f;
        }
      }
    }
  if (best) return out.set(x / CELL - 3.5, clamp((best.py + 27 - y) / W3.VH, 0.05, 2.3), (best.py - 8) / CELL - 4);
  return out.set(x / CELL - 3.5, 0.72, (y + 12) / CELL - 4);
};
/* Màu CSS (#hex, rgb(), rgba(), tên) → { c: THREE.Color, a } — tự tách alpha để không bị cảnh báo. */
const COL = {};
function c3(s) {
  if (COL[s]) return COL[s];
  let a = 1,
    css = s || '#ffffff';
  const m = /^rgba?\(([^)]+)\)$/.exec(css.replace(/\s+/g, ''));
  if (m) {
    const p = m[1].split(',');
    css = `rgb(${p[0]},${p[1]},${p[2]})`;
    if (p[3] != null) a = +p[3];
  }
  const c = new THREE.Color();
  c.setStyle(css);
  return (COL[s] = { c, a });
}

R3D.init = function () {
  if (R3D.ready) return;
  if (!R3D.ok) {
    $('#banner').textContent = L(
      'Trình duyệt cần hỗ trợ WebGL để hiển thị sân đấu 3D',
      'This browser needs WebGL to show the 3D board',
    );
    return;
  }
  const cv3 = document.createElement('canvas');
  cv3.id = 'cv3';
  cv.parentNode.insertBefore(cv3, cv);
  // máy yếu / điện thoại: giảm độ phân giải và bóng đổ
  const low = matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  R3D.low = low;
  const renderer = new THREE.WebGLRenderer({ canvas: cv3, antialias: !low, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, TW / TH, 0.1, 120);
  // ánh sáng: trời ấm + nắng chính có bóng + viền xanh phía sau cho nhân vật nổi khối
  const hemi = new THREE.HemisphereLight(0xfff1dc, 0x5a4a36, 1.05);
  const key = new THREE.DirectionalLight(0xfff4e6, 1.9);
  key.position.set(-4.5, 11, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 32 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.025;
  const rim = new THREE.DirectionalLight(0x9fc3ff, 1.1);
  rim.position.set(3, 6, -9);
  scene.add(hemi, key, key.target, rim);
  // đèn chớp dùng chung cho hiệu ứng (số lượng cố định để không phải biên dịch lại shader)
  const flashes = [0, 1, 2].map(() => {
    const p = new THREE.PointLight(0xffffff, 0, 5, 2);
    p.userData = { t: 0, d: 1, i: 0 };
    scene.add(p);
    return p;
  });
  const composer = new THREE.EffectComposer(renderer);
  composer.addPass(new THREE.RenderPass(scene, camera));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(512, 512), 0.6, 0.45, 1.15);
  composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());
  const fxRoot = new THREE.Group(),
    unitRoot = new THREE.Group(),
    boardRoot = new THREE.Group();
  scene.add(boardRoot, unitRoot, fxRoot);
  Object.assign(R3D, {
    cv3,
    renderer,
    scene,
    camera,
    hemi,
    key,
    rim,
    flashes,
    composer,
    bloom,
    fxRoot,
    unitRoot,
    boardRoot,
  });
  R3D.ray = new THREE.Raycaster();
  R3D.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  R3D.cam = { base: new THREE.Vector3(), look: new THREE.Vector3(0, 0, 0.35), focus: 0, fx: 0, fz: 0 };
  B3.build();
  R3D.ready = true;
  R3D.on = true;
  R3D.resize();
};

R3D.themeChanged = () => B3.themeChanged();
/* Camera đặt phía sau-trên người chơi, tự lùi xa vừa đủ để thấy toàn bộ sàn + ghế chờ trong khung #cv. */
R3D.fitCamera = function () {
  const cam = R3D.camera,
    el = (50 * Math.PI) / 180,
    dir = new THREE.Vector3(0, Math.sin(el), Math.cos(el)),
    look = R3D.cam.look,
    pts = [
      [-3.6, 0, -4.1],
      [3.6, 0, -4.1],
      [-3.6, 1.9, -4.1],
      [3.6, 1.9, -4.1],
      [-3.6, 0, 5.05],
      [3.6, 0, 5.05],
      // Bearbrick người chơi đứng mép phải nửa sân nhà (player3d.js OP.pos)
      [4.3, 0.5, 1.75],
    ].map(p => new THREE.Vector3(...p)),
    v = new THREE.Vector3();
  cam.clearViewOffset(); // dò khoảng cách theo khung #cv; applyView() gắn lại view toàn màn sau đó
  R3D.voKey = '';
  cam.aspect = TW / TH;
  cam.updateProjectionMatrix();
  let lo = 6,
    hi = 60;
  for (let i = 0; i < 26; i++) {
    const d = (lo + hi) / 2;
    cam.position.copy(look).addScaledVector(dir, d);
    cam.lookAt(look);
    cam.updateMatrixWorld();
    const ok = pts.every(p => {
      v.copy(p).project(cam);
      return Math.abs(v.x) < 0.94 && v.y < 0.9 && v.y > -0.97;
    });
    if (ok) hi = d;
    else lo = d;
  }
  R3D.cam.base.copy(look).addScaledVector(dir, hi);
  if (R3D.scene.fog) {
    // toàn màn: đảo rộng hơn, đẩy sương ra xa để mép đất hai bên không bị mù
    R3D.scene.fog.near = hi + (R3D.full ? 12 : 6);
    R3D.scene.fog.far = hi + (R3D.full ? 46 : 26);
  }
};

/* Bản Bearbrick: màn rộng (≥900px) thì canvas 3D phủ toàn màn phía sau mọi panel (class full3d trên OFFICE_ROOT);
   camera vẫn căn bàn cờ đúng vào khung #cv nhờ setViewOffset, phần thừa hai bên/phía dưới là đất nền + đồ vật.
   Màn hẹp: canvas 3D nằm đúng khung #cv như bản gốc. */
R3D.fullMQ = matchMedia('(min-width: 900px)');
R3D.resize = function () {
  if (!R3D.ready) return;
  const c3v = R3D.cv3,
    w = cv.clientWidth,
    h = cv.clientHeight;
  if (!w || !h) return;
  const full = R3D.fullMQ.matches;
  if (full !== R3D.full) {
    R3D.full = full;
    OFFICE_ROOT.classList.toggle('full3d', full);
    if (full) OFFICE_ROOT.prepend(c3v);
    else cv.parentNode.insertBefore(c3v, cv);
    c3v.removeAttribute('style');
    const sc = R3D.key.shadow.camera,
      e = full ? 12 : 7; // vùng đổ bóng phủ cả đồ vật vòng ngoài
    Object.assign(sc, { left: -e, right: e, top: e, bottom: -e });
    sc.updateProjectionMatrix();
    if (B3.root) B3.themeChanged(); // đồ vật xếp lại theo bố cục (vòng rộng khi toàn màn)
  }
  let W = w,
    H = h;
  if (full) {
    W = innerWidth;
    H = innerHeight;
  } else
    Object.assign(c3v.style, { left: cv.offsetLeft + 'px', top: cv.offsetTop + 'px', width: w + 'px', height: h + 'px' });
  // toàn màn nhiều điểm ảnh hơn ~3 lần: hạ trần pixel ratio
  R3D.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, R3D.low ? 1.25 : full ? 1.4 : 1.75));
  R3D.renderer.setSize(W, H, false);
  R3D.composer.setPixelRatio(R3D.renderer.getPixelRatio());
  R3D.composer.setSize(W, H);
  R3D.fitCamera();
  R3D.applyView();
};
/* Gắn view toàn màn: khung frustum gốc (tỉ lệ TW:TH) ứng với hình chữ nhật của #cv trên màn hình.
   Gọi mỗi frame (rẻ: chỉ đổi khi #cv dời chỗ do cuộn, mở drawer, đổi cỡ). */
R3D.applyView = function () {
  const cam = R3D.camera;
  if (!R3D.full) {
    R3D.vo = null;
    return;
  }
  const r = cv.getBoundingClientRect(),
    k = [r.left, r.top, r.width, r.height, innerWidth, innerHeight].map(Math.round).join();
  if (k === R3D.voKey || !r.width || !r.height) return;
  R3D.voKey = k;
  R3D.vo = { x: r.left, y: r.top, w: r.width, h: r.height, W: innerWidth, H: innerHeight };
  cam.setViewOffset(r.width, r.height, -r.left, -r.top, innerWidth, innerHeight);
};

/* chiếu điểm thế giới → toạ độ HUD (logic TW×TH của #cv) */
const _pv = new THREE.Vector3();
R3D.toScreen = function (p) {
  _pv.copy(p).project(R3D.camera);
  const o = R3D.vo;
  if (o) {
    const sx = ((_pv.x + 1) / 2) * o.W - o.x,
      sy = ((1 - _pv.y) / 2) * o.H - o.y;
    return [(sx / o.w) * TW, (sy / o.h) * TH, _pv.z];
  }
  return [((_pv.x + 1) / 2) * TW, ((1 - _pv.y) / 2) * TH, _pv.z];
};
/* toạ độ bàn cờ 2D (px) của một điểm trên không → màn hình */
R3D.boardToScreen = (x, y) => R3D.toScreen(W3.air(x, y));

const _ndc = new THREE.Vector2(),
  _hit = new THREE.Vector3();
R3D.loc = function (e, pickUnits) {
  // toàn màn: tia bắn theo cả khung nhìn (canvas 3D ở góc 0,0), camera đã có view offset
  const o = R3D.vo,
    r = o ? { left: 0, top: 0, width: o.W, height: o.H } : cv.getBoundingClientRect();
  _ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
  R3D.ray.setFromCamera(_ndc, R3D.camera);
  if (pickUnits) {
    const hit = R3D.ray.intersectObjects(U3.pickables(), true)[0];
    if (hit) {
      let o = hit.object;
      while (o && !o.userData.view) o = o.parent;
      if (o) return o.userData.view.anchor.slice();
    }
  }
  if (!R3D.ray.ray.intersectPlane(R3D.ground, _hit)) return [-999, -999];
  return [(_hit.x + 3.5) * CELL, (_hit.z + 4) * CELL];
};

/* đèn chớp tạm thời tại vị trí p */
R3D.flash = function (p, color, intensity = 6, dur = 0.35) {
  const l = R3D.flashes.reduce((a, b) => (a.userData.i <= b.userData.i ? a : b));
  l.position.copy(p).setY(Math.max(0.5, p.y + 0.3));
  l.color.copy(c3(color).c);
  intensity = Math.min(3, intensity * 0.4); // giữ thấp: mặt bàn sáng quá sẽ làm bloom loang trắng cả màn hình
  l.userData = { t: 0, d: dur, i: intensity };
  l.intensity = intensity;
};

R3D.updateCamera = function (dt) {
  const cam = R3D.camera,
    S = R3D.cam;
  // cận cảnh nhẹ khi tướng 4–5 vàng hoặc 3★ tung chiêu (cut-in)
  let want = 0;
  if (C && C.cut && !C.cut.combo && C.spot && C.spot.f && C.spot.f.alive && (C.cut.d.cost >= 4 || C.cut.star === 3)) {
    want = 1;
    S.fx += (W3.x(C.spot.f.px) - S.fx) * Math.min(1, dt * 6);
    S.fz += (W3.z(C.spot.f.py) - S.fz) * Math.min(1, dt * 6);
  }
  S.focus += (want - S.focus) * Math.min(1, dt * (want ? 5 : 3));
  // điểm nhìn trượt về phía tướng đang tung chiêu, camera tịnh tiến theo rồi tiến lại gần (dolly)
  const tx = S.look.x + (S.fx - S.look.x) * S.focus * 0.45,
    tz = S.look.z + (S.fz - S.look.z) * S.focus * 0.45;
  cam.position.set(S.base.x + tx - S.look.x, S.base.y, S.base.z + tz - S.look.z);
  _pv.set(tx, 0.4, tz);
  cam.position.lerp(_pv, S.focus * 0.2);
  const k = S.focus * 0.2;
  let shx = 0,
    shy = 0;
  if (C && C.shake > 0) {
    C.shake = Math.max(0, C.shake - dt * 30);
    shx = ((Math.random() - 0.5) * C.shake) / 70;
    shy = ((Math.random() - 0.5) * C.shake) / 70;
  }
  cam.position.x += shx;
  cam.position.y += shy;
  cam.lookAt(tx + shx, 0.35 * (1 - k), tz);
  cam.updateMatrixWorld();
};

R3D.frame = function (dt) {
  R3D.frameNo++;
  R3D.hud.length = 0;
  ctx.setTransform(CVR, 0, 0, CVR, 0, 0);
  ctx.clearRect(0, 0, TW, TH);
  // không làm tối sân khi tung chiêu: chỉ logic làm chậm các tướng khác (C.spot) vẫn giữ
  R3D.hemi.intensity = 1.05;
  R3D.key.intensity = 1.9;
  R3D.rim.intensity = 1.1;
  R3D.rim.color.set(0x9fc3ff);
  R3D.applyView();
  R3D.updateCamera(dt);
  R3D.flashes.forEach(l => {
    const u = l.userData;
    if (u.i <= 0) return;
    u.t += dt;
    l.intensity = Math.max(0, u.i * (1 - u.t / u.d));
    if (u.t >= u.d) {
      u.i = 0;
      l.intensity = 0;
    }
  });
  B3.update(dt);
  U3.sync(dt);
  FX3.begin();
  if (C) {
    const sdt = tickFx(dt, FX3.draw);
    FX3.projectiles(sdt);
    FX3.telegraphs();
    if (C.cut) {
      const cut = C.cut;
      R3D.hud.push(() => {
        ctx.save();
        ctx.translate(PX, PT);
        drawCut(cut, sdt);
        ctx.restore();
      });
    }
  }
  FX3.end(dt);
  R3D.composer.render(dt);
  // ---- HUD ----
  H3.units();
  R3D.hud.forEach(fn => fn(ctx));
  if (!C) H3.preview();
  drawChat(dt, (x, y) => R3D.toScreen(W3.air(x, y)));
};
