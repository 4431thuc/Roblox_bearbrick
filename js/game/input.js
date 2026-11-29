'use strict';
// Input: bàn phím, chuột, pointer lock, chạm/joystick, cử chỉ runner, zoom sinh tồn (lăn chuột, 2 ngón).

// ==========================================
// INPUT & UI EVENT HANDLERS (INCLUDING FULL-SCREEN MENU TURNTABLE DRAG)
// ==========================================
let pendingDeveloperHotkey = null;
let developerHotkeyTimeout = null;
const clearDeveloperHotkey = () => {
    pendingDeveloperHotkey = null;
    clearTimeout(developerHotkeyTimeout);
    developerHotkeyTimeout = null;
};

window.addEventListener('keydown', (e) => {
    if (state.screen !== 'playing' || state.matchEnded || state.isPaused) return;
    const code = e.code;
    if (e.ctrlKey && e.shiftKey && (code === 'KeyH' || code === 'KeyP')) {
        e.preventDefault();
        if (!e.repeat) {
            if (pendingDeveloperHotkey && pendingDeveloperHotkey !== code) {
                clearDeveloperHotkey();
                setDeveloperMode(!state.isDevMode);
            } else {
                pendingDeveloperHotkey = code;
                clearTimeout(developerHotkeyTimeout);
                developerHotkeyTimeout = setTimeout(clearDeveloperHotkey, 1200);
            }
        }
        return;
    }
    if (pendingDeveloperHotkey) clearDeveloperHotkey();
    if (code === 'Space' || code === 'Enter') {
        e.preventDefault();
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement && document.getElementById('gameplay-hud').contains(activeElement)) {
            activeElement.blur();
        }
    }
    sound.init();
    if (state.isDevMode && code === 'ArrowUp') {
        e.preventDefault();
        if (!e.repeat) {
            if (state.gameMode === 'climb') developerAdvanceClimbStep();
            else if (state.gameMode === 'hunt') developerDestroySoonestTarget();
        }
        return;
    }
    if (state.gameMode === 'survivor' && surv.choosing) {
        if (!e.repeat && (code === 'Digit1' || code === 'Numpad1')) chooseSurvivorCard(0);
        if (!e.repeat && (code === 'Digit2' || code === 'Numpad2')) chooseSurvivorCard(1);
        if (!e.repeat && (code === 'Digit3' || code === 'Numpad3')) chooseSurvivorCard(2);
        return;
    }
    if (code === 'KeyW' || code === 'ArrowUp') state.keys.w = true;
    if (code === 'KeyS' || code === 'ArrowDown') state.keys.s = true;
    if (code === 'KeyA' || code === 'ArrowLeft') state.keys.a = true;
    if (code === 'KeyD' || code === 'ArrowRight') state.keys.d = true;
    if (state.gameMode === 'runner' && !e.repeat) {
        if (code === 'KeyW' || code === 'ArrowUp') changeRunnerLane(-1);
        if (code === 'KeyS' || code === 'ArrowDown') changeRunnerLane(1);
    }
    if (code === 'Space') {
        state.keys.space = true;
        if (state.gameMode === 'bomber') {
            if (!e.repeat) placeBomberBomb();
        } else if (state.gameMode === 'survivor') {
            // Sinh tồn không nhảy.
        } else if (state.isGrounded) {
            state.vel.y = JUMP_FORCE;
            state.isGrounded = false;
            sound.playJump();
        }
    }
    if (code === 'KeyE' && state.gameMode === 'bomber' && !e.repeat) placeBomberBomb();
    if (code === 'KeyF' && state.gameMode === 'hunt') shootLaser();
    if (code === 'KeyG' && !e.repeat && state.gameMode === 'hunt') setWeaponMode(state.weaponMode === 'plasma' ? 'lightning' : 'plasma');
    if (code === 'KeyQ' && state.gameMode === 'hunt') setWeaponMode(state.weaponMode === 'plasma' ? 'lightning' : 'plasma');
    if (code === 'Digit1' && state.gameMode === 'hunt') setWeaponMode('plasma');
    if (code === 'Digit2' && state.gameMode === 'hunt') setWeaponMode('lightning');
    if (code === 'KeyR') respawnPlayer();
});

window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'ShiftLeft' || code === 'ShiftRight') {
        clearDeveloperHotkey();
    }
    if (code === 'KeyW' || code === 'ArrowUp') state.keys.w = false;
    if (code === 'KeyS' || code === 'ArrowDown') state.keys.s = false;
    if (code === 'KeyA' || code === 'ArrowLeft') state.keys.a = false;
    if (code === 'KeyD' || code === 'ArrowRight') state.keys.d = false;
    if (code === 'Space') state.keys.space = false;
});

const domElem = renderer.domElement;
const gameplayHud = document.getElementById('gameplay-hud');

gameplayHud.addEventListener('click', (e) => {
    const target = e.target;
    if (target instanceof Element) {
        target.closest('button')?.blur();
    }
}, true);

function isInteractiveUIElement(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(target.closest('button, input, a, select, textarea'));
}

