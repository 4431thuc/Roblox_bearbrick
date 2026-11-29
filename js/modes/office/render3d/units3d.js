'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js: tướng trên sân (đồng bộ từ G / C mỗi frame, hoạt ảnh, vòng tộc hệ, khiên, choáng, chết) ----------
   Mỗi tướng hiển thị là một "view" có khoá ổn định:
   - lúc chuẩn bị: 'u'+uid (cùng khoá khi chuyển ghế chờ ↔ sàn → trượt mượt), đối thủ xem trước: 'foe'+i
   - trong trận: f._vk của fighter. View cũ cùng id + phe được "nhận nuôi" để không bị nháy khi vào/ra trận. */
const U3 = { views: new Map(), seq: 0, S: 1.05 }; // S: tỉ lệ nhân vật so với ô
const UG = {
  ring: (a, b) => {
    const g = new THREE.RingGeometry(a, b, 48);
    g.rotateX(-Math.PI / 2);
    return g;
  },
  plane: () => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.rotateX(-Math.PI / 2);
    return g;
  },
};
UG.tr = UG.ring(0.31, 0.37);
UG.rl = UG.ring(0.22, 0.26);
UG.side = UG.ring(0.4, 0.46); // Bearbrick: vòng ngoài theo phe (xanh = ta, đỏ = địch)
UG.disc = (() => {
  const g = new THREE.CircleGeometry(0.42, 40);
  g.rotateX(-Math.PI / 2);
  return g;
})();
UG.flat = UG.plane();
UG.ico = new THREE.IcosahedronGeometry(0.62, 1);
UG.sph = new THREE.SphereGeometry(0.6, 24, 16);

