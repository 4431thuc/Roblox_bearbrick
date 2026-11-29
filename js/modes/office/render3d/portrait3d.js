'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- ảnh nhân vật 3D cho giao diện ----------
   portrait(d, sk) → dataURL nửa người (thẻ CV, hồ sơ, sảnh, cửa hàng skin).
   sprite(d, sk)   → canvas toàn thân (nhân vật đi lại ở sảnh, xem trước skin, banner cut-in).
   Dùng một WebGLRenderer nhỏ riêng (preserveDrawingBuffer) rồi chép ra canvas 2D, cache theo id+skin.
   Bản Bearbrick: bảng thống kê trận cũng dùng portrait() (model 3D); portrait2d chỉ còn để dự phòng khi không có WebGL. */
const PR3 = { r: null, cache: {} };
PR3.init = function () {
  if (PR3.r) return true;
  if (!R3D.ok) return false;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.setClearColor(0x000000, 0);
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4a36, 1.3));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
  key.position.set(-2, 3, 4);
  const rim = new THREE.DirectionalLight(0x9fc3ff, 1.4);
  rim.position.set(2.5, 2, -3);
  sc.add(key, rim);
  Object.assign(PR3, { r, sc, cam: new THREE.PerspectiveCamera(24, 1, 0.1, 20) });
  return true;
};
PR3.draw = function (d, sk, full, w, h) {
  const { r, sc, cam } = PR3;
  r.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  const inst = CHIBI.instance(d, sk),
    H = 1.08 * inst.base;
  inst.root.rotation.y = 0.38;
  inst.armR.rotation.set(-0.55, 0, 0.35);
  inst.head.rotation.set(0.05, 0.12, 0);
  sc.add(inst.root);
  if (full) {
    cam.position.set(0.25, H * 0.62, 3.7);
    cam.lookAt(0, H * 0.5, 0);
  } else {
    cam.position.set(0.2, H * 0.98, 2.3);
    cam.lookAt(0, H * 0.7, 0);
  }
  r.render(sc, cam);
  sc.remove(inst.root);
  CHIBI.dispose(inst);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(r.domElement, 0, 0);
  return c;
};
function portrait(d, sk) {
  if (sk === undefined) sk = skinOf(d);
  const key = 'P' + d.id + '|' + (sk || '');
  if (PR3.cache[key]) return PR3.cache[key];
  if (!PR3.init()) return portrait2d(d, sk);
  return (PR3.cache[key] = PR3.draw(d, sk, false, 240, 240).toDataURL());
}
function sprite(d, sk) {
  const key = 'S' + d.id + '|' + (sk || '');
  if (PR3.cache[key]) return PR3.cache[key];
  if (!PR3.init()) {
    const c = document.createElement('canvas');
    c.width = c.height = 160;
    const x = c.getContext('2d');
    x.scale(1.6, 1.6);
    paint(x, d, sk);
    return (PR3.cache[key] = c);
  }
  return (PR3.cache[key] = PR3.draw(d, sk, true, 256, 256));
}
