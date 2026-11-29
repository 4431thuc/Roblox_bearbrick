'use strict';
// Chướng ngại động, vật lý AABB, hồi máu, camera theo từng chế độ, gem.

// ==========================================
// 8. OBSTACLE UPDATES, WATER POOL ANIMATION, AABB PHYSICS & HP REGEN
// ==========================================
function getColliderTopY(box, x, z) {
    if (!box.slopeAngle) return box.maxY;
    if (box.slopeAxis === 'x') {
        const centerX = (box.minX + box.maxX) / 2;
        return box.maxY + (x - centerX) * Math.tan(box.slopeAngle);
    }
    const centerZ = (box.minZ + box.maxZ) / 2;
    return box.maxY - (z - centerZ) * Math.tan(box.slopeAngle);
}

function updateDynamicObstacles(dt, elapsedTime) {
    if (state.screen === 'menu' && state.backgroundTheme === 'galaxy') {
        for (const saucer of lobbyFlyingSaucers) {
            saucer.group.position.y = saucer.baseY + Math.sin(elapsedTime * 1.15 + saucer.phase) * 0.24;
            saucer.group.rotation.y += dt * 0.35;
            saucer.beamMaterial.opacity = 0.1 + (Math.sin(elapsedTime * 2.2 + saucer.phase) + 1) * 0.045;
            saucer.lights.forEach((light, index) => {
                light.material.color.setHex(Math.sin(elapsedTime * 3 + index) > 0 ? 0x67e8f9 : 0xf472b6);
            });
        }
        for (const alien of lobbyAliens) {
            alien.group.position.y = alien.baseY + Math.sin(elapsedTime * 1.8 + alien.phase) * 0.12;
            alien.group.rotation.y = Math.sin(elapsedTime * 0.9 + alien.phase) * 0.14;
            alien.head.rotation.y = Math.sin(elapsedTime * 1.3 + alien.phase) * 0.12;
        }
    }

    // 0. Animate Healing Water Pools
    for (const pool of healingPools) {
        pool.waterSurface.position.y = 0.16 + Math.sin(elapsedTime * 3.0) * 0.03;
        const pulse = 1.0 + Math.sin(elapsedTime * 3.5) * 0.14;
        pool.rippleRing.scale.set(pulse, pulse, 1);
    }

    if (state.backgroundTheme === 'noel') {
        for (const deer of christmasReindeers) {
            const angle = elapsedTime * deer.speed + deer.phase;
            deer.group.position.x = deer.originX + Math.cos(angle) * deer.patrolRadius;
            deer.group.position.z = deer.originZ + Math.sin(angle) * deer.patrolRadius;
            deer.group.rotation.y = Math.atan2(-Math.cos(angle), -Math.sin(angle));
            deer.group.userData.legPivots.forEach((leg, index) => {
                leg.rotation.z = Math.sin(elapsedTime * 4 + deer.phase + index * Math.PI) * 0.28;
            });
        }
    }

    // 1. Update Rolling Rail Platforms
    for (const rail of rollingRails) {
        const offset = Math.sin(elapsedTime * rail.speed + rail.phase) * rail.range;
        const newX = rail.axis === 'x' ? rail.baseX + offset : rail.baseX;
        const newZ = rail.axis === 'z' ? rail.baseZ + offset : rail.baseZ;

        rail.box.deltaX = newX - rail.group.position.x;
        rail.box.deltaZ = newZ - rail.group.position.z;

        rail.group.position.set(newX, rail.baseY, newZ);
        rail.box.minX = newX - rail.w / 2;
        rail.box.maxX = newX + rail.w / 2;
        rail.box.minZ = newZ - rail.d / 2;
        rail.box.maxZ = newZ + rail.d / 2;

        const rollSpeed = Math.cos(elapsedTime * rail.speed + rail.phase) * rail.speed * rail.range * 2.5;
        rail.rollers.forEach(r => {
            if (rail.axis === 'x') r.rotation.z -= rollSpeed * dt;
            else r.rotation.x += rollSpeed * dt;
        });
    }

    // 2. Update 4-Blade Rotating Sweepers & Check Knockback (-2 HP per hit)
    for (const sw of sweeperSpinners) {
        sw.angle += sw.rotSpeed * dt;
        sw.pivot.rotation.y = sw.angle;
        if (sw.hitCooldown > 0) sw.hitCooldown -= dt;

        if (state.screen === 'playing' && !state.matchEnded && sw.hitCooldown <= 0) {
            const dy = Math.abs((state.pos.y + 1.2) - sw.pos.y);
            if (dy < 1.65) {
                const relX = state.pos.x - sw.pos.x;
                const relZ = state.pos.z - sw.pos.z;
                const dist = Math.hypot(relX, relZ);
                if (dist > 0.4 && dist < sw.bladeLength) {
                    const pointAngle = Math.atan2(-relZ, relX);
                    for (let b = 0; b < sw.bladeCount; b++) {
                        const bladeAngle = sw.angle + (b * Math.PI * 2) / sw.bladeCount;
                        let diff = pointAngle - bladeAngle;
                        while (diff < -Math.PI) diff += Math.PI * 2;
                        while (diff > Math.PI) diff -= Math.PI * 2;
                        if (Math.abs(diff) < 0.16) {
                            sw.hitCooldown = 0.75;
                            if (state.isDevMode) break;
                            const pushDir = new THREE.Vector3(-Math.sin(bladeAngle), 0, -Math.cos(bladeAngle)).normalize();
                            if (sw.rotSpeed < 0) pushDir.negate();
                            state.vel.x = pushDir.x * 22;
                            state.vel.z = pushDir.z * 22;
                            state.vel.y = 9.5;
                            state.isGrounded = false;
                            applyPlayerDamage(2, L('🌀 Bị vòng xoay gạt trúng! (-2 HP)', '🌀 Hit by a spinner! (-2 HP)'));
                            break;
                        }
                    }
                }
            }
        }
    }
}

