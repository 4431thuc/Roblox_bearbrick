'use strict';
// Vũ khí Săn bia: súng laser/tia sét, bom dầu gội, đạn, va chạm, hiệu ứng.

// ==========================================
// 6. WEAPONS: RIGHT-HAND BLASTER & LEFT-HAND SHAMPOO BOMB
// ==========================================
const bullets = [];
const lightningBolts = [];
const shampooBombs = [];
const shockwaves = [];
const particles = [];
const aimRaycaster = new THREE.Raycaster();

const BOMB_GRAVITY = 34.0;
const BOMB_AOE_RADIUS = 6.8;

const trajectoryGroup = new THREE.Group();
trajectoryGroup.visible = false;
scene.add(trajectoryGroup);

const TRAJ_STEPS = 24;
const trajDots = [];
const dotGeo = new THREE.SphereGeometry(0.14, 8, 8);
for (let i = 0; i < TRAJ_STEPS; i++) {
    const dotMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 1.0 - (i / TRAJ_STEPS) * 0.65
    });
    const dot = new THREE.Mesh(dotGeo, dotMat);
    trajectoryGroup.add(dot);
    trajDots.push(dot);
}

const aoePreviewRing = new THREE.Mesh(
    new THREE.RingGeometry(BOMB_AOE_RADIUS - 0.35, BOMB_AOE_RADIUS, 40),
    new THREE.MeshBasicMaterial({
        color: 0x34d399,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78
    })
);
aoePreviewRing.rotation.x = -Math.PI / 2;
trajectoryGroup.add(aoePreviewRing);

const bulletCoreGeo = new THREE.CylinderGeometry(0.09, 0.09, 2.2, 10);
bulletCoreGeo.rotateX(Math.PI / 2);
const bulletGlowGeo = new THREE.CylinderGeometry(0.22, 0.14, 3.2, 10);
bulletGlowGeo.rotateX(Math.PI / 2);

const bulletCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const bulletGlowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75 });

const sparkGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
const bubbleGeo = new THREE.SphereGeometry(0.28, 12, 12);

function spawnImpactSparks(pos, colorHex, count = 12) {
    for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: colorHex });
        const spark = new THREE.Mesh(sparkGeo, mat);
        spark.position.copy(pos);
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 16,
            Math.random() * 11 + 3,
            (Math.random() - 0.5) * 16
        );
        scene.add(spark);
        particles.push({ mesh: spark, vel, gravity: 28, life: 0.35 + Math.random() * 0.25, maxLife: 0.6 });
    }
}

function handleTargetDestroyed(targetIndex, hitPoint, isLightning = false) {
    const t = targets[targetIndex];
    if (!t) return;
    worldGroup.remove(t.group);
    targets.splice(targetIndex, 1);

    state.huntDestroyed++;
    state.totalTargetsAllTime++;
    sound.playHit(true);
    spawnImpactSparks(hitPoint, isLightning ? 0xc084fc : 0xfacc15, 24);
    updateObjectiveHUD();
    saveManager.scheduleSave();

    if (state.huntDestroyed >= state.huntGoal) {
        completeCurrentMap();
    } else {
        showToast(L(`💥 Hạ gục bia! (${state.huntDestroyed}/${state.huntGoal})`, `💥 Target down! (${state.huntDestroyed}/${state.huntGoal})`));
        spawnRandomHuntTarget();
    }
}

