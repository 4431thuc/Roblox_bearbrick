'use strict';
// Chế độ Săn bia (hunt): mê cung (buildHuntArenaMap) và sinh bia mục tiêu.

// Hunt maps: 0 = path, 1 = wall; each cell is 2 world units.
// Rows run north to south, columns west to east. Outer walls are separate.
const HUNT_MAPS = {
    map1: [
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000111111111110000001000000111111111110000000',
        '0000000100000000000000001000000000000000010000000',
        '0000000100000000000000001000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000111111111000000111111110000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000000000000000000000000000000000000010000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000111111111000000000000000001111111110000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000111111111000000111111110000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000000000000000000000010000000',
        '0000000100000000000000001000000000000000010000000',
        '0000000100000000000000001000000000000000010000000',
        '0000000111111111110000001000000111111111110000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000001000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000'
    ],
    map2: [
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0001111111111111110010000000000000000000000010000',
        '0000000000000000000010000011111111111111111010000',
        '0000100000000000000010000000000000000000000010000',
        '0000100000100000000010000000000000000000000010000',
        '0000100000100000000010000000000000000000000010000',
        '0000100000100000000010000000000000000000000010000',
        '0000100000100000000010000000000000000000000010000',
        '0000100000100000000010000000000000000000000010000',
        '0000100000100000000010000000000000000000000010000',
        '0000100000100000000010000011111111111000000010000',
        '0000100000100000000010000000000000000000000010000',
        '0000100000100000000000001000000000000000000010000',
        '0000100000000000000000001000000000000000000010000',
        '0000100011111111111111101000000000000000000010000',
        '0000100000000000000000001000000000000000000010000',
        '0000100000000000000000001000000000000000000010000',
        '0000100000000000000000000000000000000000000010000',
        '0000100000000000000000000011111111110000000010000',
        '0000000000000000000000000000000000000010000000000',
        '0000000000000000000000000000100000000010000000000',
        '0000100000000000000000000000100000000010000000000',
        '0000100000000000000000000000100000000010000000000',
        '0000100000000000000000000000100000000010000000000',
        '0000101111111111111110000000100000000010000000000',
        '0000100000000000000000000000100000000010000000000',
        '0000100000000000000000000000100000000010000000000',
        '0000100000000000000000000000101111111111111100000',
        '0000100000000000000000000000100000000010000000000',
        '0000100000000000000000000000100000000000000000000',
        '0000100000000000000000000000100000000000000000000',
        '0000100000000000000000000000100000000000000000000',
        '0000100000000000000000000000100000000000000000000',
        '0000000000000000000000000000100000000000000000000',
        '0000101111111111111110000000100000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000',
        '0000000000000000000000000000000000000000000000000'
    ]
};