// Mouse Drag Handler on Window so Main Menu background always rotates Bearbrick smoothly
window.addEventListener('mousedown', (e) => {
    if (state.screen === 'menu') {
        sound.init();
        if (!isInteractiveUIElement(e.target)) {
            state.isDragging = true;
            state.prevMouse.x = e.clientX;
            state.prevMouse.y = e.clientY;
        }
        return;
    }
    if (state.isPaused) return;
    sound.init();
    if (e.target !== domElem) return;
    if (e.button === 2 && state.gameMode === 'hunt') {
        e.preventDefault();
        state.isAimingBomb = true;
        return;
    }
    if (e.button === 0 && document.pointerLockElement === domElem && state.gameMode === 'hunt') {
        shootLaser();
        return;
    }
    if (e.button === 0 || e.button === 2) {
        state.isDragging = true;
        state.prevMouse.x = e.clientX;
        state.prevMouse.y = e.clientY;
    }
});

window.addEventListener('mouseup', (e) => {
    if (e.button === 2 && state.isAimingBomb && state.screen === 'playing' && state.gameMode === 'hunt' && !state.matchEnded) {
        state.isAimingBomb = false;
        throwShampooBomb();
    }
    state.isDragging = false;
});

window.addEventListener('mousemove', (e) => {
    if (state.screen === 'menu') {
        if (state.isDragging) {
            const dx = e.clientX - state.prevMouse.x;
            state.menuTurntableYaw += dx * 0.013;
            state.prevMouse.x = e.clientX;
            state.prevMouse.y = e.clientY;
        }
        return;
    }
    if (state.isPaused) return;

    const sensitivity = 0.0055;
    const verticalSensitivity = sensitivity * 0.5;
    if (document.pointerLockElement === domElem) {
        state.camYaw -= e.movementX * sensitivity;
        state.camPitch = THREE.MathUtils.clamp(state.camPitch + e.movementY * verticalSensitivity, -0.35, 1.38);
    } else if (state.isDragging) {
        const dx = e.clientX - state.prevMouse.x;
        const dy = e.clientY - state.prevMouse.y;
        state.camYaw -= dx * sensitivity * 1.25;
        state.camPitch = THREE.MathUtils.clamp(state.camPitch + dy * verticalSensitivity * 1.25, -0.35, 1.38);
        state.prevMouse.x = e.clientX;
        state.prevMouse.y = e.clientY;
    }
});

domElem.addEventListener('contextmenu', (e) => e.preventDefault());

domElem.addEventListener('wheel', (e) => {
    if (state.screen !== 'playing' || state.isPaused) return;
    e.preventDefault();
    if (state.gameMode === 'survivor') {
        surv.zoom = THREE.MathUtils.clamp((surv.zoom || 1) * (1 + e.deltaY * 0.0012), 0.6, 1.35);
        return;
    }
    state.camDistance = THREE.MathUtils.clamp(state.camDistance + e.deltaY * 0.008, 0.6, 24.0);
}, { passive: false });

// Zoom bằng hai ngón tay (chỉ sinh tồn).
let survPinchDistance = 0;
const survTouchDistance = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
window.addEventListener('touchstart', (e) => {
    if (state.gameMode !== 'survivor' || state.screen !== 'playing' || e.touches.length !== 2) return;
    survPinchDistance = survTouchDistance(e.touches);
}, { passive: true });
window.addEventListener('touchmove', (e) => {
    if (state.gameMode !== 'survivor' || e.touches.length !== 2 || !survPinchDistance) return;
    const d = survTouchDistance(e.touches);
    surv.zoom = THREE.MathUtils.clamp((surv.zoom || 1) * (survPinchDistance / Math.max(1, d)), 0.6, 1.35);
    survPinchDistance = d;
}, { passive: true });
const endSurvPinch = (e) => { if (e.touches.length < 2) survPinchDistance = 0; };
window.addEventListener('touchend', endSurvPinch, { passive: true });
window.addEventListener('touchcancel', endSurvPinch, { passive: true });

// Touch Camera / Main Menu Turntable Rotation
let cameraTouchId = null;
let lastCamTouchX = 0;
let lastCamTouchY = 0;

window.addEventListener('touchstart', (e) => {
    if (state.screen === 'menu') {
        if (isInteractiveUIElement(e.target)) return;
        sound.init();
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (cameraTouchId === null) {
                cameraTouchId = t.identifier;
                lastCamTouchX = t.clientX;
                lastCamTouchY = t.clientY;
            }
        }
    }
}, { passive: true });

domElem.addEventListener('touchstart', (e) => {
    if (state.isPaused) return;
    e.preventDefault();
    sound.init();
    if (state.gameMode === 'runner') return;
    for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (cameraTouchId === null) {
            cameraTouchId = t.identifier;
            lastCamTouchX = t.clientX;
            lastCamTouchY = t.clientY;
        }
    }
}, { passive: false });