function triggerShampooExplosion(explosionPos) {
    sound.playBombExplosion();

    const waveGeo = new THREE.RingGeometry(0.4, 1.1, 36);
    waveGeo.rotateX(-Math.PI / 2);
    const waveMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.set(explosionPos.x, explosionPos.y + 0.12, explosionPos.z);
    scene.add(waveMesh);
    shockwaves.push({ mesh: waveMesh, life: 0.45, maxLife: 0.45, targetScale: BOMB_AOE_RADIUS });

    for (let i = 0; i < 32; i++) {
        const isWhite = Math.random() > 0.35;
        const bMat = new THREE.MeshStandardMaterial({
            color: isWhite ? 0xffffff : 0x34d399,
            emissive: isWhite ? 0xe0f2fe : 0x10b981,
            emissiveIntensity: 0.35,
            roughness: 0.15
        });
        const bubble = new THREE.Mesh(bubbleGeo, bMat);
        bubble.position.copy(explosionPos);
        bubble.scale.setScalar(0.5 + Math.random() * 1.45);
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 15;
        const vel = new THREE.Vector3(Math.cos(angle) * speed, 4 + Math.random() * 14, Math.sin(angle) * speed);
        scene.add(bubble);
        particles.push({ mesh: bubble, vel, gravity: 16, life: 0.55 + Math.random() * 0.45, maxLife: 1.0 });
    }

    let hitCount = 0;
    for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        if (explosionPos.distanceTo(t.group.position) <= BOMB_AOE_RADIUS) {
            const pos = t.group.position.clone();
            hitCount++;
            handleTargetDestroyed(i, pos, false);
        }
    }

    if (hitCount > 0 && !state.matchEnded) {
        showToast(L(`🧴💥 Bom dầu gội thổi bay ${hitCount} bia! (${state.huntDestroyed}/${state.huntGoal})`, `🧴💥 The shampoo bomb blew away ${hitCount} targets! (${state.huntDestroyed}/${state.huntGoal})`));
    }
}

function getBombThrowParams() {
    const camForward = new THREE.Vector3();
    camera.getWorldDirection(camForward);
    const flatForward = new THREE.Vector3(camForward.x, 0, camForward.z).normalize();

    scene.updateMatrixWorld(true);
    const startPos = new THREE.Vector3();
    player.leftBombHandPoint.getWorldPosition(startPos);
    startPos.addScaledVector(flatForward, 0.35);

    const pitchFactor = THREE.MathUtils.clamp(-state.camPitch + 0.42, 0.08, 1.15);
    const forwardSpeed = 12.0 + pitchFactor * 20.0;
    const upwardSpeed = 8.5 + pitchFactor * 12.5;

    const velocity = new THREE.Vector3(
        flatForward.x * forwardSpeed,
        upwardSpeed,
        flatForward.z * forwardSpeed
    );
    return { startPos, velocity };
}

function checkPointColliderHit(pt, ignoreFadedCameraOccluders = false) {
    for (const box of colliders) {
        if (ignoreFadedCameraOccluders && box.cameraOccluder?.userData.cameraOcclusionFaded) continue;
        if (
            pt.x >= box.minX && pt.x <= box.maxX &&
            pt.y >= box.minY && pt.y <= box.maxY &&
            pt.z >= box.minZ && pt.z <= box.maxZ
        ) {
            return box;
        }
    }
    return null;
}

function updateBombAimPreview() {
    if (!state.isAimingBomb || state.gameMode !== 'hunt' || state.screen !== 'playing') {
        trajectoryGroup.visible = false;
        return;
    }
    trajectoryGroup.visible = true;

    const { startPos, velocity } = getBombThrowParams();
    const stepDt = 0.065;
    let landedPos = null;

    for (let i = 0; i < TRAJ_STEPS; i++) {
        const t = (i + 1) * stepDt;
        const px = startPos.x + velocity.x * t;
        const py = startPos.y + velocity.y * t - 0.5 * BOMB_GRAVITY * t * t;
        const pz = startPos.z + velocity.z * t;

        const dot = trajDots[i];
        if (landedPos) {
            dot.visible = false;
            continue;
        }
        dot.visible = true;
        dot.position.set(px, py, pz);

        const hitBox = checkPointColliderHit(dot.position);
        if (hitBox || py <= 0.05) {
            const groundY = hitBox ? hitBox.maxY : 0.05;
            landedPos = new THREE.Vector3(px, Math.max(groundY, py), pz);
            dot.position.copy(landedPos);
        }
    }

    if (landedPos) {
        aoePreviewRing.visible = true;
        aoePreviewRing.position.set(landedPos.x, landedPos.y + 0.08, landedPos.z);
    } else {
        const lastDot = trajDots[TRAJ_STEPS - 1];
        aoePreviewRing.visible = true;
        aoePreviewRing.position.set(lastDot.position.x, Math.max(0.08, lastDot.position.y), lastDot.position.z);
    }
}

