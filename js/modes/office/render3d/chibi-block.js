'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js: kiểu nhân vật khối hộp bo góc ("block") — kiểu mặc định ----------
   Cùng "hợp đồng" với CHIBI.build: 6 bộ phận (torso, head, armL, armR, legL, legR), cùng điểm xoay khớp
   (hông y=0.2, vai ±0.235 / 0.29, cổ +0.36), nên hoạt ảnh trong units3d.js, ảnh chân dung, sảnh dùng lại nguyên.
   Khác biệt: khối hộp bo góc (RoundedBoxGeometry) thay cầu/capsule; mặt là texture vẽ canvas dán phẳng
   lên mặt trước đầu (mesh riêng, xem CHIBI.instance).
   Đổi kiểu: CHIBI.setStyle('chibi' | 'block') (lưu localStorage 'ccs-style'). Mặc định 'block'.
   Đủ mọi mũ trong LOOK (hard conical nurse cap band helmet toque tall beanie visor hood sport grad guard)
   và phụ kiện (mustache beard glasses shades goggles gloves towel vr mask mirror bow headset phones whistle earpiece).
   Mũ/phụ kiện mới: thêm vào CẢ CHIBI.build (chibi.js) và CHIBI.buildBlock (file này). Giữ mũ thấp
   (≤ top + 0,25) để không che tướng phía sau và không bị cắt ở ảnh chân dung. */