// Mode 2: Full Multi-Zone Walled Maze Arena for Target Hunt
function buildHuntArenaMap(mapId = 'map1') {
    const grid = HUNT_MAPS[mapId];
    validateWallGrid(grid, 49, 49, `HUNT_MAPS.${mapId}`);
    clearWorld();
    MAP_BOUNDS.halfSize = 50;

    const arenaTex = createRobloxStudTexture('#1e293b', 'rgba(148, 163, 184, 0.22)', 50, 50);
    const ground = new THREE.Mesh(
        new THREE.BoxGeometry(100, 2, 100),
        new THREE.MeshStandardMaterial({ map: arenaTex, roughness: 0.65 })
    );
    ground.position.set(0, -1, 0);
    ground.receiveShadow = true;
    worldGroup.add(ground);
    colliders.push({ minX: -50, maxX: 50, minY: -2, maxY: 0, minZ: -50, maxZ: 50, stepNumber: 0 });

    const wallH = 6.5;
    addPlatformBlock(0, wallH / 2, -49, 100, wallH, 2, 0x334155, true, 0, true);
    addPlatformBlock(0, wallH / 2, 49, 100, wallH, 2, 0x334155, true, 0, true);
    addPlatformBlock(-49, wallH / 2, 0, 2, wallH, 100, 0x334155, true, 0, true);
    addPlatformBlock(49, wallH / 2, 0, 2, wallH, 100, 0x334155, true, 0, true);

    const visited = new Set();
    const cellSize = 2;
    const isWall = (row, col) => grid[row]?.[col] === '1' && !visited.has(`${row},${col}`);
    grid.forEach((cells, row) => {
        for (let col = 0; col < cells.length; col++) {
            if (!isWall(row, col)) continue;
            let width = 1, depth = 1;
            while (isWall(row, col + width)) width++;
            while (isWall(row + depth, col)) depth++;
            if (width >= depth) depth = 1;
            else width = 1;
            for (let dz = 0; dz < depth; dz++) {
                for (let dx = 0; dx < width; dx++) visited.add(`${row + dz},${col + dx}`);
            }
            const x = -48 + (col + (width - 1) / 2) * cellSize;
            const z = -48 + (row + (depth - 1) / 2) * cellSize;
            const color = mapId === 'map2'
                ? (x < 0 ? 0x0e7490 : 0x4338ca)
                : (z < 0 ? (x < 0 ? 0x0284c7 : 0x7c3aed) : (x < 0 ? 0x059669 : 0xd97706));
            addPlatformBlock(x, 2.7, z, width * cellSize, 5.4, depth * cellSize, color, true, 0, true);
        }
    });

    addPlatformBlock(-22, 1.1, -20, 6, 2.2, 6, 0x38bdf8, true, 1);
    addPlatformBlock(22, 1.1, -20, 6, 2.2, 6, 0xa855f7, true, 1);
    addPlatformBlock(-22, 1.1, 20, 6, 2.2, 6, 0x10b981, true, 1);
    addPlatformBlock(22, 1.1, 20, 6, 2.2, 6, 0xf59e0b, true, 1);

    const map1Spawns = [
        [-40, 1.5, -40], [-22, 3.7, -20], [-8, 1.5, -38], [-40, 1.5, -8],
        [40, 1.5, -40], [22, 3.7, -20], [8, 1.5, -38], [40, 1.5, -8],
        [-40, 1.5, 40], [-22, 3.7, 20], [-8, 1.5, 38], [-40, 1.5, 8],
        [40, 1.5, 40], [22, 3.7, 20], [8, 1.5, 38], [40, 1.5, 8],
        [0, 1.5, -16], [0, 1.5, 16]
    ];
    const map2Spawns = [
        [-44, 1.5, -42], [-28, 1.5, -42], [-15, 1.5, -42], [12, 1.5, -42], [31, 1.5, -42], [44, 1.5, -40],
        [-44, 1.5, 2], [-30, 1.5, 2], [-15, 1.5, -20], [0, 1.5, -20], [18, 1.5, -24], [31, 1.5, -20], [44, 1.5, 3],
        [-44, 1.5, 31], [-22, 1.5, 25], [-12, 1.5, 42], [10, 1.5, 42], [30, 1.5, 41], [44, 1.5, 28],
        [15, 1.5, 12], [-15, 1.5, 18]
    ];
    const rawSpawns = mapId === 'map2' ? map2Spawns : map1Spawns;
    rawSpawns.forEach(([sx, sy, sz]) => {
        huntSpawnPoints.push(new THREE.Vector3(sx, sy, sz));
    });
}

// ==========================================
// TARGET SPAWNER FOR MODE 2 (8s CALM + 10s AMBER BLINK + 3s X-RAY CRITICAL DANGER)
// ==========================================
const TARGET_NORMAL_PHASE = 8.0;
const TARGET_BLINK_PHASE = 10.0;
const TARGET_CRITICAL_PHASE = 3.0;
const TARGET_TOTAL_LIFETIME = TARGET_NORMAL_PHASE + TARGET_BLINK_PHASE + TARGET_CRITICAL_PHASE;