let lastBombTime = 0;
function throwShampooBomb() {
    if (state.screen !== 'playing' || state.matchEnded || state.gameMode !== 'hunt') return;
    const now = performance.now();
    if (now - lastBombTime < 420) return;
    lastBombTime = now;

    state.rotationY = state.camYaw;
    state.aimHoldTimer = 0.9;
    player.root.rotation.y = state.rotationY;
    player.throwAnimTimer = 0.45;
    sound.playThrow();

    const { startPos, velocity } = getBombThrowParams();
    const bombMesh = createShampooBottleMesh(1.38);
    bombMesh.position.copy(startPos);
    scene.add(bombMesh);

    shampooBombs.push({
        mesh: bombMesh,
        vel: velocity,
        spinVel: new THREE.Vector3(11 + Math.random() * 5, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 8),
        life: 5.0
    });
}

function getCrosshairWorldTarget() {
    aimRaycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const targetMeshes = targets.map(t => t.body);
    const visibleBlockers = platformMeshes.filter(mesh => !mesh.userData.cameraOcclusionFaded);
    const candidates = [...targetMeshes, ...visibleBlockers];

    const hits = aimRaycaster.intersectObjects(candidates, false);
    for (const hit of hits) {
        const distFromPlayer = hit.point.distanceTo(state.pos);
        if (hit.distance > 2.0 && distFromPlayer > 1.4) {
            return hit.point;
        }
    }
    const farPoint = new THREE.Vector3();
    aimRaycaster.ray.at(160, farPoint);
    return farPoint;
}

function applyHitAtPoint(hitPoint, isLightning = false) {
    for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        if (hitPoint.distanceTo(t.group.position) < 1.55) {
            t.hp -= isLightning ? 2 : 1;
            t.hitFlash = 0.22;
            if (t.hp <= 0) {
                handleTargetDestroyed(i, hitPoint, isLightning);
            } else {
                sound.playHit(false);
                spawnImpactSparks(hitPoint, 0xf43f5e, 12);
            }
            return true;
        }
    }
    return false;
}

function makeLightningPoints(start, end, segments, jitterScale) {
    const points = [start.clone()];
    const dir = new THREE.Vector3().subVectors(end, start);
    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const pt = start.clone().addScaledVector(dir, t);
        const envelope = Math.sin(t * Math.PI);
        pt.x += (Math.random() - 0.5) * jitterScale * envelope;
        pt.y += (Math.random() - 0.5) * jitterScale * envelope;
        pt.z += (Math.random() - 0.5) * jitterScale * envelope;
        points.push(pt);
    }
    points.push(end.clone());
    return points;
}

function createLightningEffect(startPos, endPos, flicker = false) {
    const group = new THREE.Group();
    const distance = startPos.distanceTo(endPos);
    const segments = Math.max(8, Math.min(28, Math.floor(distance * 0.85)));
    const buildJaggedLine = (jitterScale, colorHex) => {
        const geo = new THREE.BufferGeometry().setFromPoints(makeLightningPoints(startPos, endPos, segments, jitterScale));
        const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 1.0 });
        return new THREE.Line(geo, mat);
    };

    group.add(buildJaggedLine(0.85, 0xffffff));
    group.add(buildJaggedLine(1.25, 0xa855f7));
    scene.add(group);
    const maxLife = flicker ? 0.55 : 0.24;
    lightningBolts.push({ group, life: maxLife, maxLife, flicker, startPos: startPos.clone(), endPos: endPos.clone(), segments, flickerTimer: 0 });
}

