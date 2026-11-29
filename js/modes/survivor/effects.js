'use strict';
// Sinh tồn — âm thanh có giới hạn tần suất, số sát thương bay lên (pool sprite), hệ thống fx (vụ nổ, vòng, tia sét).

// ---------- âm thanh có giới hạn tần suất ----------
function survSfx(name, minGap = 0.07) {
    const now = performance.now() / 1000;
    if ((surv.sfxTimers[name] || 0) > now) return;
    surv.sfxTimers[name] = now + minGap;
    if (name === 'hit') sound.playHit(false);
    else if (name === 'kill') sound.playHit(true);
    else if (name === 'shoot') sound.playShoot();
    else if (name === 'throw') sound.playThrow();
    else if (name === 'boom') sound.playBombExplosion();
    else if (name === 'zap') sound.playLightning();
    else if (name === 'gem') sound.playStarCollect();
    else if (name === 'warn') sound.playWarningBeep();
    else if (name === 'hurt') sound.playDamage();
}

// ---------- số sát thương (pool sprite) ----------
function survShowPopup(x, y, z, text, color = '#ffffff', big = false) {
    if (!surv.group) return;
    let popup = surv.popups.length < 28 ? null : surv.popups[surv.popupCursor % surv.popups.length];
    if (!popup) {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 64;
        const texture = new THREE.CanvasTexture(canvas);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false }));
        sprite.renderOrder = 30;
        popup = { canvas, ctx: canvas.getContext('2d'), texture, sprite, life: 0, dur: 0.7, vy: 3 };
        surv.popups.push(popup);
        surv.group.add(sprite);
    } else {
        surv.popupCursor++;
    }
    const ctx = popup.ctx;
    ctx.clearRect(0, 0, 128, 64);
    ctx.font = `900 ${big ? 44 : 36}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(15,23,42,0.92)';
    ctx.strokeText(text, 64, 34);
    ctx.fillStyle = color;
    ctx.fillText(text, 64, 34);
    popup.texture.needsUpdate = true;
    popup.sprite.visible = true;
    popup.sprite.position.set(x + (Math.random() - 0.5) * 0.6, y, z);
    const s = (big ? 3.0 : 2.3) * (survCameraDistance() / 26);
    popup.sprite.scale.set(s, s / 2, 1);
    popup.sprite.material.opacity = 1;
    popup.life = popup.dur;
}

function updateSurvivorPopups(dt) {
    surv.popups.forEach(p => {
        if (p.life <= 0) { p.sprite.visible = false; return; }
        p.life -= dt;
        p.sprite.position.y += p.vy * dt;
        p.sprite.material.opacity = Math.max(0, Math.min(1, p.life / (p.dur * 0.5)));
    });
}

// ---------- hiệu ứng (fx) ----------
function survAddFx(obj, life, update, opts = {}) {
    surv.group.add(obj);
    surv.fx.push({ obj, life, t: 0, update, ownGeo: opts.ownGeo || false, ownMat: opts.ownMat !== false, data: opts.data || {} });
}
function survDisposeFxObject(fx) {
    if (fx.obj.parent) fx.obj.parent.remove(fx.obj);
    fx.obj.traverse(o => {
        if (fx.ownGeo && o.geometry) o.geometry.dispose();
        if (fx.ownMat && o.material) {
            (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => mt.dispose());
        }
    });
}
function updateSurvivorFx(dt) {
    for (let i = surv.fx.length - 1; i >= 0; i--) {
        const fx = surv.fx[i];
        fx.t += dt;
        const k = Math.min(1, fx.t / fx.life);
        if (fx.update) fx.update(fx, dt, k);
        if (fx.t >= fx.life) {
            survDisposeFxObject(fx);
            surv.fx.splice(i, 1);
        }
    }
}
function survGlowMat(color, opacity = 0.85) {
    return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
}
function survSpawnBurst(x, y, z, color, count = 8, speed = 6, size = 0.18) {
    for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(surv.gfx.boxGeo, survGlowMat(color, 0.95));
        mesh.scale.setScalar(size * (0.6 + Math.random() * 0.8));
        mesh.position.set(x, y, z);
        const a = Math.random() * Math.PI * 2;
        const v = new THREE.Vector3(Math.cos(a) * speed * (0.4 + Math.random()), 2 + Math.random() * speed * 0.6, Math.sin(a) * speed * (0.4 + Math.random()));
        survAddFx(mesh, 0.35 + Math.random() * 0.25, (fx, d, k) => {
            v.y -= 18 * d;
            fx.obj.position.addScaledVector(v, d);
            fx.obj.rotation.x += d * 9;
            fx.obj.material.opacity = 0.95 * (1 - k);
        });
    }
}
function survSpawnRing(x, z, radius, color, life = 0.35, y = 0.15) {
    const ring = new THREE.Mesh(surv.gfx.ringGeo, survGlowMat(color, 0.9));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z);
    ring.scale.setScalar(0.2);
    survAddFx(ring, life, (fx, d, k) => {
        fx.obj.scale.setScalar(0.2 + radius * Math.sqrt(k));
        fx.obj.material.opacity = 0.9 * (1 - k);
    });
}
function survMakeBolt(from, to, color, thickness = 0.09, segments = 7, jitter = 0.7) {
    const group = new THREE.Group();
    const mat = survGlowMat(color, 1);
    const pts = [from.clone()];
    for (let i = 1; i < segments; i++) {
        const p = from.clone().lerp(to, i / segments);
        p.x += (Math.random() - 0.5) * jitter;
        p.y += (Math.random() - 0.5) * jitter * 0.6;
        p.z += (Math.random() - 0.5) * jitter;
        pts.push(p);
    }
    pts.push(to.clone());
    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const len = a.distanceTo(b);
        const seg = new THREE.Mesh(surv.gfx.cylGeo, mat);
        seg.scale.set(thickness, len, thickness);
        seg.position.copy(a).add(b).multiplyScalar(0.5);
        seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        group.add(seg);
    }
    return group;
}