CHIBI.style = (() => {
  try {
    return localStorage.getItem('ccs-style') === 'chibi' ? 'chibi' : 'block';
  } catch (e) {
    return 'block';
  }
})();
CHIBI.setStyle = function (s) {
  CHIBI.style = s === 'block' ? 'block' : 'chibi';
  try {
    localStorage.setItem('ccs-style', CHIBI.style);
  } catch (e) {}
  if (typeof PR3 !== 'undefined') PR3.cache = {};
  if (typeof U3 !== 'undefined') [...U3.views.values()].forEach(v => (v.sk = '\u0000')); // buộc dựng lại model
};
/* khối hộp bo góc theo kích thước thật (bo góc không bị méo khi scale), cache theo kích thước */
const BLK = { geo: {} };
BLK.box = function (w, h, d, r = 0.035) {
  const k = [w, h, d, r].join('|');
  return (this.geo[k] = this.geo[k] || new THREE.RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)));
};
/* mặt: mắt, lông mày, miệng (+ ria, râu, khẩu trang) vẽ trên canvas trong suốt */
BLK.face = function (K, has) {
  const must = has('mustache'),
    beard = has('beard'),
    mask = has('mask'),
    key = `face:${must ? 1 : 0}${beard ? 1 : 0}${mask ? 1 : 0}|${K.hair}|${K.boss ? 1 : 0}`;
  return TX.make(key, 256, 224, x => {
    const ink = '#1b1a17';
    // mắt: hình viên thuốc đứng + chấm sáng
    [-1, 1].forEach(s => {
      const cx = 128 + s * 46;
      x.fillStyle = ink;
      x.beginPath();
      x.roundRect(cx - 13, 78, 26, 40, 13);
      x.fill();
      x.fillStyle = '#ffffff';
      x.beginPath();
      x.arc(cx + 4, 89, 5.5, 0, 7);
      x.fill();
      // lông mày
      x.strokeStyle = ink;
      x.lineWidth = 7;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(cx - 16, K.boss ? 66 - s * 0 : 62);
      x.lineTo(cx + 16, K.boss ? 60 + 0 : 60);
      x.stroke();
    });
    if (mask) {
      x.fillStyle = '#e6f4f2';
      x.strokeStyle = '#9fb8b4';
      x.lineWidth = 4;
      x.beginPath();
      x.roundRect(62, 128, 132, 70, 22);
      x.fill();
      x.stroke();
      x.beginPath();
      x.moveTo(74, 152);
      x.lineTo(182, 152);
      x.moveTo(74, 172);
      x.lineTo(182, 172);
      x.stroke();
      return;
    }
    if (beard) {
      x.fillStyle = K.hair;
      x.beginPath();
      x.moveTo(30, 120);
      x.quadraticCurveTo(40, 222, 128, 222);
      x.quadraticCurveTo(216, 222, 226, 120);
      x.lineTo(200, 128);
      x.quadraticCurveTo(128, 200, 56, 128);
      x.closePath();
      x.fill();
    }
    // miệng: nụ cười nhỏ
    x.strokeStyle = '#7a2e22';
    x.lineWidth = 8;
    x.lineCap = 'round';
    x.beginPath();
    x.arc(128, 140, 20, 0.25 * Math.PI, 0.75 * Math.PI);
    x.stroke();
    if (must) {
      x.fillStyle = K.hair === '#cfcac0' ? '#9a958c' : '#2a1d17';
      [-1, 1].forEach(s => {
        x.beginPath();
        x.ellipse(128 + s * 22, 140, 24, 10, s * -0.25, 0, 7);
        x.fill();
      });
    }
  });
};
CHIBI.buildBlock = function (d, sk) {
  const K = this.colors(d, sk),
    has = a => K.acc.includes(a),
    B = (w, h, dd, r) => BLK.box(w, h, dd, r),
    torso = PartKit(),
    head = PartKit(),
    armL = PartKit(),
    armR = PartKit(),
    legL = PartKit(),
    legR = PartKit(),
    dark = '#1b1a17',
    pants = K.boss ? '#15161d' : '#2c2c36';
  /* ---- chân (gốc tại hông) ---- */
  [legL, legR].forEach(k => {
    k.add(B(0.13, 0.17, 0.14, 0.03), pants, [0, -0.08, 0]);
    k.add(B(0.15, 0.065, 0.2, 0.025), dark, [0, -0.168, 0.025]); // giày
  });
  /* ---- thân ---- */
  if (K.dress) {
    const skirt = new THREE.CylinderGeometry(0.19, 0.27, 0.2, 4, 1).rotateY(Math.PI / 4);
    torso.add(skirt, K.body, [0, 0.07, 0], [0, 0, 0], [1, 1, 0.75]);
    torso.add(B(0.34, 0.2, 0.21), K.body, [0, 0.23, 0]);
  } else torso.add(B(0.36, 0.32, 0.22, 0.045), K.body, [0, 0.17, 0]);
  torso.add(B(0.37, 0.05, 0.23, 0.015), K.trim, [0, 0.04, 0]); // thắt lưng / gấu áo
  torso.add(B(0.2, 0.04, 0.2, 0.015), K.trim, [0, 0.335, 0]); // cổ áo
  if (K.boss) {
    torso.add(B(0.1, 0.17, 0.02, 0.008), '#ffffff', [0, 0.24, 0.111]);
    torso.add(B(0.045, 0.15, 0.02, 0.008), K.trim, [0, 0.22, 0.121]);
  } else torso.add(B(0.035, 0.24, 0.015, 0.006), K.trim, [0, 0.19, 0.112]); // nẹp áo
  if (has('bow')) {
    // nơ: hai cánh nghiêng + nút giữa
    [-1, 1].forEach(s => torso.add(B(0.07, 0.055, 0.025, 0.012), '#d7262e', [s * 0.04, 0.31, 0.118], [0, 0, s * 0.35]));
    torso.add(B(0.03, 0.035, 0.03, 0.01), '#a51c22', [0, 0.31, 0.124]);
  }
  if (has('whistle')) {
    // dây đeo chữ V + còi bạc
    [-1, 1].forEach(s => torso.add(B(0.018, 0.13, 0.012, 0.004), '#d7262e', [s * 0.035, 0.27, 0.114], [0, 0, s * 0.35]));
    torso.add(B(0.06, 0.035, 0.035, 0.012), '#cfd6de', [0, 0.2, 0.125]);
    torso.add(B(0.02, 0.02, 0.02, 0.006), '#8a939e', [0.035, 0.2, 0.13]);
  }
  if (has('towel')) {
    // khăn vắt cổ: vòng quanh cổ + hai đầu khăn rủ trước ngực
    torso.add(B(0.3, 0.06, 0.25, 0.025), '#ffffff', [0, 0.33, 0]);
    [-1, 1].forEach(s => torso.add(B(0.075, 0.15, 0.03, 0.012), '#ffffff', [s * 0.09, 0.25, 0.115]));
    [-1, 1].forEach(s => torso.add(B(0.077, 0.015, 0.032, 0.004), '#7fb3d5', [s * 0.09, 0.2, 0.116]));
  }
  /* ---- tay (gốc tại vai) ---- */
  const hand = has('gloves') ? '#e8b83a' : K.skin;
  [armL, armR].forEach(k => {
    k.add(B(0.11, 0.2, 0.12, 0.03), K.body, [0, -0.08, 0]);
    k.add(B(0.1, 0.08, 0.1, 0.03), hand, [0, -0.215, 0]);
  });
  /* ---- đầu (gốc tại cổ) ---- */
  const hy = 0.235, // tâm đầu
    HW = 0.48, // rộng
    HH = 0.42, // cao
    HD = 0.42, // sâu
    top = hy + HH / 2,
    front = HD / 2;
  head.add(B(HW, HH, HD, 0.07), K.skin, [0, hy, 0]);
  [-1, 1].forEach(s => head.add(B(0.05, 0.09, 0.08, 0.02), K.skin, [s * (HW / 2 + 0.012), hy - 0.01, 0])); // tai
  /* tóc: mảng trên đỉnh + mảng sau gáy */
  const hair = K.hair,
    hs = K.hs,
    hatCovers = ['hard', 'helmet', 'beanie', 'hood', 'conical'].includes(K.hat);
  if (hs !== 'bald' && !hatCovers) {
    head.add(B(HW + 0.02, 0.1, HD + 0.02, 0.04), hair, [0, top - 0.03, 0]);
    head.add(B(HW + 0.02, 0.24, 0.06, 0.03), hair, [0, hy + 0.06, -front + 0.02]);
    head.add(B(HW + 0.02, 0.06, 0.08, 0.02), hair, [0, top - 0.07, front - 0.03]); // mái trước
  }
  if (hs === 'bald') [-1, 1].forEach(s => head.add(B(0.04, 0.1, 0.16, 0.015), hair, [s * (HW / 2 + 0.01), hy + 0.04, -0.06]));
  if (hs === 'bun') head.add(B(0.16, 0.14, 0.14, 0.05), hair, [0, top + 0.02, -0.14]);
  if (hs === 'long') head.add(B(HW, 0.24, 0.07, 0.03), hair, [0, hy - 0.14, -front + 0.03]);
  if (hs === 'spiky')
    for (let i = 0; i < 5; i++)
      head.add(G3.cone, hair, [-0.16 + i * 0.08, top + 0.07, (i % 2) * 0.06 - 0.03], [0, 0, (i - 2) * 0.18], [0.05, 0.12, 0.05]);
  /* mũ */
  const hc = K.hc;
  switch (K.hat) {
    case 'hard': {
      const c = hc || '#ffd21f';
      head.add(B(HW + 0.04, 0.15, HD + 0.04, 0.06), c, [0, top + 0.04, 0]);
      head.add(B(HW + 0.1, 0.03, HD + 0.12, 0.012), c, [0, top - 0.025, 0.02]); // vành
      head.add(B(0.06, 0.04, HD + 0.06, 0.015), '#ffffff', [0, top + 0.12, 0]); // gờ
      break;
    }
    case 'nurse':
      head.add(B(0.26, 0.09, 0.05, 0.015), '#ffffff', [0, top + 0.03, front - 0.04]);
      head.add(B(0.03, 0.065, 0.01, 0.003), '#d7262e', [0, top + 0.03, front - 0.01]);
      head.add(B(0.065, 0.03, 0.01, 0.003), '#d7262e', [0, top + 0.03, front - 0.01]);
      break;
    case 'cap': {
      const c = d.g === 'yt' && !hc ? '#0e8a8a' : hc || '#d7262e';
      head.add(B(HW + 0.03, 0.12, HD + 0.03, 0.05), c, [0, top + 0.01, 0]);
      head.add(B(HW - 0.06, 0.025, 0.18, 0.01), c, [0, top - 0.04, front + 0.08], [0.1, 0, 0]); // lưỡi trai
      break;
    }
    case 'conical': {
      // nón lá: các tầng vuông thu nhỏ dần thành chóp + quai
      const c = '#e8d29a';
      [
        [0.68, 0.04, 0.0],
        [0.5, 0.05, 0.045],
        [0.34, 0.05, 0.095],
        [0.18, 0.05, 0.14],
        [0.07, 0.04, 0.18],
      ].forEach(([w, h, y], i) => head.add(B(w, h, w, 0.012), i % 2 ? '#d9c184' : c, [0, top + 0.01 + y, 0]));
      [-1, 1].forEach(s => head.add(B(0.012, 0.3, 0.012, 0.004), '#a0522d', [s * (HW / 2 + 0.008), hy - 0.06, 0.06]));
      break;
    }
    case 'beanie': {
      const c = hc || '#2e9e6a';
      head.add(B(HW + 0.04, 0.17, HD + 0.04, 0.07), c, [0, top + 0.01, 0]);
      head.add(B(HW + 0.06, 0.06, HD + 0.06, 0.025), c, [0, top - 0.08, 0]); // gấu gập
      head.add(B(0.1, 0.1, 0.1, 0.045), '#ffffff', [0, top + 0.14, 0]); // quả bông
      break;
    }
    case 'visor':
      head.add(B(HW + 0.02, 0.04, HD + 0.02, 0.015), '#1f6b4a', [0, top - 0.06, 0]);
      head.add(B(HW - 0.04, 0.02, 0.2, 0.008), '#2e9e6a', [0, top - 0.06, front + 0.09], [0.15, 0, 0]);
      break;
    case 'toque':
    case 'tall': {
      // giữ thấp: mũ cao che tướng phía sau và bị cắt ở ảnh chân dung
      const tl = K.hat === 'tall' ? 0.05 : 0;
      head.add(B(HW - 0.02, 0.05, HD - 0.02, 0.02), '#ececec', [0, top + 0.01, 0]); // vành
      head.add(B(0.32, 0.12 + tl, 0.32, 0.04), '#ffffff', [0, top + 0.09 + tl / 2, 0]); // thân mũ
      head.add(B(0.4, 0.08, 0.4, 0.04), '#ffffff', [0, top + 0.18 + tl, 0]); // phồng trên đỉnh
      break;
    }
    case 'band':
      head.add(B(HW + 0.03, 0.05, HD + 0.03, 0.015), K.trim, [0, top - 0.06, 0]);
      head.add(B(0.06, 0.06, 0.06, 0.02), K.trim, [HW / 2 + 0.02, top - 0.06, -0.12]); // nút buộc
      head.add(B(0.03, 0.1, 0.04, 0.01), K.trim, [HW / 2 + 0.03, top - 0.13, -0.15], [0, 0, 0.3]);
      break;
    case 'helmet': {
      // mũ bảo hiểm: vỏ trùm nửa trên + kính chắn
      const c = hc || '#e8452c';
      head.add(B(HW + 0.06, 0.2, HD + 0.06, 0.08), c, [0, top - 0.01, 0]);
      head.add(B(HW + 0.06, 0.24, 0.06, 0.03), c, [0, hy + 0.04, -front - 0.01]);
      head.add(B(0.08, 0.04, HD + 0.08, 0.015), '#ffffff', [0, top + 0.09, 0]);
      head.add(B(HW + 0.04, 0.045, 0.03, 0.012), '#222222', [0, top - 0.1, front + 0.025]);
      break;
    }
    case 'grad':
      head.add(B(0.34, 0.09, 0.34, 0.02), dark, [0, top + 0.03, 0]);
      head.add(B(0.54, 0.025, 0.54, 0.006), dark, [0, top + 0.085, 0], [0, Math.PI / 4, 0]);
      head.add(B(0.04, 0.025, 0.04, 0.01), '#ffd21f', [0, top + 0.1, 0]); // nút
      head.add(B(0.015, 0.16, 0.015, 0.005), '#ffd21f', [0.24, top + 0.01, 0.05]); // tua
      break;
    case 'sport':
      head.add(B(HW + 0.03, 0.055, HD + 0.03, 0.015), '#d7262e', [0, top - 0.05, 0]);
      head.add(B(HW - 0.1, 0.02, 0.14, 0.008), '#d7262e', [0, top - 0.065, front + 0.07], [0.2, 0, 0]);
      head.add(B(0.1, 0.03, 0.01, 0.005), '#ffffff', [0, top - 0.05, front + 0.018]); // logo
      break;
    case 'guard':
      head.add(B(0.42, 0.12, 0.42, 0.03), '#1d2a52', [0, top + 0.04, 0]);
      head.add(B(0.52, 0.04, 0.52, 0.015), '#1d2a52', [0, top + 0.12, -0.01], [0.12, 0, 0]);
      head.add(B(0.36, 0.022, 0.15, 0.008), '#111111', [0, top - 0.01, front + 0.06], [0.2, 0, 0]);
      head.add(B(0.38, 0.025, 0.02, 0.006), '#ffd21f', [0, top + 0.005, front - 0.0]); // dây vàng
      head.add(B(0.06, 0.06, 0.015, 0.01), '#ffd21f', [0, top + 0.06, front + 0.003]); // phù hiệu
      break;
    case 'hood': {
      // mũ trùm: ôm đỉnh, hai bên và sau gáy, chừa khung mặt
      const c = K.body,
        S = 0.05;
      head.add(B(HW + 2 * S, S + 0.03, HD + S, 0.03), c, [0, top + 0.01, -0.01]);
      head.add(B(HW + 2 * S, HH + 0.06, S, 0.02), c, [0, hy - 0.01, -front - S / 2]);
      [-1, 1].forEach(s => head.add(B(S, HH + 0.04, HD + 0.02, 0.02), c, [s * (HW / 2 + S / 2), hy - 0.01, 0]));
      head.add(B(HW + 2 * S + 0.01, 0.04, 0.03, 0.012), K.trim, [0, top - 0.005, front + 0.005]); // viền khung mặt
      break;
    }
  }
  /* phụ kiện quanh mắt (mắt ở hy+0.01, nhô ra mặt trước) */
  const eyeY = hy + 0.01,
    fz = front + 0.012;
  if (has('glasses'))
    [-1, 1].forEach(s => {
      const cx = s * 0.092;
      head.add(B(0.12, 0.016, 0.016, 0.004), dark, [cx, eyeY + 0.05, fz]);
      head.add(B(0.12, 0.016, 0.016, 0.004), dark, [cx, eyeY - 0.05, fz]);
      head.add(B(0.016, 0.1, 0.016, 0.004), dark, [cx - 0.06, eyeY, fz]);
      head.add(B(0.016, 0.1, 0.016, 0.004), dark, [cx + 0.06, eyeY, fz]);
      head.add(B(0.05, 0.014, 0.014, 0.004), dark, [0, eyeY + 0.02, fz]);
    });
  if (has('shades')) {
    head.add(B(0.4, 0.09, 0.025, 0.012), '#111111', [0, eyeY, fz + 0.004]);
    head.add(B(0.36, 0.02, 0.01, 0.004), '#5a6170', [0, eyeY + 0.025, fz + 0.018]); // vệt bóng
  }
  if (has('goggles') && !has('vr')) {
    // kính bảo hộ: dây quanh đầu + hai mắt kính riêng, viền dày
    head.add(B(HW + 0.03, 0.045, HD + 0.03, 0.02), '#333333', [0, eyeY, 0]);
    [-1, 1].forEach(s => {
      head.add(B(0.15, 0.11, 0.045, 0.025), '#3a3a3a', [s * 0.095, eyeY, fz + 0.01]);
      head.add(B(0.11, 0.075, 0.01, 0.02), '#38e0ff', [s * 0.095, eyeY, fz + 0.034]);
      head.add(B(0.03, 0.015, 0.005, 0.004), '#ffffff', [s * 0.095 - 0.025, eyeY + 0.02, fz + 0.04]); // loé
    });
  }
  if (has('vr')) {
    // kính thực tế ảo: hộp dày che mắt + mặt kính phát sáng + dây đeo + dây qua đỉnh
    head.add(B(HW + 0.03, 0.05, HD + 0.03, 0.02), '#2a2a30', [0, eyeY, 0]);
    head.add(B(0.05, 0.04, HD + 0.03, 0.015), '#2a2a30', [0, top + 0.01, 0]);
    head.add(B(0.4, 0.15, 0.1, 0.035), '#2a2a30', [0, eyeY, fz + 0.035]);
    head.add(B(0.33, 0.08, 0.01, 0.015), '#38e0ff', [0, eyeY, fz + 0.087]);
    head.add(B(0.04, 0.02, 0.012, 0.006), '#ff3b30', [0.15, eyeY + 0.05, fz + 0.087]); // đèn trạng thái
  }
  if (has('headset') || has('phones')) {
    const pc = has('phones') ? '#ff4fa0' : '#2a2a30',
      cup = has('phones') ? 0.12 : 0.09;
    head.add(B(0.05, 0.03, 0.08, 0.01), pc, [0, top + 0.05, 0]);
    [-1, 1].forEach(s => {
      head.add(B(0.03, 0.2, 0.05, 0.01), pc, [s * (HW / 2 + 0.03), top - 0.06, 0]);
      head.add(B(0.05, cup, cup, 0.02), pc, [s * (HW / 2 + 0.035), hy, 0]);
    });
    head.add(B(0.05, 0.05, 0.05, 0.015), pc, [0, top + 0.06, 0]);
    head.add(B(HW + 0.06, 0.03, 0.05, 0.012), pc, [0, top + 0.03, 0]); // vòng qua đỉnh
    if (has('headset')) {
      head.add(B(0.02, 0.02, 0.16, 0.006), pc, [HW / 2 + 0.03, hy - 0.08, front - 0.06], [0, -0.5, 0]);
      head.add(B(0.04, 0.03, 0.03, 0.01), '#111111', [HW / 2 - 0.03, hy - 0.1, front + 0.02]);
    }
  }
  if (has('earpiece')) head.add(B(0.03, 0.04, 0.03, 0.01), dark, [HW / 2 + 0.02, hy, 0.02]);
  if (has('mirror')) {
    // gương soi trán của bác sĩ: dây quanh trán + đĩa bạc có lỗ giữa
    head.add(B(HW + 0.03, 0.04, HD + 0.03, 0.015), dark, [0, top - 0.06, 0]);
    head.add(G3.cyl, '#dfe6ee', [0, top - 0.03, fz + 0.025], [Math.PI / 2 - 0.35, 0, 0], [0.085, 0.02, 0.085]);
    head.add(G3.cyl, '#2a2a30', [0, top - 0.025, fz + 0.04], [Math.PI / 2 - 0.35, 0, 0], [0.02, 0.012, 0.02]);
  }
  return {
    torso: torso.build(),
    head: head.build(),
    armL: armL.build(),
    armR: armR.build(),
    legL: legL.build(),
    legR: legR.build(),
    boss: K.boss,
    face: { tex: BLK.face(K, has), y: hy - 0.005, z: front + 0.004, w: HW - 0.06, h: (HW - 0.06) * (224 / 256) },
  };
};