let lastShotTime = 0;
function shootLaser() {
    if (state.screen !== 'playing' || state.matchEnded || state.gameMode !== 'hunt') return;
    const now = performance.now();
    const cooldown = state.weaponMode === 'lightning' ? 240 : 150;
    if (now - lastShotTime < cooldown) return;
    lastShotTime = now;

    player.recoilAmount = 1.0;
    state.rotationY = state.camYaw;
    state.aimHoldTimer = 1.3;
    player.root.rotation.y = state.rotationY;

    const targetPoint = getCrosshairWorldTarget();
    const horizontalDist = Math.max(0.5, Math.hypot(targetPoint.x - state.pos.x, targetPoint.z - state.pos.z));
    const heightDiff = targetPoint.y - (state.pos.y + 2.15);
    state.aimPitch = THREE.MathUtils.clamp(Math.atan2(heightDiff, horizontalDist), -1.15, 1.15);
    player.rightArmGroup.rotation.x = Math.PI / 2 + state.aimPitch + 0.35;

    scene.updateMatrixWorld(true);
    const startPos = new THREE.Vector3();
    player.muzzlePoint.getWorldPosition(startPos);
    const shootDir = new THREE.Vector3().subVectors(targetPoint, startPos).normalize();

    if (state.weaponMode === 'lightning') {
        sound.playLightning();
        createLightningEffect(startPos, targetPoint);
        if (!applyHitAtPoint(targetPoint, true)) {
            sound.playHit(false);
            spawnImpactSparks(targetPoint, 0xa855f7, 14);
        }
    } else {
        sound.playShoot();
        const boltGroup = new THREE.Group();
        boltGroup.add(new THREE.Mesh(bulletCoreGeo, bulletCoreMat));
        boltGroup.add(new THREE.Mesh(bulletGlowGeo, bulletGlowMat));
        boltGroup.position.copy(startPos);
        boltGroup.lookAt(targetPoint);
        scene.add(boltGroup);

        bullets.push({
            mesh: boltGroup,
            vel: shootDir.clone().multiplyScalar(96),
            targetPoint: targetPoint.clone(),
            remainingDist: startPos.distanceTo(targetPoint),
            life: 2.0
        });
    }
}