function updatePhysics(dt) {
    if (state.screen === 'menu') {
        player.root.position.copy(state.pos);
        player.root.rotation.y = state.menuTurntableYaw;
        return 0;
    }

    if (state.matchEnded) {
        return 0;
    }
    if (state.gameMode === 'runner') return updateRunnerPhysics(dt);
    if (state.gameMode === 'bomber') return updateBomberPlayerPhysics(dt);
    if (state.gameMode === 'survivor') return updateSurvivorPlayer(dt);

    if (state.isGrounded && state.standingOnBox && (state.standingOnBox.deltaX || state.standingOnBox.deltaZ)) {
        state.pos.x += state.standingOnBox.deltaX || 0;
        state.pos.z += state.standingOnBox.deltaZ || 0;
    }

    let forwardInput = (state.keys.w ? 1 : 0) - (state.keys.s ? 1 : 0) - state.joyVec.y;
    let strafeInput = (state.keys.d ? 1 : 0) - (state.keys.a ? 1 : 0) + state.joyVec.x;

    const moveDir = new THREE.Vector3();
    if (Math.abs(forwardInput) > 0.05 || Math.abs(strafeInput) > 0.05) {
        const forward = new THREE.Vector3(-Math.sin(state.camYaw), 0, -Math.cos(state.camYaw));
        const right = new THREE.Vector3(Math.cos(state.camYaw), 0, -Math.sin(state.camYaw));
        moveDir.addScaledVector(forward, forwardInput);
        moveDir.addScaledVector(right, strafeInput);
        if (moveDir.lengthSq() > 1) moveDir.normalize();
    }

    const slopeBox = state.isGrounded && state.standingOnBox && state.standingOnBox.slopeAngle
        ? state.standingOnBox
        : null;
    const targetVx = moveDir.x * MOVE_SPEED + (slopeBox ? slopeBox.slideDirX * slopeBox.slideSpeed : 0);
    const targetVz = moveDir.z * MOVE_SPEED + (slopeBox ? slopeBox.slideDirZ * slopeBox.slideSpeed : 0);
    const accel = state.isGrounded ? 16 : 7;
    state.vel.x = THREE.MathUtils.lerp(state.vel.x, targetVx, dt * accel);
    state.vel.z = THREE.MathUtils.lerp(state.vel.z, targetVz, dt * accel);

    state.vel.y -= GRAVITY * dt;

    // X Collision
    state.pos.x += state.vel.x * dt;
    for (const box of colliders) {
        if (box.slopeAngle && state.isGrounded && state.standingOnBox === box) continue;
        const boxTopY = getColliderTopY(box, state.pos.x, state.pos.z);
        if (
            state.pos.y + PLAYER_HEIGHT > box.minY + 0.05 &&
            state.pos.y < boxTopY - 0.05 &&
            state.pos.z + PLAYER_RADIUS > box.minZ &&
            state.pos.z - PLAYER_RADIUS < box.maxZ
        ) {
            if (state.pos.x + PLAYER_RADIUS > box.minX && state.pos.x - PLAYER_RADIUS < box.maxX) {
                if (state.vel.x > 0) state.pos.x = box.minX - PLAYER_RADIUS;
                else if (state.vel.x < 0) state.pos.x = box.maxX + PLAYER_RADIUS;
                state.vel.x = 0;
            }
        }
    }

    // Z Collision
    state.pos.z += state.vel.z * dt;
    for (const box of colliders) {
        if (box.slopeAngle && state.isGrounded && state.standingOnBox === box) continue;
        const boxTopY = getColliderTopY(box, state.pos.x, state.pos.z);
        if (
            state.pos.y + PLAYER_HEIGHT > box.minY + 0.05 &&
            state.pos.y < boxTopY - 0.05 &&
            state.pos.x + PLAYER_RADIUS > box.minX &&
            state.pos.x - PLAYER_RADIUS < box.maxX
        ) {
            if (state.pos.z + PLAYER_RADIUS > box.minZ && state.pos.z - PLAYER_RADIUS < box.maxZ) {
                if (state.vel.z > 0) state.pos.z = box.minZ - PLAYER_RADIUS;
                else if (state.vel.z < 0) state.pos.z = box.maxZ + PLAYER_RADIUS;
                state.vel.z = 0;
            }
        }
    }

    // Y Collision & Step Fall Damage / Respawn Logic
    const wasGrounded = state.isGrounded;
    state.pos.y += state.vel.y * dt;
    state.isGrounded = false;
    state.standingOnBox = null;

    for (const box of colliders) {
        if (
            state.pos.x + PLAYER_RADIUS > box.minX &&
            state.pos.x - PLAYER_RADIUS < box.maxX &&
            state.pos.z + PLAYER_RADIUS > box.minZ &&
            state.pos.z - PLAYER_RADIUS < box.maxZ
        ) {
            const surfaceY = getColliderTopY(box, state.pos.x, state.pos.z);

            if (state.vel.y <= 0 && state.pos.y <= surfaceY && state.pos.y >= box.minY - 0.25) {
                state.pos.y = surfaceY;
                state.vel.y = 0;
                state.isGrounded = true;
                state.standingOnBox = box;
            } else if (state.vel.y > 0 && state.pos.y + PLAYER_HEIGHT >= box.minY && state.pos.y < box.minY) {
                state.pos.y = box.minY - PLAYER_HEIGHT;
                state.vel.y = 0;
            }
        }
    }

    const horizontalSpeed = Math.hypot(state.vel.x, state.vel.z);

    // Climb Mode: Step Height Tracking + Water Pool (+5 HP/s) & Standing Still (+2 HP/s) Regeneration
    const regenPill = document.getElementById('hud-regen-pill');
    if (state.gameMode === 'climb') {
        // Check if inside any Healing Water Pool
        let insidePool = false;
        if (state.pos.y <= 1.2) {
            for (const pool of healingPools) {
                if (
                    state.pos.x >= pool.minX && state.pos.x <= pool.maxX &&
                    state.pos.z >= pool.minZ && state.pos.z <= pool.maxZ
                ) {
                    insidePool = true;
                    break;
                }
            }
        }
        const poolChanged = state.inWaterPool !== insidePool;
        state.inWaterPool = insidePool;

        const isStandingStill = state.isGrounded && horizontalSpeed < 0.25 && Math.abs(forwardInput) < 0.05 && Math.abs(strafeInput) < 0.05;
        let regenRate = 0;
        if (insidePool) {
            regenRate = 5.0; // Standing in Water Pool restores 5 HP/sec
        } else if (isStandingStill) {
            regenRate = 2.0; // Standing still anywhere else in Climb Mode restores 2 HP/sec
        }

        if (regenRate > 0 && state.hp < state.maxHp) {
            state.hp = Math.min(state.maxHp, state.hp + regenRate * dt);
            updateHealthHUD();

            state.regenParticleTimer += dt;
            if (state.regenParticleTimer >= 0.32) {
                state.regenParticleTimer = 0;
                const healColor = insidePool ? 0x22d3ee : 0x4ade80;
                const mat = new THREE.MeshBasicMaterial({ color: healColor });
                const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mat);
                orb.position.set(
                    state.pos.x + (Math.random() - 0.5) * 1.1,
                    state.pos.y + 0.5 + Math.random() * 1.6,
                    state.pos.z + (Math.random() - 0.5) * 1.1
                );
                scene.add(orb);
                particles.push({
                    mesh: orb,
                    vel: new THREE.Vector3(0, 2.8, 0),
                    gravity: 0,
                    life: 0.65,
                    maxLife: 0.65
                });
            }
        }

        if (regenPill) {
            if (insidePool) {
                regenPill.classList.remove('hidden');
                regenPill.textContent = state.hp < state.maxHp
                    ? L('💧 Đang ngâm hồ hồi +5 HP/s', '💧 Soaking in the pool +5 HP/s')
                    : L('💧 Hồ Nước Hồi Phục (HP Đầy)', '💧 Healing pool (HP full)');
            } else if (isStandingStill && state.hp < state.maxHp) {
                regenPill.classList.remove('hidden');
                regenPill.textContent = L('💚 Đứng im hồi +2 HP/s', '💚 Standing still +2 HP/s');
            } else {
                regenPill.classList.add('hidden');
            }
        }

        if (state.isGrounded) {
            const landedStep = state.standingOnBox && typeof state.standingOnBox.stepNumber === 'number'
                ? state.standingOnBox.stepNumber
                : Math.max(0, Math.round(state.pos.y / STEP_HEIGHT_UNIT));

            if (!wasGrounded) {
                const dropHeight = state.highestGroundedY - state.pos.y;
                const droppedSteps = Math.round(dropHeight / STEP_HEIGHT_UNIT);

                if (droppedSteps > 10) {
                    respawnPlayer(L(`⚠️ Rớt ${droppedSteps} bậc (>10 bậc)! Hồi sinh về điểm xuất phát!`, `⚠️ Fell ${droppedSteps} steps (>10)! Back to the start!`));
                } else if (droppedSteps > 6) {
                    const dmg = Math.min(60, (droppedSteps - 6) * 15);
                    applyPlayerDamage(dmg, L(`💥 Rớt ${droppedSteps} bậc (>6 bậc)! Mất ${dmg} HP!`, `💥 Fell ${droppedSteps} steps (>6)! Lost ${dmg} HP!`));
                }
            }

            state.highestGroundedY = state.pos.y;
            state.currentStep = landedStep;
            if (landedStep > state.highestStep) state.highestStep = landedStep;
            updateObjectiveHUD();
        } else if (poolChanged) {
            updateObjectiveHUD();
        }
    } else if (regenPill) {
        regenPill.classList.add('hidden');
    }

    if (state.pos.y < -15) {
        respawnPlayer();
    }

    if (state.aimHoldTimer > 0) state.aimHoldTimer -= dt;

    if (state.camDistance < 1.2) {
        state.rotationY = state.camYaw;
        player.root.visible = false;
    } else {
        player.root.visible = true;
        if (((state.gameMode === 'hunt' && (state.aimHoldTimer > 0 || state.isAimingBomb)) || state.gameMode === 'bomber') || document.pointerLockElement === renderer.domElement) {
            const targetAngle = state.camYaw;
            let diff = targetAngle - state.rotationY;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            state.rotationY += diff * Math.min(1, dt * 18);
        } else if (horizontalSpeed > 0.4) {
            const targetAngle = Math.atan2(-state.vel.x, -state.vel.z);
            let diff = targetAngle - state.rotationY;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            state.rotationY += diff * (1 - Math.exp(-56 * dt));
        }
    }

    if (state.gameMode === 'hunt' && (state.aimHoldTimer > 0 || document.pointerLockElement === renderer.domElement)) {
        const targetPoint = getCrosshairWorldTarget();
        const horizontalDist = Math.max(0.5, Math.hypot(targetPoint.x - state.pos.x, targetPoint.z - state.pos.z));
        const heightDiff = targetPoint.y - (state.pos.y + 2.15);
        const desiredPitch = THREE.MathUtils.clamp(Math.atan2(heightDiff, horizontalDist), -1.15, 1.15);
        state.aimPitch = THREE.MathUtils.lerp(state.aimPitch, desiredPitch, dt * 16);
    } else {
        state.aimPitch = THREE.MathUtils.lerp(state.aimPitch, -state.camPitch * 0.6, dt * 10);
    }

    if (state.gameMode === 'bomber') updateBomberWorld(dt);
    player.root.position.copy(state.pos);
    player.root.rotation.y = state.rotationY;
    return horizontalSpeed;
}

