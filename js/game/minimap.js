'use strict';
// Radar mini-map (săn bia + sinh tồn).

// ==========================================
// 9. CAMERA-RELATIVE ROTATING 2D RADAR MINI-MAP RENDERER (BOTH MODES)
// ==========================================
const minimapCanvas = document.getElementById('minimap-canvas');
const mmCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

function renderMiniMap(elapsedTime) {
    if (state.screen !== 'playing' || !mmCtx) return;
    if (state.gameMode === 'survivor' && surv.active) {
        renderSurvivorRadar();
        return;
    }
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const halfWorld = MAP_BOUNDS.halfSize || 50;
    const scale = (w * 0.48) / halfWorld;

    // Camera forward direction in XZ is (-sin(camYaw), -cos(camYaw)).
    // Rotating world deltas by +camYaw aligns camera forward with straight UP (0, -1) on radar!
    const cosA = Math.cos(state.camYaw);
    const sinA = Math.sin(state.camYaw);

    const worldToRadar = (wx, wz) => {
        const dx = wx - state.pos.x;
        const dz = wz - state.pos.z;
        const rx = dx * cosA - dz * sinA;
        const ry = dx * sinA + dz * cosA;
        return {
            x: cx + rx * scale,
            y: cy + ry * scale
        };
    };

    mmCtx.clearRect(0, 0, w, h);

    // Radar Background
    mmCtx.fillStyle = '#090f1d';
    mmCtx.fillRect(0, 0, w, h);

    // Concentric Radar Range Rings
    mmCtx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    mmCtx.lineWidth = 1;
    [0.25, 0.5, 0.78].forEach(rFrac => {
        mmCtx.beginPath();
        mmCtx.arc(cx, cy, (w / 2) * rFrac, 0, Math.PI * 2);
        mmCtx.stroke();
    });

    // Camera View Cone (Forward Sector pointing UP)
    const coneGrad = mmCtx.createRadialGradient(cx, cy, 2, cx, cy, w * 0.45);
    coneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
    mmCtx.fillStyle = coneGrad;
    mmCtx.beginPath();
    mmCtx.moveTo(cx, cy);
    mmCtx.arc(cx, cy, w * 0.45, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
    mmCtx.closePath();
    mmCtx.fill();

    // Rotate World Coordinate Space around Player Center by +state.camYaw
    mmCtx.save();
    mmCtx.translate(cx, cy);
    mmCtx.rotate(state.camYaw);
    mmCtx.scale(scale, scale);
    mmCtx.translate(-state.pos.x, -state.pos.z);

    // World Outer Boundary Frame
    mmCtx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    mmCtx.lineWidth = 1.5 / scale;
    mmCtx.strokeRect(-halfWorld, -halfWorld, halfWorld * 2, halfWorld * 2);

    // Mode 1: Healing Water Pools on Radar
    if (state.gameMode === 'climb') {
        for (const pool of healingPools) {
            mmCtx.fillStyle = 'rgba(34, 211, 238, 0.45)';
            mmCtx.fillRect(pool.minX, pool.minZ, pool.w, pool.d);
            mmCtx.strokeStyle = '#22d3ee';
            mmCtx.lineWidth = 1.4 / scale;
            mmCtx.strokeRect(pool.minX, pool.minZ, pool.w, pool.d);
        }
    }

    // Mode 2: Maze Walls
    mmCtx.fillStyle = '#64748b';
    for (const wall of miniMapWalls) {
        mmCtx.fillRect(wall.x - wall.w / 2, wall.z - wall.d / 2, wall.w, wall.d);
    }

    mmCtx.restore();

    // Mode 1: Remaining Gems (drawn un-scaled as crisp dots at rotated radar coords)
    if (state.gameMode === 'climb') {
        stars.forEach(s => {
            if (s.collected) return;
            const pt = worldToRadar(s.mesh.position.x, s.mesh.position.z);
            mmCtx.fillStyle = '#38bdf8';
            mmCtx.beginPath();
            mmCtx.arc(pt.x, pt.y, 3.4, 0, Math.PI * 2);
            mmCtx.fill();
        });
    }

    // Mode 2: Active Targets on Rotating Radar (10s Amber Warning + 3s Critical Pulse)
    const edgeRadius = Math.min(cx, cy) - 9;
    targets.forEach(t => {
        const pt = worldToRadar(t.group.position.x, t.group.position.z);
        const isCritical3s = t.lifeRemaining <= TARGET_CRITICAL_PHASE;
        const isBlink10s = !isCritical3s && t.lifeRemaining <= (TARGET_CRITICAL_PHASE + TARGET_BLINK_PHASE);
        const targetColor = isCritical3s
            ? Math.sin(elapsedTime * 28) > 0 ? '#facc15' : '#ff1e42'
            : isBlink10s
                ? Math.sin(elapsedTime * 10) > 0 ? '#fbbf24' : '#f43f5e'
                : '#f43f5e';
        const dx = pt.x - cx;
        const dy = pt.y - cy;
        const distance = Math.hypot(dx, dy);

        if (distance > edgeRadius) {
            const angle = Math.atan2(dy, dx);
            const edgeX = cx + Math.cos(angle) * edgeRadius;
            const edgeY = cy + Math.sin(angle) * edgeRadius;

            mmCtx.save();
            mmCtx.translate(edgeX, edgeY);
            mmCtx.rotate(angle);
            mmCtx.fillStyle = targetColor;
            mmCtx.shadowColor = targetColor;
            mmCtx.shadowBlur = 7;
            mmCtx.beginPath();
            mmCtx.moveTo(8, 0);
            mmCtx.lineTo(-5, -5);
            mmCtx.lineTo(-5, 5);
            mmCtx.closePath();
            mmCtx.fill();
            mmCtx.restore();
            return;
        }

        if (isCritical3s) {
            mmCtx.strokeStyle = targetColor;
            mmCtx.lineWidth = 2.5;
            mmCtx.beginPath();
            mmCtx.arc(pt.x, pt.y, 7.5 + Math.sin(elapsedTime * 18) * 2.5, 0, Math.PI * 2);
            mmCtx.stroke();

            mmCtx.fillStyle = targetColor;
            mmCtx.beginPath();
            mmCtx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
            mmCtx.fill();
        } else {
            mmCtx.fillStyle = targetColor;
            mmCtx.beginPath();
            mmCtx.arc(pt.x, pt.y, isBlink10s ? 4.2 : 3.8, 0, Math.PI * 2);
            mmCtx.fill();
        }
    });

    // Compass North ('N') Indicator orbiting perimeter according to camera yaw
    const northAngle = -Math.PI / 2 + state.camYaw;
    const nx = cx + Math.cos(northAngle) * (w * 0.43);
    const ny = cy + Math.sin(northAngle) * (h * 0.43);
    mmCtx.fillStyle = '#facc15';
    mmCtx.font = '900 9px Inter, sans-serif';
    mmCtx.textAlign = 'center';
    mmCtx.textBaseline = 'middle';
    mmCtx.fillText('N', nx, ny);

    // Center Player Arrow pointing straight UP (aligned with camera view)
    mmCtx.save();
    mmCtx.translate(cx, cy);
    mmCtx.fillStyle = '#34d399';
    mmCtx.beginPath();
    mmCtx.moveTo(0, -6.5);
    mmCtx.lineTo(4.8, 5);
    mmCtx.lineTo(0, 2.4);
    mmCtx.lineTo(-4.8, 5);
    mmCtx.closePath();
    mmCtx.fill();
    mmCtx.restore();
}