function spawnRandomHuntTarget() {
    if (huntSpawnPoints.length === 0) return;

    const candidates = huntSpawnPoints.filter(pt => {
        const farFromPlayer = pt.distanceTo(state.pos) > 7.5;
        const farFromOthers = targets.every(t => t.group.position.distanceTo(pt) > 6.5);
        return farFromPlayer && farFromOthers;
    });

    const pool = candidates.length > 0 ? candidates : huntSpawnPoints;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const isNoelTheme = state.backgroundTheme === 'noel';
    const movement = state.huntMapId === 'map2'
        ? {
            rangeX: 1.4 + Math.random() * 0.8,
            rangeZ: 1.4 + Math.random() * 0.8,
            speed: (0.28 + Math.random() * 0.16) * 1.2,
            phase: Math.random() * Math.PI * 2
        }
        : null;

    const group = new THREE.Group();
    group.position.copy(chosen);

    const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.9, 0.4, 16),
        new THREE.MeshStandardMaterial({ color: isNoelTheme ? 0x166534 : 0x334155, roughness: 0.5 })
    );
    base.position.y = -1.2;
    group.add(base);

    const bodyMat = new THREE.MeshStandardMaterial({
        color: isNoelTheme ? 0xfff1f2 : 0xf43f5e,
        emissive: isNoelTheme ? 0xbe123c : 0xbe123c,
        emissiveIntensity: isNoelTheme ? 0.18 : 0.35,
        roughness: 0.28
    });
    const body = new THREE.Mesh(
        isNoelTheme
            ? new RoundedBoxGeometry(1.45, 1.3, 1.3, 4, 0.42)
            : new RoundedBoxGeometry(1.6, 1.6, 1.6, 3, 0.16),
        bodyMat
    );
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    if (isNoelTheme) {
        const wrapperMaterial = new THREE.MeshStandardMaterial({
            color: 0xdc2626,
            emissive: 0x7f1d1d,
            emissiveIntensity: 0.16,
            roughness: 0.36
        });
        [-1, 1].forEach(side => {
            const wrapper = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.95, 6), wrapperMaterial);
            wrapper.rotation.z = side < 0 ? Math.PI / 2 : -Math.PI / 2;
            wrapper.position.x = side * 0.98;
            group.add(wrapper);
        });

        const stripeMaterial = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.42 });
        [-0.38, 0.38].forEach(x => {
            const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.075, 8, 18), stripeMaterial);
            stripe.rotation.y = Math.PI / 2;
            stripe.position.x = x;
            group.add(stripe);
        });
    }

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.09, 10, 24),
        new THREE.MeshBasicMaterial({ color: isNoelTheme ? 0xfacc15 : 0xffffff })
    );
    ring.position.z = 0.82;
    group.add(ring);

    const ringBack = ring.clone();
    ringBack.position.z = -0.82;
    group.add(ringBack);

    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 });
    const beacon = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.85, 24), beaconMat);
    beacon.rotation.x = -Math.PI / 2;
    beacon.position.y = 1.45;
    group.add(beacon);

    const xrayGroup = new THREE.Group();
    xrayGroup.visible = false;

    const xrayCubeMat = new THREE.MeshBasicMaterial({
        color: 0xff2a55,
        wireframe: true,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        opacity: 0.95
    });
    const xrayCube = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.9), xrayCubeMat);
    xrayCube.renderOrder = 999;
    xrayGroup.add(xrayCube);

    const xrayBeamMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide
    });
    const xrayBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.75, 16, 16, 1, true), xrayBeamMat);
    xrayBeam.position.y = 7.5;
    xrayBeam.renderOrder = 998;
    xrayGroup.add(xrayBeam);

    group.add(xrayGroup);
    worldGroup.add(group);

    targets.push({
        group,
        body,
        beacon,
        xrayGroup,
        xrayCubeMat,
        xrayBeamMat,
        basePos: chosen.clone(),
        movement,
        hp: 2,
        hitFlash: 0,
        lifeRemaining: TARGET_TOTAL_LIFETIME,
        lastBeepSec: 4,
        isCandy: isNoelTheme
    });
}