function updateBomberCamera() {
    const tilt = THREE.MathUtils.degToRad(42);
    const aspect = Math.max(0.1, window.innerWidth / Math.max(1, window.innerHeight));
    const mapSize = 52;
    const maxObjectHeight = 8;
    const projectedDepth = mapSize * Math.cos(tilt) + maxObjectHeight * Math.sin(tilt);
    const viewHeight = Math.max(projectedDepth, mapSize / aspect) * 1.12;

    bomberCamera.left = -viewHeight * aspect * 0.5;
    bomberCamera.right = viewHeight * aspect * 0.5;
    bomberCamera.top = viewHeight * 0.5;
    bomberCamera.bottom = -viewHeight * 0.5;
    bomberCamera.position.set(0, 100 * Math.cos(tilt), 100 * Math.sin(tilt));
    bomberCamera.up.set(0, 1, 0);
    bomberCamera.lookAt(0, 0, 0);
    bomberCamera.updateProjectionMatrix();
}

function updateCamera() {
    if (state.screen === 'menu') {
        camera = perspectiveCamera;
        const targetFocus = new THREE.Vector3(0, 1.85, 0);
        camera.position.lerp(new THREE.Vector3(0, 2.7, 6.2), 0.18);
        camera.lookAt(targetFocus);
        return;
    }

    if (state.gameMode === 'runner') {
        // Side-on view: the run goes left to right, lanes stack from top (far) to bottom (near).
        camera = perspectiveCamera;
        camera.up.set(0, 1, 0);
        const zoom = Math.max(1, 1.15 / Math.max(0.3, camera.aspect));
        // Keep the runner about a quarter of the way in from the left on any screen shape.
        const camX = state.pos.x + 2.6 * zoom * Math.min(camera.aspect, 1.9);
        camera.position.set(camX, 12 * zoom, 13.5 * zoom);
        camera.lookAt(camX, 0.8, 0);
        return;
    }

    if (state.gameMode === 'bomber') {
        camera = bomberCamera;
        updateBomberCamera();
        return;
    }

    if (state.gameMode === 'survivor') {
        // Góc nhìn chéo từ trên xuống, lùi xa hơn khi màn hình dọc để thấy quái từ 4 phía.
        camera = perspectiveCamera;
        camera.up.set(0, 1, 0);
        const dist = survCameraDistance();
        const desired = new THREE.Vector3(state.pos.x, dist * 0.82, state.pos.z + dist * 0.58);
        if (camera.position.distanceTo(desired) > 30) camera.position.copy(desired);
        else camera.position.lerp(desired, 0.2);
        // Đẩy điểm nhìn về phía bắc để nhân vật nằm thấp hơn trên màn hình, lộ thêm quái từ phía trên.
        const lookAhead = dist * (camera.aspect < 0.8 ? 0.3 : 0.16);
        camera.lookAt(state.pos.x, 1.0, state.pos.z - 1.0 - lookAhead);
        return;
    }

    camera = perspectiveCamera;
    camera.up.set(0, 1, 0);
    const shoulderSide = (state.camDistance < 1.2 || state.gameMode === 'climb') ? 0 : Math.min(1.2, state.camDistance * 0.14);
    const rightVec = new THREE.Vector3(Math.cos(state.camYaw), 0, -Math.sin(state.camYaw));
    const headClearanceHeight = state.camDistance < 1.2 ? 2.85 : 3.55;

    const targetFocus = new THREE.Vector3(
        state.pos.x + rightVec.x * shoulderSide,
        state.pos.y + headClearanceHeight,
        state.pos.z + rightVec.z * shoulderSide
    );

    const offsetX = state.camDistance * Math.sin(state.camYaw) * Math.cos(state.camPitch);
    const offsetY = state.camDistance * Math.sin(state.camPitch);
    const offsetZ = state.camDistance * Math.cos(state.camYaw) * Math.cos(state.camPitch);

    const desiredCamPos = new THREE.Vector3(
        targetFocus.x + offsetX,
        Math.max(0.6, targetFocus.y + offsetY),
        targetFocus.z + offsetZ
    );

    camera.position.lerp(desiredCamPos, 0.45);

    if (state.camDistance < 1.2) {
        const lookTarget = new THREE.Vector3(
            targetFocus.x - Math.sin(state.camYaw) * Math.cos(state.camPitch) * 10,
            targetFocus.y - Math.sin(state.camPitch) * 10,
            targetFocus.z - Math.cos(state.camYaw) * Math.cos(state.camPitch) * 10
        );
        camera.lookAt(lookTarget);
    } else {
        camera.lookAt(targetFocus);
    }
    updateCameraOcclusion(targetFocus);
}

function updateCollectibles(elapsedTime) {
    if (state.screen !== 'playing' || state.matchEnded || state.gameMode !== 'climb') return;
    const playerCenter = new THREE.Vector3(state.pos.x, state.pos.y + 1.6, state.pos.z);

    stars.forEach(star => {
        if (star.collected) return;
        star.mesh.rotation.y = elapsedTime * 2.4;
        star.mesh.position.y = star.baseY + Math.sin(elapsedTime * 3.2 + star.baseY) * 0.2;

        if (playerCenter.distanceTo(star.mesh.position) < 1.75) {
            star.collected = true;
            star.mesh.visible = false;
            state.score++;
            state.totalStarsAllTime++;
            sound.playStarCollect();
            updateObjectiveHUD();
            saveManager.scheduleSave();

            if (state.score >= stars.length) {
                completeCurrentMap();
            } else {
                showToast(L(`💎 Đã nhặt Gem! (${state.score}/${stars.length})`, `💎 Gem collected! (${state.score}/${stars.length})`));
            }
        }
    });
}