window.addEventListener('touchmove', (e) => {
    if (state.isPaused) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === cameraTouchId) {
            const dx = t.clientX - lastCamTouchX;
            const dy = t.clientY - lastCamTouchY;
            if (state.screen === 'menu') {
                state.menuTurntableYaw += dx * 0.015;
            } else {
                state.camYaw -= dx * 0.0078;
                state.camPitch = THREE.MathUtils.clamp(state.camPitch + dy * 0.0078, -0.35, 1.38);
            }
            lastCamTouchX = t.clientX;
            lastCamTouchY = t.clientY;
        }
    }
}, { passive: true });

const releaseCameraTouch = (e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === cameraTouchId) cameraTouchId = null;
    }
};
window.addEventListener('touchend', releaseCameraTouch);
window.addEventListener('touchcancel', releaseCameraTouch);

// Runner controls on the whole 3D view: swipe up/down = change lane, tap / click anywhere = jump.
const RUNNER_SWIPE_PX = 30;
let runnerLastTouchAt = 0;
const runnerGestureAllowed = (target) => state.gameMode === 'runner' && state.screen === 'playing' &&
    !state.isPaused && !state.matchEnded && !isInteractiveUIElement(target);
window.addEventListener('touchstart', (e) => {
    runnerLastTouchAt = performance.now();
    if (runnerTouch || !runnerGestureAllowed(e.target)) return;
    const t = e.changedTouches[0];
    if (t) runnerTouch = { id: t.identifier, x: t.clientX, y: t.clientY, moved: false };
}, { passive: true });
window.addEventListener('touchmove', (e) => {
    if (!runnerTouch) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier !== runnerTouch.id) continue;
        const dx = t.clientX - runnerTouch.x;
        const dy = t.clientY - runnerTouch.y;
        if (Math.abs(dy) >= RUNNER_SWIPE_PX && Math.abs(dy) > Math.abs(dx)) {
            changeRunnerLane(dy < 0 ? -1 : 1);
            runnerTouch.x = t.clientX;
            runnerTouch.y = t.clientY;
            runnerTouch.moved = true;
        } else if (Math.hypot(dx, dy) > 24) {
            runnerTouch.moved = true;
        }
    }
}, { passive: true });
const endRunnerTouch = (e) => {
    runnerLastTouchAt = performance.now();
    if (!runnerTouch) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier !== runnerTouch.id) continue;
        const moved = runnerTouch.moved || Math.hypot(t.clientX - runnerTouch.x, t.clientY - runnerTouch.y) > 24;
        const wasTap = !moved && e.type === 'touchend';
        runnerTouch = null;
        if (wasTap) runnerJump();
        return;
    }
};
window.addEventListener('touchend', endRunnerTouch, { passive: true });
window.addEventListener('touchcancel', endRunnerTouch, { passive: true });
// Desktop mouse: click = jump, drag up/down = change lane (ignored right after a touch to avoid double input).
window.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || performance.now() - runnerLastTouchAt < 700 || !runnerGestureAllowed(e.target)) return;
    runnerMouse = { x: e.clientX, y: e.clientY, moved: false };
});
window.addEventListener('mousemove', (e) => {
    if (!runnerMouse) return;
    if ((e.buttons & 1) === 0) { runnerMouse = null; return; }
    const dx = e.clientX - runnerMouse.x;
    const dy = e.clientY - runnerMouse.y;
    if (Math.abs(dy) >= RUNNER_SWIPE_PX && Math.abs(dy) > Math.abs(dx)) {
        changeRunnerLane(dy < 0 ? -1 : 1);
        runnerMouse.x = e.clientX;
        runnerMouse.y = e.clientY;
        runnerMouse.moved = true;
    } else if (Math.hypot(dx, dy) > 24) {
        runnerMouse.moved = true;
    }
});
window.addEventListener('mouseup', (e) => {
    if (!runnerMouse) return;
    const moved = runnerMouse.moved || Math.hypot(e.clientX - runnerMouse.x, e.clientY - runnerMouse.y) > 24;
    runnerMouse = null;
    if (!moved && e.button === 0) runnerJump();
});

// Mobile Virtual Joystick
const joystickZone = document.getElementById('joystick-zone');
const joystickKnob = document.getElementById('joystick-knob');
let joyTouchId = null;

function updateJoystickFromTouch(touch) {
    const rect = joystickZone.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.36;

    let dx = touch.clientX - centerX;
    let dy = touch.clientY - centerY;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
    }
    joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    state.joyVec.x = dx / maxRadius;
    state.joyVec.y = dy / maxRadius;
}

joystickZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (state.isPaused) return;
    sound.init();
    if (joyTouchId === null && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        joyTouchId = t.identifier;
        updateJoystickFromTouch(t);
    }
}, { passive: false });

joystickZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (state.isPaused) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === joyTouchId) updateJoystickFromTouch(t);
    }
}, { passive: false });

const resetJoystick = (e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyTouchId) {
            joyTouchId = null;
            state.joyVec.x = 0;
            state.joyVec.y = 0;
            joystickKnob.style.transform = 'translate(0px, 0px)';
        }
    }
};
joystickZone.addEventListener('touchend', resetJoystick);
joystickZone.addEventListener('touchcancel', resetJoystick);