U3.pickables = () => {
  const out = [];
  U3.views.forEach(v => !v.dying && out.push(v.inst.root));
  return out;
};
U3.create = function (w) {
  const g = new THREE.Group(),
    inst = CHIBI.instance(w.d, w.sk),
    v = {
      key: w.key,
      id: w.d.id,
      sk: w.sk,
      side: w.side,
      d: w.d,
      inst,
      g,
      pos: new THREE.Vector3(),
      last: new THREE.Vector3(),
      yaw: 0,
      phase: Math.random() * 6,
      scale: 1,
      anchor: [0, 0],
    };
  inst.root.userData.view = v;
  g.add(inst.root);
  // vòng dưới chân
  const lm = c =>
    new THREE.MeshBasicMaterial({
      color: c3(c).c.clone(),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
  v.trRing = w.d.g ? new THREE.Mesh(UG.tr, lm(TR[w.d.g].c)) : null;
  v.rlRing = new THREE.Mesh(UG.rl, lm(TR[w.d.r].c));
  v.disc = new THREE.Mesh(UG.disc, lm('#ffffff'));
  v.dash = new THREE.Mesh(
    UG.flat,
    new THREE.MeshBasicMaterial({ map: TX.ring(true), transparent: true, depthWrite: false, toneMapped: false }),
  );
  v.ring2 = new THREE.Mesh(
    UG.flat,
    new THREE.MeshBasicMaterial({ map: TX.ring(false), transparent: true, depthWrite: false, toneMapped: false }),
  );
  v.sideRing = new THREE.Mesh(UG.side, lm(w.side ? '#ff4d5e' : '#38bdf8'));
  v.sideRing.position.y = 0.012;
  g.add(v.sideRing);
  [v.trRing, v.rlRing].forEach(r => r && (r.position.y = 0.014));
  v.disc.position.y = 0.01;
  v.dash.position.y = v.ring2.position.y = 0.018;
  [v.trRing, v.rlRing, v.disc, v.dash, v.ring2].forEach(r => r && g.add(r));
  U3.setPos(v, w);
  v.pos.copy(v.want);
  v.last.copy(v.pos);
  R3D.unitRoot.add(g);
  U3.views.set(w.key, v);
  return v;
};
U3.remove = function (v) {
  R3D.unitRoot.remove(v.g);
  CHIBI.dispose(v.inst);
  v.g.traverse(o => {
    if (o.material && o.material !== v.inst.mat && o.material !== v.inst.om && o.material.dispose) o.material.dispose();
    if (o.geometry && o.geometry.userData.own) o.geometry.dispose();
  });
  U3.views.delete(v.key);
};
U3.setPos = function (v, w) {
  v.want = v.want || new THREE.Vector3();
  if (w.drag) v.want.set(w.px / CELL - 3.5, 0.4, w.py / CELL - 4);
  else W3.foot(w.px, w.py, v.want);
};
/* gom danh sách tướng cần hiển thị cho frame này */
U3.gather = function () {
  const want = [];
  const dragU = drag && drag.moved ? drag.u : null;
  if (C) {
    const PC = C.ct;
    C.f.forEach(f => {
      if (!f.alive) return;
      if (!f._vk) f._vk = 'f' + ++U3.seq;
      want.push({
        key: f._vk,
        d: f.d,
        star: f.star,
        sk: f.side === 0 ? skinOf(f.d) : '',
        px: f.px,
        py: f.py,
        side: f.side,
        f,
        anchor: [f.px, f.py],
        tg: f.d.g ? tierOf(f.d.g, PC[f.side][f.d.g] || 0) : -1,
        sel: sel && sel.f === f,
      });
    });
  } else {
    const PC = counts(boardDefs());
    G.board.forEach((u, i) => {
      if (!u) return;
      const d = UD[u.id],
        px = cx(i % 7),
        py = cy(Math.floor(i / 7)),
        dr = u === dragU;
      want.push({
        key: 'u' + u.uid,
        d,
        star: u.star,
        sk: skinOf(d),
        px: dr ? drag.lx : px,
        py: dr ? drag.ly : py,
        drag: dr,
        side: 0,
        anchor: [px, py],
        tg: tierOf(d.g, PC[d.g] || 0),
        sel: isSel('board', i),
        u,
      });
    });
    G.bench.forEach((u, i) => {
      if (!u) return;
      const d = UD[u.id],
        px = i * SLOT + SLOT / 2,
        py = BENCHY + SLOT / 2,
        dr = u === dragU;
      want.push({
        key: 'u' + u.uid,
        d,
        star: u.star,
        sk: skinOf(d),
        px: dr ? drag.lx : px,
        py: dr ? drag.ly : py + 8,
        drag: dr,
        side: 0,
        anchor: [px, py],
        bench: !dr,
        tg: -1,
        sel: isSel('bench', i),
        u,
      });
    });
    (G.foe || []).forEach((o, i) => {
      const d = UD[o.id];
      if (!d) return;
      want.push({
        key: 'foe' + i + o.id,
        d,
        star: o.star,
        sk: '',
        px: cx(o.x),
        py: cy(o.y),
        side: 1,
        anchor: [cx(o.x), cy(o.y)],
        tg: -1,
        alpha: sel && sel.foe === o ? 0.95 : 0.55,
        sel: sel && sel.foe === o,
        foe: o,
      });
    });
  }
  return want;
};
U3.sync = function (dt) {
  const want = U3.gather(),
    used = new Set();
  want.forEach(w => {
    const v = U3.views.get(w.key);
    if (v && !v.dying) {
      used.add(v);
      w.v = v;
    }
  });
  const orph = [];
  U3.views.forEach(v => !used.has(v) && !v.dying && !(v.f && !v.f.alive) && orph.push(v));
  want.forEach(w => {
    if (w.v) return;
    let best = null,
      bd = 1e9;
    orph.forEach(v => {
      if (used.has(v) || v.id !== w.d.id || v.side !== w.side) return;
      const dd = (v.anchor[0] - w.px) ** 2 + (v.anchor[1] - w.py) ** 2;
      if (dd < bd) {
        bd = dd;
        best = v;
      }
    });
    if (best) {
      U3.views.delete(best.key);
      best.key = w.key;
      U3.views.set(w.key, best);
    } else best = U3.create(w);
    used.add(best);
    w.v = best;
  });
  U3.views.forEach(v => {
    if (!used.has(v) && !v.dying) {
      v.dying = v.f && !v.f.alive ? 'die' : 'vanish';
      v.dt = 0;
    }
  });
  want.forEach(w => U3.pose(w.v, w, dt));
  [...U3.views.values()].forEach(v => v.dying && U3.die(v, dt));
};
const lerpAng = (a, b, t) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
U3.pose = function (v, w, dt) {
  const d = w.d,
    f = w.f || null;
  // đổi skin → dựng lại model
  if (v.sk !== w.sk || v.id !== d.id) {
    v.g.remove(v.inst.root);
    CHIBI.dispose(v.inst);
    v.inst = CHIBI.instance(d, w.sk);
    v.inst.root.userData.view = v;
    v.g.add(v.inst.root);
    v.sk = w.sk;
    v.id = d.id;
    v.d = d;
  }
  v.f = f;
  v.w = w;
  v.anchor = w.anchor;
  v.side = w.side;
  U3.setPos(v, w);
  if (f) v.pos.copy(v.want);
  else v.pos.lerp(v.want, 1 - Math.exp(-dt * (w.drag ? 30 : 14)));
  const I = v.inst,
    t = NOW + v.phase,
    sp = dt > 0 ? v.last.distanceTo(v.pos) / dt : 0,
    walk = sp > 0.35 && !w.drag;
  // hướng nhìn: trong trận nhìn mục tiêu, lúc chuẩn bị nhìn về camera
  let yaw = v.yaw;
  if (f && f.target && f.target.alive) yaw = Math.atan2(f.target.px - f.px, f.target.py - f.py);
  else if (walk) yaw = Math.atan2(v.pos.x - v.last.x, v.pos.z - v.last.z);
  else if (!C) yaw = 0;
  v.yaw = lerpAng(v.yaw, yaw, 1 - Math.exp(-dt * 10));
  v.last.copy(v.pos);
  const scale = (w.bench ? 0.66 : 1) * [1, 0.9, 1, 1.13][w.star] * U3.S;
  v.g.position.copy(v.pos);
  v.g.scale.setScalar(scale);
  v.scale = scale * I.base;
  I.root.rotation.y = v.yaw;
  // lao tới khi đánh thường
  let lx = 0,
    lz = 0;
  const lunge = f ? f.lunge : 0;
  if (lunge > 0) {
    const L = Math.hypot(f.ldx, f.ldy) || 1;
    lx = (f.ldx / L) * 0.2 * lunge;
    lz = (f.ldy / L) * 0.2 * lunge;
  }
  I.root.position.set(lx / scale, 0, lz / scale);
  const cast = f && f.casting,
    stun = f && f.stun > 0;
  // tư thế
  const sw = walk ? Math.sin(t * 15) : 0;
  I.legL.rotation.x = sw * 0.7;
  I.legR.rotation.x = -sw * 0.7;
  I.legL.rotation.z = I.legR.rotation.z = 0;
  I.body.position.y = walk ? Math.abs(Math.sin(t * 15)) * 0.05 : w.drag ? 0 : Math.sin(t * 5) * 0.012;
  I.body.rotation.z = stun ? Math.sin(t * 9) * 0.14 : 0;
  I.body.rotation.x = lunge * 0.25;
  I.armL.rotation.set(-sw * 0.6, 0, -0.18 - (w.drag ? 0.6 : 0));
  I.armR.rotation.set(sw * 0.6 - lunge * 2.3, 0, 0.18 + (w.drag ? 0.6 : 0));
  I.head.rotation.set(0, 0, Math.sin(t * 2.2) * 0.04);
  if (cast) {
    const p = f.casting.t / f.casting.ct;
    I.armL.rotation.set(-2.7, 0, -0.45);
    I.armR.rotation.set(-2.7, 0, 0.45);
    I.body.position.y = 0.06 + p * 0.06 + Math.sin(t * 22) * 0.012;
  }
  // bắn / ném (tướng đánh xa): vung tay từ trên đầu ra trước, người giật lùi, loé sáng ở tay
  const sq = f && f._shot != null ? (NOW - f._shot) / 0.34 : 1;
  if (sq >= 0 && sq < 1 && !cast) {
    const e = 1 - (1 - sq) * (1 - sq),
      bump = Math.sin(sq * Math.PI);
    I.armR.rotation.set(-2.9 + 3.5 * e, 0, 0.25);
    I.armL.rotation.set(-0.6 * bump, 0, -0.35);
    I.body.rotation.x = 0.28 * bump;
    I.root.position.x -= (Math.sin(v.yaw) * 0.07 * bump) / scale;
    I.root.position.z -= (Math.cos(v.yaw) * 0.07 * bump) / scale;
    I.prop.scale.setScalar(0.3 * (1 + 0.5 * bump));
    if (!v.muzzle) {
      v.muzzle = spriteOf(TX.glow(), 0.5, {
        color: c3(gcol(d)).c.clone().multiplyScalar(2.5),
        blending: THREE.AdditiveBlending,
      });
      v.g.add(v.muzzle);
    }
    v.muzzle.visible = sq < 0.35;
    v.muzzle.position.set(Math.sin(v.yaw) * 0.32, 0.78, Math.cos(v.yaw) * 0.32);
    v.muzzle.material.opacity = 1 - sq / 0.35;
    v.muzzle.scale.setScalar(0.25 + sq * 0.8);
  } else {
    I.prop.scale.setScalar(0.3);
    if (v.muzzle) v.muzzle.visible = false;
  }
  if (w.drag) I.body.rotation.z = Math.sin(t * 8) * 0.1;
  // choáng: "đứng hình" — dừng bước, tay buông thõng, người chao đảo, đầu lắc vòng tròn; rùng mình lúc mới dính
  if (stun) {
    const since = NOW - (v.stunAt || NOW),
      jolt = Math.max(0, 1 - since / 0.3),
      wob = reduceMotion3d ? 0.4 : 1;
    I.legL.rotation.x = I.legR.rotation.x = 0;
    I.legL.rotation.z = -0.08;
    I.legR.rotation.z = 0.08;
    I.armL.rotation.set(0.25, 0, -0.32 + Math.sin(t * 3) * 0.06);
    I.armR.rotation.set(0.25, 0, 0.32 - Math.sin(t * 3) * 0.06);
    I.body.position.y = -0.02 - jolt * 0.05;
    I.body.rotation.z = Math.sin(t * 3.2) * 0.13 * wob + Math.sin(NOW * 60) * 0.06 * jolt;
    I.body.rotation.x = -0.1 * wob + Math.cos(t * 3.2) * 0.05 * wob;
    I.head.rotation.set(Math.cos(t * 5.5) * 0.14 * wob, Math.sin(NOW * 40) * 0.12 * jolt, Math.sin(t * 5.5) * 0.2 * wob);
  } else if (v.stunEnd && NOW - v.stunEnd < 0.35) {
    // vừa tỉnh: lắc đầu cho tỉnh
    const q = (NOW - v.stunEnd) / 0.35;
    I.head.rotation.y = Math.sin(q * Math.PI * 4) * 0.35 * (1 - q);
  }
  // vật liệu: trong suốt / phát sáng khi trúng đòn, niệm chú
  const alpha = w.alpha ?? 1;
  I.mat.opacity = alpha;
  if (I.aura) I.aura.material.opacity = 0.55 * alpha;
  I.om.uniforms.uO.value = alpha;
  I.mat.depthWrite = alpha > 0.9;
  const em = I.mat.emissive;
  if (I.emBase) em.copy(I.emBase);
  else em.setRGB(0, 0, 0);
  if (cast) em.copy(c3(gcol(d)).c).multiplyScalar(0.35 + 0.2 * Math.sin(t * 18));
  if (f && f.flash > 0) em.addScalar(Math.min(1, f.flash / 0.12) * 0.9);
  if (stun) em.add(_stunTint.setRGB(0.13, 0.1, 0.02).multiplyScalar(0.6 + 0.4 * Math.sin(NOW * 7)));
  // vòng dưới chân
  const tg = w.tg ?? -1;
  if (v.trRing) {
    v.trRing.material.color.copy(c3(TR[d.g].c).c).multiplyScalar(tg >= 0 ? 1.8 + 0.5 * Math.sin(NOW * 5) : 0.9);
    v.trRing.material.opacity = alpha;
  }
  v.rlRing.material.opacity = 0.9 * alpha;
  if (v.side !== v.sideOf) {
    v.sideOf = v.side;
    v.sideRing.material.color.copy(c3(v.side ? '#ff4d5e' : '#38bdf8').c).multiplyScalar(1.3);
  }
  v.sideRing.material.opacity = 0.75 * alpha;
  v.disc.visible = w.star > 1;
  if (v.disc.visible) {
    v.disc.material.color.set(w.star === 3 ? '#ffd21f' : '#dfe6ee').multiplyScalar(w.star === 3 ? 1.6 : 1.1);
    v.disc.material.opacity = 0.45 * alpha;
  }
  // vòng nét đứt: chọn / niệm chú / rê chuột cùng tướng
  const hvSame = !f || f.side === 0 ? hoverD && hoverD.id === d.id : false,
    hvTrait = (!f || f.side === 0) && hoverT && (d.g === hoverT || d.r === hoverT);
  let dc = null,
    ds = 1;
  if (cast) {
    dc = gcol(d);
    ds = 1.05;
  } else if (w.sel) dc = '#1f4fd1';
  else if (hvSame) dc = '#ffd21f';
  else if (hvTrait) dc = TR[hoverT].c;
  v.dash.visible = !!dc;
  if (dc) {
    v.dash.material.color.copy(c3(dc).c).multiplyScalar(2);
    v.dash.scale.setScalar(ds * (hvSame || hvTrait ? 0.95 + 0.05 * Math.sin(NOW * 9) : 0.92));
    v.dash.rotation.y = NOW * (cast ? 3 : 1.2);
  }
  // vòng spotlight hoặc khiêu khích
  let rc = null,
    rs = 0.9;
  if (C && C.spot && f && C.spot.set.has(f)) {
    const SP = C.spot,
      me = f === SP.f || (SP.pair && SP.pair.includes(f));
    rc = me ? '#ffd21f' : f.side === SP.f.side ? '#46d17a' : '#ff3b30';
  } else if (f && f.taunt > 0) {
    const k = (NOW * 3) % 1;
    rc = '#ff3b30';
    rs = 0.8 + k * 0.7;
    v.ring2.material.opacity = 1 - k;
  }
  v.ring2.visible = !!rc;
  if (rc) {
    v.ring2.material.color.copy(c3(rc).c).multiplyScalar(2.2);
    v.ring2.scale.setScalar(rs);
    if (!(f && f.taunt > 0 && !(C.spot && C.spot.set.has(f)))) v.ring2.material.opacity = 1;
  }
  // khiên
  const sh = f ? f.shield : 0;
  if (sh > 0 && !v.shield) {
    v.shield = new THREE.Group();
    const inner = new THREE.Mesh(UG.sph, gmat('#a8d4ff', 0.07, true, 0.9)),
      wire = new THREE.Mesh(UG.ico, gmat('#a8d4ff', 0.3, true, 0.85, { wireframe: true })); // dưới ngưỡng bloom: nhiều khiên chồng nhau không loá
    v.shield.add(inner, wire);
    v.shield.position.y = 0.5;
    v.g.add(v.shield);
  }
  if (v.shield) {
    v.shield.visible = sh > 0;
    v.shield.rotation.y = NOW * 0.6;
    v.shield.scale.setScalar(1 + Math.sin(NOW * 4) * 0.02);
  }
  U3.stunFx(v, f, stun);
  // tăng sức mạnh: mũi tên cam bay lên
  const buff = f && f.buffs.length > 0;
  if (buff && !v.buff) {
    v.buff = new THREE.Group();
    for (let i = 0; i < 2; i++) v.buff.add(spriteOf(TX.text('▲', '#ffb020', 900, 64), 0.16));
    v.g.add(v.buff);
  }
  if (v.buff) {
    v.buff.visible = !!buff;
    v.buff.children.forEach((s, i) => {
      const k = (NOW * 1.4 + i * 0.5) % 1;
      s.position.set(i ? 0.3 : -0.3, 0.3 + k * 0.6, 0);
      s.material.opacity = 1 - k;
    });
  }
  v.hud = w;
};
U3.die = function (v, dt) {
  v.dt += dt;
  const I = v.inst,
    dur = v.dying === 'die' ? 0.9 : 0.25,
    k = Math.min(1, v.dt / dur);
  if (v.dying === 'die') {
    I.body.rotation.x = -Math.min(1, k * 2.2) * 1.45;
    I.root.position.y = -k * 0.25;
    if (!v.poof) {
      v.poof = spriteOf(TX.glow(), 1, { color: c3('#ffffff').c, blending: THREE.AdditiveBlending });
      v.poof.position.y = 0.4;
      v.g.add(v.poof);
    }
    v.poof.scale.setScalar(0.4 + k * 1.6);
    v.poof.material.opacity = (1 - k) * 0.8;
  }
  const a = (1 - k) * (v.w ? (v.w.alpha ?? 1) : 1);
  I.mat.opacity = a;
  I.om.uniforms.uO.value = a;
  I.mat.depthWrite = false;
  [v.trRing, v.rlRing, v.disc, v.dash, v.ring2, v.sideRing].forEach(r => r && (r.material.opacity *= 1 - k * 0.5));
  if (v.shield) v.shield.visible = false;
  if (v.stun) v.stun.halo.visible = v.stun.floor.visible = false;
  if (k >= 1) U3.remove(v);
};
/* ---- choáng ----
   Trên đầu: vòng sáng vàng nghiêng + 5 ngôi sao và 2 💫 bay vòng elip, bật ra (overshoot) lúc dính choáng.
   Dưới chân: vòng xoáy vàng quay + 12 vạch đếm ngược thời gian choáng còn lại.
   Hết choáng: hào quang co lại và tan trong 0,3 giây. */
const _stunTint = new THREE.Color();
const backOut = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
U3.stunFx = function (v, f, stun) {
  // phát hiện bắt đầu / gia hạn / kết thúc choáng
  if (stun) {
    if (!v.stunOn) {
      v.stunOn = true;
      v.stunAt = NOW;
      v.stunMax = f.stun;
    } else if (f.stun > (v.stunPrev || 0) + 0.02) v.stunMax = Math.max(f.stun, 0.01); // dính choáng mới
    v.stunPrev = f.stun;
  } else if (v.stunOn) {
    v.stunOn = false;
    v.stunEnd = NOW;
  }
  const outK = !stun && v.stunEnd ? (NOW - v.stunEnd) / 0.3 : 0;
  if (!stun && (!v.stun || outK >= 1)) {
    if (v.stun) v.stun.halo.visible = v.stun.floor.visible = false;
    return;
  }
  if (!v.stun) {
    const halo = new THREE.Group(),
      orbit = new THREE.Group(),
      floor = new THREE.Group();
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 40), gmat('#ffd84d', 0.85, true, 2.4));
    band.rotation.x = Math.PI / 2;
    band.geometry.userData.own = true;
    halo.add(band, orbit);
    for (let i = 0; i < 5; i++) orbit.add(spriteOf(TX.text('★', '#ffd84d', 900, 64), 0.22));
    for (let i = 0; i < 2; i++) orbit.add(spriteOf(TX.emoji('💫'), 0.2));
    halo.rotation.x = 0.28;
    const sw = new THREE.Mesh(
      UG.flat,
      new THREE.MeshBasicMaterial({
        map: TX.swirl(),
        color: c3('#ffd84d').c.clone().multiplyScalar(1.8),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    sw.position.y = 0.022;
    sw.scale.setScalar(0.95);
    floor.add(sw);
    const pips = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2,
        p = new THREE.Mesh(UG.flat, gmat('#ffd84d', 0.9, true, 2.2));
      p.scale.set(0.035, 1, 0.075);
      p.position.set(Math.sin(a) * 0.46, 0.024, -Math.cos(a) * 0.46);
      p.rotation.y = -a;
      pips.add(p);
    }
    floor.add(pips);
    v.g.add(halo, floor);
    v.stun = { halo, orbit, band, floor, sw, pips };
  }
  const S = v.stun,
    inK = Math.min(1, (NOW - (v.stunAt || NOW)) / 0.28),
    pop = stun ? backOut(inK) : 1 - outK,
    a = stun ? 1 : 1 - outK;
  S.halo.visible = S.floor.visible = true;
  S.halo.position.y = 1.2 + Math.sin(NOW * 4) * 0.02;
  S.halo.scale.setScalar(Math.max(0.01, pop));
  S.halo.rotation.z = Math.sin(NOW * 2.3) * 0.12;
  S.band.material.opacity = 0.75 * a;
  S.orbit.rotation.y = NOW * 4.2;
  S.orbit.children.forEach((s, i) => {
    const n = S.orbit.children.length,
      ang = (i / n) * Math.PI * 2;
    s.position.set(Math.cos(ang) * 0.36, Math.sin(NOW * 6 + i) * 0.035, Math.sin(ang) * 0.32);
    const tw = i < 5 ? 0.2 + 0.05 * Math.sin(NOW * 12 + i * 1.7) : 0.24;
    s.scale.set(tw * s.userData.asp, tw, 1);
    s.material.opacity = a;
  });
  S.sw.rotation.y = -NOW * 3;
  S.sw.material.opacity = 0.5 * a * (stun ? Math.min(1, inK * 2) : 1);
  // vạch đếm ngược: còn bao nhiêu phần thời gian choáng
  const frac = stun && v.stunMax > 0 ? clamp(f.stun / v.stunMax, 0, 1) : 0,
    lit = Math.ceil(frac * 12);
  S.pips.children.forEach((p, i) => {
    p.material.opacity = (i < lit ? 0.95 : 0.12) * a;
  });
};