function updateProjectiles(dt, elapsedTime) {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.life -= dt;
        const stepDist = b.vel.length() * dt;
        b.mesh.position.addScaledVector(b.vel, dt);
        b.remainingDist -= stepDist;

        let hit = false;
        const p = b.mesh.position;

        if (b.remainingDist <= 0) {
            p.copy(b.targetPoint);
            hit = true;
            if (!applyHitAtPoint(p, false)) {
                sound.playHit(false);
                spawnImpactSparks(p, 0x22d3ee, 10);
            }
        }

        if (!hit) {
            for (const t of targets) {
                if (p.distanceTo(t.group.position) < 1.45) {
                    hit = true;
                    applyHitAtPoint(p, false);
                    break;
                }
            }
        }

        if (!hit && p.distanceTo(state.pos) > 2.2) {
            if (checkPointColliderHit(p, true)) {
                hit = true;
                sound.playHit(false);
                spawnImpactSparks(p, 0x22d3ee, 10);
            }
        }

        if (hit || b.life <= 0) {
            scene.remove(b.mesh);
            bullets.splice(i, 1);
        }
    }

    for (let i = shampooBombs.length - 1; i >= 0; i--) {
        const bomb = shampooBombs[i];
        bomb.life -= dt;
        bomb.vel.y -= BOMB_GRAVITY * dt;
        bomb.mesh.position.addScaledVector(bomb.vel, dt);
        bomb.mesh.rotation.x += bomb.spinVel.x * dt;
        bomb.mesh.rotation.y += bomb.spinVel.y * dt;
        bomb.mesh.rotation.z += bomb.spinVel.z * dt;

        const bp = bomb.mesh.position;
        let detonated = false;

        for (const t of targets) {
            if (bp.distanceTo(t.group.position) < 1.6) {
                detonated = true;
                break;
            }
        }

        if (!detonated && bp.distanceTo(state.pos) > 1.4) {
            const hitBox = checkPointColliderHit(bp);
            if (hitBox) {
                if (bp.y >= hitBox.maxY - 0.45) bp.y = hitBox.maxY;
                detonated = true;
            }
        }

        if (bp.y <= -18 || bomb.life <= 0) detonated = true;

        if (detonated) {
            triggerShampooExplosion(bp);
            scene.remove(bomb.mesh);
            shampooBombs.splice(i, 1);
        }
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= dt;
        const progress = 1.0 - Math.max(0, sw.life / sw.maxLife);
        const scale = 1.0 + progress * sw.targetScale;
        sw.mesh.scale.set(scale, scale, 1);
        sw.mesh.material.opacity = (1.0 - progress) * 0.85;
        if (sw.life <= 0) {
            sw.mesh.geometry.dispose();
            sw.mesh.material.dispose();
            scene.remove(sw.mesh);
            shockwaves.splice(i, 1);
        }
    }

    for (let i = lightningBolts.length - 1; i >= 0; i--) {
        const lb = lightningBolts[i];
        lb.life -= dt;
        if (lb.flicker) lb.flickerTimer -= dt;
        lb.group.children.forEach((line, index) => {
            if (lb.flicker && lb.flickerTimer <= 0) {
                const points = makeLightningPoints(lb.startPos, lb.endPos, lb.segments, index === 0 ? 0.85 : 1.25);
                const positions = line.geometry.getAttribute('position');
                points.forEach((point, i) => positions.setXYZ(i, point.x, point.y, point.z));
                positions.needsUpdate = true;
                line.geometry.computeBoundingSphere();
            }
            line.material.opacity = Math.max(0, lb.life / lb.maxLife) * (lb.flicker && Math.random() < 0.3 ? 0.35 : 1);
        });
        if (lb.flicker && lb.flickerTimer <= 0) lb.flickerTimer = 0.055;
        if (lb.life <= 0) {
            lb.group.children.forEach(line => {
                line.geometry.dispose();
                line.material.dispose();
            });
            scene.remove(lb.group);
            lightningBolts.splice(i, 1);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        pt.vel.y -= (pt.gravity || 28) * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        const ratio = Math.max(0.01, pt.life / (pt.maxLife || 0.5));
        pt.mesh.scale.setScalar(ratio);
        if (pt.life <= 0) {
            pt.mesh.material.dispose();
            scene.remove(pt.mesh);
            particles.splice(i, 1);
        }
    }

    let anyTargetCritical = false;
    const xrayLayer = document.getElementById('xray-markers-layer');
    if (xrayLayer) xrayLayer.innerHTML = '';

    for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        if (t.movement) {
            const movementAngle = elapsedTime * t.movement.speed + t.movement.phase;
            t.group.position.set(
                t.basePos.x + Math.cos(movementAngle) * t.movement.rangeX,
                t.basePos.y + Math.sin(movementAngle * 1.4) * 0.18,
                t.basePos.z + Math.sin(movementAngle) * t.movement.rangeZ
            );
        } else {
            t.group.position.copy(t.basePos);
        }
        t.group.rotation.y += dt * 1.6;
        t.lifeRemaining -= dt;

        const isCritical3s = t.lifeRemaining <= TARGET_CRITICAL_PHASE && t.lifeRemaining > 0;
        const isBlink10s = !isCritical3s && t.lifeRemaining <= (TARGET_CRITICAL_PHASE + TARGET_BLINK_PHASE) && t.lifeRemaining > 0;

        if (t.hitFlash > 0) {
            t.hitFlash -= dt;
            t.body.material.color.setHex(0xffffff);
            t.group.position.x += (Math.random() - 0.5) * 0.25;
        } else {

            if (isCritical3s) {
                anyTargetCritical = true;
                const fastBlink = Math.sin(elapsedTime * 32) > 0;
                t.body.material.color.setHex(fastBlink ? 0xfacc15 : 0xff1e42);
                t.body.material.emissive.setHex(fastBlink ? 0xf97316 : 0xdc2626);
                t.body.material.emissiveIntensity = 1.0;
                t.beacon.material.color.setHex(fastBlink ? 0xfacc15 : 0xff1e42);
                t.body.scale.setScalar(1.0 + Math.abs(Math.sin(elapsedTime * 18)) * 0.26);

                t.xrayGroup.visible = true;
                t.xrayCubeMat.color.setHex(fastBlink ? 0xfacc15 : 0xff2a55);
                t.xrayBeamMat.color.setHex(fastBlink ? 0xff2a55 : 0xfacc15);

                if (xrayLayer && state.screen === 'playing') {
                    const worldMarkPos = t.group.position.clone().add(new THREE.Vector3(0, 1.4, 0));
                    const projected = worldMarkPos.project(camera);
                    const isBehind = projected.z > 1;
                    let sx = (projected.x * 0.5 + 0.5) * window.innerWidth;
                    let sy = (-projected.y * 0.5 + 0.5) * window.innerHeight;
                    if (isBehind) {
                        sx = window.innerWidth - sx;
                        sy = window.innerHeight - 60;
                    }
                    sx = Math.max(46, Math.min(window.innerWidth - 46, sx));
                    sy = Math.max(64, Math.min(window.innerHeight - 64, sy));

                    const distMeters = Math.round(state.pos.distanceTo(t.group.position));
                    const badge = document.createElement('div');
                    badge.style.left = `${sx}px`;
                    badge.style.top = `${sy}px`;
                    badge.className = 'fixed -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-xl bg-rose-600/90 border-2 border-amber-300 text-white font-black text-[11px] shadow-[0_0_18px_rgba(244,63,94,0.95)] flex flex-col items-center leading-tight animate-bounce';
                    badge.innerHTML = `<span>⚠️ ${t.lifeRemaining.toFixed(1)}s</span><span class="text-[9px] text-amber-200">${distMeters}m</span>`;
                    xrayLayer.appendChild(badge);
                }

                const secLeft = Math.ceil(t.lifeRemaining);
                if (secLeft < t.lastBeepSec) {
                    t.lastBeepSec = secLeft;
                    sound.playWarningBeep();
                }
            } else if (isBlink10s) {
                t.xrayGroup.visible = false;
                const warnBlink = Math.sin(elapsedTime * 10) > 0;
                t.body.material.color.setHex(warnBlink ? 0xfbbf24 : 0xf43f5e);
                t.body.material.emissive.setHex(warnBlink ? 0xd97706 : 0xbe123c);
                t.body.material.emissiveIntensity = warnBlink ? 0.72 : 0.35;
                t.beacon.material.color.setHex(warnBlink ? 0xfbbf24 : 0x38bdf8);
                t.body.scale.setScalar(1.0 + Math.abs(Math.sin(elapsedTime * 8)) * 0.1);
            } else {
                t.xrayGroup.visible = false;
                t.body.material.color.setHex(0xf43f5e);
                t.body.material.emissive.setHex(0xbe123c);
                t.body.material.emissiveIntensity = 0.35;
                t.beacon.material.color.setHex(0x38bdf8);
                t.body.scale.setScalar(1.0);
            }
        }

        if (t.lifeRemaining <= 0) {
            const expPos = t.group.position.clone();
            worldGroup.remove(t.group);
            targets.splice(i, 1);

            sound.playBombExplosion();
            spawnImpactSparks(expPos, 0xf97316, 26);
            applyPlayerDamage(25, L('💥 Bia mục tiêu phát nổ vì để quá lâu! (-25 HP)', '💥 A target exploded after waiting too long! (-25 HP)'));

            if (!state.matchEnded && state.gameMode === 'hunt') {
                spawnRandomHuntTarget();
            }
        }
    }

    const alertEl = document.getElementById('minimap-alert');
    if (alertEl) {
        if (anyTargetCritical && state.gameMode === 'hunt') alertEl.classList.remove('hidden');
        else alertEl.classList.add('hidden');
    }
}
