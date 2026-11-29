'use strict';
/* ---------- Cờ công sở: Bearbrick của người chơi đứng cạnh bàn cờ ("Giám đốc công ty") ----------
   Dựng bằng BearbrickCharacter của game chính (skin đang mặc state.skin), chỉ để trang trí:
   đứng ở mép phải nửa sân nhà (chỗ trống trong B3.placeProps), nhảy mừng khi thắng vòng (OP.react(true)), lắc đầu khi thua.
   OP.sync() gọi khi vào chế độ (dựng lại nếu đổi skin); OP.update(dt) gọi trong B3.update. */
const OP = { char: null, skin: null, jump: 0, sad: 0, t: 0, pos: [4.0, -0.3, 1.75] };
OP.sync = function () {
  if (!R3D.ready || typeof BearbrickCharacter === 'undefined') return;
  const sk = state.skin;
  if (OP.char && OP.skin === sk) return;
  if (OP.char) R3D.boardRoot.remove(OP.char.root);
  const c = new BearbrickCharacter(sk);
  scene.remove(c.root); // constructor gắn vào scene chính; chuyển sang scene của chế độ cờ
  c.setWeaponsEquipped(false);
  c.setMeleeWeapon(null);
  c.root.scale.setScalar(0.27);
  c.root.position.set(...OP.pos);
  c.root.rotation.y = Math.PI - 0.75; // Bearbrick nhìn về -Z: quay mặt về camera, hơi chếch vào bàn
  c.root.traverse(m => {
    if (m.isMesh) m.castShadow = true;
  });
  R3D.boardRoot.add(c.root);
  OP.char = c;
  OP.skin = sk;
};
OP.react = function (win) {
  if (win) OP.jump = 1.4;
  else OP.sad = 1.2;
};
OP.update = function (dt) {
  const c = OP.char;
  if (!c) return;
  OP.t += dt;
  const air = OP.jump > 0;
  if (air) OP.jump = Math.max(0, OP.jump - dt);
  if (OP.sad > 0) OP.sad = Math.max(0, OP.sad - dt);
  // nhảy 2 nhịp khi thắng; lắc đầu khi thua
  const hop = air ? Math.abs(Math.sin(OP.jump * Math.PI * 1.45)) * 0.55 : 0;
  c.root.position.y = OP.pos[1] + hop;
  c.animate(dt, 0, !air || hop < 0.05, air ? 4 : 0, OP.t, 0, false, false);
  if (air) {
    c.leftArmGroup.rotation.x = c.rightArmGroup.rotation.x = 2.7;
    c.leftArmGroup.rotation.z = 0.3;
    c.rightArmGroup.rotation.z = -0.3;
  }
  if (OP.sad > 0) c.headPivot.rotation.y = Math.sin(OP.t * 14) * 0.35 * OP.sad;
};
