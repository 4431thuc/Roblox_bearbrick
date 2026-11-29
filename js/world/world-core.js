'use strict';
// Registry thế giới (worldGroup, colliders, ...), clearWorld, platform/tường/hồ nước/ray trượt/vòng xoay, trang trí Noel, sảnh (buildMenuShowcaseWorld).

// ==========================================
// 5. WORLD BUILDERS: MAIN MENU SHOWCASE, 2 CLIMB MAPS (WITH WATER POOLS) & TARGET HUNT MAZE
// ==========================================
const worldGroup = new THREE.Group();
scene.add(worldGroup);

const colliders = [];
const platformMeshes = [];
const stars = [];
const targets = [];
const rollingRails = [];
const sweeperSpinners = [];
const miniMapWalls = [];
const cameraOccluders = [];
const cameraOcclusionRaycaster = new THREE.Raycaster();
const huntSpawnPoints = [];
const healingPools = [];
const christmasReindeers = [];
const lobbyFlyingSaucers = [];
const lobbyAliens = [];
const runnerObstacles = [];
const runnerCoins = [];
const bomberEnemies = [];
const bomberBombs = [];
const bomberBlocks = [];
const bomberEffects = [];
const bomberItems = [];
const bomberHealthBars = [];
const bomberDamagePopups = [];
const bomberDeaths = [];
const bomberSpawnFades = [];
const bomberUpgrade = { blastRange: 2, moveSpeed: 9.6, shieldHits: 0, bombCapacity: 2, damageBonus: 0 };
const BOMBER_PLAYER_HALF = 1.92;
const BOMBER_BLAST_DAMAGE = 36;
const BOMBER_BOSS_AOE_RADIUS = 14.8;
const BOMBER_PLAYER_RENDER_OFFSET_Z = 0.18;
let bomberShieldAura = null;
let bomberPlayerHealthBar = null;
let bomberPlayerFootprint = null;
let bomberPlayerFlashTimer = 0;
let bomberPlayerDeathAnimation = null;
let bomberGameOverModalTimer = 0;
let bomberIntroElapsed = 1;
let bomberIntroActive = false;
const bomberHardCells = new Set();
const bomberWaterCells = new Set();
const bomberSoftByCell = new Map();
const bomberWaterWaves = [];
const BOMBER_GRID_SIZE = 13;
const BOMBER_TILE = 4;
const BOMBER_ORIGIN = -24;
// Ma trận 11×11 bên trong; viền nước được tạo riêng.
// 0 = đường đi, 1 = tường đá chặn vụ nổ, 2 = nước chặn di chuyển nhưng không chặn vụ nổ.
// Hàng từ bắc xuống nam, cột từ tây sang đông. Có thể dùng cả 1 và 2 trong cùng map.
const BOMBER_MAP_1 = [
    '00000000000',
    '01010101010',
    '00000000000',
    '01010101010',
    '00000000000',
    '01010101010',
    '00000000000',
    '01010101010',
    '00000000000',
    '00010101010',
    '00000000000'
];
const BOMBER_MAP_2 = [
    '00000000000',
    '02020202020',
    '00000000000',
    '02020202020',
    '00000000000',
    '02020202020',
    '00000000000',
    '02020202020',
    '00000000000',
    '00020202020',
    '00000000000'
];
function bomberStageDuration() {
    return 120 + (Math.max(1, state.bomberMapLevel) - 1) * 60;
}
function validateWallGrid(grid, rows, columns, name, allowed = '01') {
    if (!Array.isArray(grid) || grid.length !== rows ||
        grid.some(row => typeof row !== 'string' || row.length !== columns || [...row].some(cell => !allowed.includes(cell)))) {
        throw new Error(`${name}: expected ${rows} rows of ${columns} cells containing only ${[...allowed].join(', ')}`);
    }
}
const bomberWaterCanvas = document.createElement('canvas');
bomberWaterCanvas.width = 256;
bomberWaterCanvas.height = 128;
const bomberWaterContext = bomberWaterCanvas.getContext('2d');
const waterGradient = bomberWaterContext.createLinearGradient(0, 0, 0, 128);
waterGradient.addColorStop(0, '#0b536a');
waterGradient.addColorStop(0.5, '#0b7188');
waterGradient.addColorStop(1, '#084b66');
bomberWaterContext.fillStyle = waterGradient;
bomberWaterContext.fillRect(0, 0, 256, 128);
bomberWaterContext.lineWidth = 2;
for (let row = 0; row < 8; row++) {
    bomberWaterContext.beginPath();
    for (let x = 0; x <= 256; x += 4) {
        const y = row * 16 + 8 + Math.sin((x / 256) * Math.PI * 8 + row * 0.65) * 4;
        if (x === 0) bomberWaterContext.moveTo(x, y);
        else bomberWaterContext.lineTo(x, y);
    }
    bomberWaterContext.strokeStyle = row % 2 === 0 ? 'rgba(165, 243, 252, 0.34)' : 'rgba(34, 211, 238, 0.22)';
    bomberWaterContext.stroke();
}
const bomberWaterTexture = new THREE.CanvasTexture(bomberWaterCanvas);
bomberWaterTexture.colorSpace = THREE.SRGBColorSpace;
bomberWaterTexture.wrapS = THREE.RepeatWrapping;
bomberWaterTexture.wrapT = THREE.RepeatWrapping;
bomberWaterTexture.repeat.set(5, 1.4);
const bomberWaterVerticalTexture = bomberWaterTexture.clone();
bomberWaterVerticalTexture.repeat.set(0.4, 11);
const bomberWaterHorizontalMaterial = new THREE.MeshStandardMaterial({
    map: bomberWaterTexture,
    color: 0xc3f6ff,
    emissive: 0x064e63,
    emissiveIntensity: 0.18,
    roughness: 0.24,
    metalness: 0.12
});
const bomberWaterVerticalMaterial = new THREE.MeshStandardMaterial({
    map: bomberWaterVerticalTexture,
    color: 0xc3f6ff,
    emissive: 0x064e63,
    emissiveIntensity: 0.18,
    roughness: 0.24,
    metalness: 0.12
});
const bomberWaterHorizontalGeometry = new THREE.PlaneGeometry(52, 4);
const bomberWaterVerticalGeometry = new THREE.PlaneGeometry(4, 44);
const bomberWaterCellGeometry = new THREE.PlaneGeometry(3.88, 3.88);
const bomberStoneCanvas = document.createElement('canvas');
bomberStoneCanvas.width = 128;
bomberStoneCanvas.height = 128;
const bomberStoneContext = bomberStoneCanvas.getContext('2d');
bomberStoneContext.fillStyle = '#727e8b';
bomberStoneContext.fillRect(0, 0, 128, 128);
bomberStoneContext.lineWidth = 3;
bomberStoneContext.strokeStyle = '#4b5662';
for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
        const offsetX = row % 2 ? 16 : 0;
        const x = col * 40 + offsetX;
        const y = row * 34;
        bomberStoneContext.beginPath();
        bomberStoneContext.moveTo(x, y);
        bomberStoneContext.lineTo(x + 34, y + 3);
        bomberStoneContext.lineTo(x + 38, y + 17);
        bomberStoneContext.lineTo(x + 31, y + 33);
        bomberStoneContext.stroke();
    }
}
bomberStoneContext.lineWidth = 1;
bomberStoneContext.strokeStyle = 'rgba(219, 228, 236, 0.42)';
bomberStoneContext.beginPath();
bomberStoneContext.moveTo(12, 24);
bomberStoneContext.lineTo(24, 30);
bomberStoneContext.lineTo(20, 42);
bomberStoneContext.moveTo(78, 71);
bomberStoneContext.lineTo(91, 77);
bomberStoneContext.lineTo(86, 89);
bomberStoneContext.moveTo(44, 104);
bomberStoneContext.lineTo(57, 110);
bomberStoneContext.lineTo(53, 121);
bomberStoneContext.stroke();
const bomberStoneTexture = new THREE.CanvasTexture(bomberStoneCanvas);
bomberStoneTexture.colorSpace = THREE.SRGBColorSpace;
const bomberStoneWallMaterial = new THREE.MeshStandardMaterial({ map: bomberStoneTexture, roughness: 0.94, metalness: 0.04 });
const bomberStoneCapMaterial = new THREE.MeshStandardMaterial({ map: bomberStoneTexture, color: 0xaab4bd, roughness: 0.9, metalness: 0.03 });
let bomberBoss = null;
let bomberBossExtra = null;
let bomberNextStageTimer = 0;
let runnerNextSpawnX = 0;
const runnerPits = [];
let runnerTouch = null;

const MAP_BOUNDS = { halfSize: 50 };

function clearWorld() {
    disposeSurvivorWorld();
    bomberHealthBars.forEach(bar => disposeBomberOverlay(bar.group));
    bomberHealthBars.length = 0;
    bomberPlayerHealthBar = null;
    if (bomberPlayerFootprint) {
        disposeBomberOverlay(bomberPlayerFootprint);
        bomberPlayerFootprint = null;
    }
    bomberDamagePopups.forEach(popup => disposeBomberOverlay(popup.sprite));
    bomberDamagePopups.length = 0;
    bomberBombs.forEach(bomb => {
        disposeBomberBombWarning(bomb);
        disposeBomberOverlay(bomb.group);
    });
    bomberDeaths.forEach(death => disposeBomberEntityVisuals(death.entity));
    bomberDeaths.length = 0;
    bomberSpawnFades.forEach(restoreBomberSpawnFade);
    bomberSpawnFades.length = 0;
    bomberIntroElapsed = 1;
    bomberIntroActive = false;
    restoreBomberPlayerDeathAnimation();
    bomberPlayerFlashTimer = 0;
    bomberGameOverModalTimer = 0;
    bomberEffects.forEach(effect => {
        worldGroup.remove(effect.mesh);
        effect.mesh.geometry.dispose();
        effect.mesh.material.dispose();
    });
    bomberEffects.length = 0;
    bomberWaterWaves.forEach(wave => {
        wave.line.geometry.dispose();
        wave.line.material.dispose();
    });
    bomberWaterWaves.length = 0;
    while (worldGroup.children.length > 0) {
        worldGroup.remove(worldGroup.children[0]);
    }
    colliders.length = 0;
    platformMeshes.length = 0;
    stars.length = 0;
    targets.length = 0;
    rollingRails.length = 0;
    sweeperSpinners.length = 0;
    miniMapWalls.length = 0;
    cameraOccluders.length = 0;
    huntSpawnPoints.length = 0;
    healingPools.length = 0;
    christmasReindeers.length = 0;
    lobbyFlyingSaucers.length = 0;
    lobbyAliens.length = 0;
    runnerObstacles.length = 0;
    runnerCoins.length = 0;
    bomberEnemies.length = 0;
    bomberBombs.length = 0;
    bomberBlocks.length = 0;
    bomberItems.forEach(item => item.group.traverse(child => {
        if (child.isSprite && child.material && child.material.map) child.material.map.dispose();
        if (child.material) child.material.dispose();
        if (child.geometry) child.geometry.dispose();
    }));
    bomberItems.length = 0;
    bomberHardCells.clear();
    bomberWaterCells.clear();
    bomberSoftByCell.clear();
    bomberBoss = null;
    bomberBossExtra = null;
    bomberNextStageTimer = 0;
    runnerNextSpawnX = 0;
    runnerPits.length = 0;

    bullets.forEach(b => scene.remove(b.mesh));
    bullets.length = 0;
    shampooBombs.forEach(b => scene.remove(b.mesh));
    shampooBombs.length = 0;
    lightningBolts.forEach(l => {
        scene.remove(l.group);
        disposeBomberOverlay(l.group);
    });
    lightningBolts.length = 0;
    shockwaves.forEach(s => scene.remove(s.mesh));
    shockwaves.length = 0;
}

function addPlatformBlock(x, y, z, w, h, d, colorHex, withStuds = true, stepNumber = 0, recordMiniMapWall = false) {
    const geo = withStuds
        ? new THREE.BoxGeometry(w, h, d)
        : new RoundedBoxGeometry(w, h, d, 3, 0.14);

    let mat;
    if (withStuds) {
        const tex = createRobloxStudTexture(
            '#' + colorHex.toString(16).padStart(6, '0'),
            'rgba(255,255,255,0.2)',
            Math.max(1, Math.round(w / 2.2)),
            Math.max(1, Math.round(d / 2.2))
        );
        mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48, metalness: 0.08 });
    } else {
        mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.12 });
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
    platformMeshes.push(mesh);

    colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        stepNumber,
        cameraOccluder: recordMiniMapWall ? mesh : null
    });

    if (recordMiniMapWall) {
        miniMapWalls.push({ x, z, w, d, color: '#' + colorHex.toString(16).padStart(6, '0') });
        cameraOccluders.push(mesh);
    }

    return mesh;
}

function updateCameraOcclusion(targetFocus) {
    if ((state.gameMode !== 'hunt' && state.gameMode !== 'bomber') || state.screen !== 'playing') return;

    const direction = targetFocus.clone().sub(camera.position);
    const distance = direction.length();
    if (distance === 0) return;

    cameraOcclusionRaycaster.set(camera.position, direction.normalize());
    cameraOcclusionRaycaster.far = distance;
    const blockedWalls = new Set(
        cameraOcclusionRaycaster.intersectObjects(cameraOccluders, false).map(hit => hit.object)
    );

    cameraOccluders.forEach(mesh => {
        const shouldFade = blockedWalls.has(mesh);
        if (mesh.userData.cameraOcclusionFaded === shouldFade) return;

        const material = mesh.material;
        if (shouldFade) {
            mesh.userData.cameraOcclusionState = {
                transparent: material.transparent,
                opacity: material.opacity,
                depthWrite: material.depthWrite
            };
            material.transparent = true;
            material.opacity = 0.2;
            material.depthWrite = false;
        } else {
            const original = mesh.userData.cameraOcclusionState;
            if (original) {
                material.transparent = original.transparent;
                material.opacity = original.opacity;
                material.depthWrite = original.depthWrite;
                delete mesh.userData.cameraOcclusionState;
            }
        }
        material.needsUpdate = true;
        mesh.userData.cameraOcclusionFaded = shouldFade;
    });
}

// Healing Water Pool Builder for Climb Mode Maps (+5 HP/s when standing inside)
function addHealingWaterPool(x, z, w = 11, d = 11) {
    const poolGroup = new THREE.Group();
    poolGroup.position.set(x, 0, z);

    // Stone/Tile Rim Borders (walkable low curb so player can easily walk into the pool)
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.15 });
    const rimThick = 0.7;
    const rimH = 0.36;

    const topRim = new THREE.Mesh(new THREE.BoxGeometry(w + rimThick * 2, rimH, rimThick), rimMat);
    topRim.position.set(0, rimH / 2, -d / 2 - rimThick / 2);
    poolGroup.add(topRim);

    const botRim = new THREE.Mesh(new THREE.BoxGeometry(w + rimThick * 2, rimH, rimThick), rimMat);
    botRim.position.set(0, rimH / 2, d / 2 + rimThick / 2);
    poolGroup.add(botRim);

    const leftRim = new THREE.Mesh(new THREE.BoxGeometry(rimThick, rimH, d), rimMat);
    leftRim.position.set(-w / 2 - rimThick / 2, rimH / 2, 0);
    poolGroup.add(leftRim);

    const rightRim = new THREE.Mesh(new THREE.BoxGeometry(rimThick, rimH, d), rimMat);
    rightRim.position.set(w / 2 + rimThick / 2, rimH / 2, 0);
    poolGroup.add(rightRim);

    // Glowing Turquoise Pool Floor & Animated Translucent Water Surface
    const basinMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshBasicMaterial({ color: 0x0d9488 })
    );
    basinMesh.rotation.x = -Math.PI / 2;
    basinMesh.position.y = 0.03;
    poolGroup.add(basinMesh);

    const waterMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.48,
        transparent: true,
        opacity: 0.72,
        roughness: 0.1,
        metalness: 0.25
    });
    const waterSurface = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), waterMat);
    waterSurface.position.y = 0.16;
    poolGroup.add(waterSurface);

    // Healing Cross / Ripple Ring in Center
    const rippleRing = new THREE.Mesh(
        new THREE.RingGeometry(1.4, 1.85, 32),
        new THREE.MeshBasicMaterial({ color: 0xa7f3d0, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.y = 0.32;
    poolGroup.add(rippleRing);

    // Floating Signboard beside the Water Pool
    const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 3.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
    );
    post.position.set(0, 1.6, -d / 2 - 1.1);
    poolGroup.add(post);

    const signBoard = new THREE.Mesh(
        new RoundedBoxGeometry(3.2, 1.6, 0.18, 2, 0.04),
        new THREE.MeshStandardMaterial({ map: poolSignTex, roughness: 0.3 })
    );
    signBoard.position.set(0, 3.1, -d / 2 - 1.1);
    poolGroup.add(signBoard);

    worldGroup.add(poolGroup);

    healingPools.push({
        x,
        z,
        w,
        d,
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        waterSurface,
        rippleRing
    });
}

// Obstacle A: Moving / Rolling Rail Track Platform (Đường ray lăn)
function addRollingRailPlatform(x, y, z, w, h, d, axis, range, speed, phase = 0, stepNumber = 0, slopeAngle = 0) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    if (axis === 'x') group.rotation.z = slopeAngle;
    else group.rotation.x = slopeAngle;

    const railLength = range * 2 + (axis === 'x' ? w : d);
    const trackGeo = axis === 'x'
        ? new THREE.BoxGeometry(railLength, 0.18, 0.32)
        : new THREE.BoxGeometry(0.32, 0.18, railLength);
    const trackMesh = new THREE.Mesh(
        trackGeo,
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 })
    );
    trackMesh.position.set(x, y - h / 2 - 0.12, z);
    worldGroup.add(trackMesh);

    const deckMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.25,
        roughness: 0.3
    });
    const deckMesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.1), deckMat);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    group.add(deckMesh);

    const rollerGeo = new THREE.CylinderGeometry(0.22, 0.22, axis === 'x' ? d + 0.15 : w + 0.15, 14);
    if (axis === 'x') rollerGeo.rotateX(Math.PI / 2);
    else rollerGeo.rotateZ(Math.PI / 2);
    const rollerMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.2 });

    const rollers = [];
    [-0.35, 0.35].forEach(offset => {
        const rMesh = new THREE.Mesh(rollerGeo, rollerMat);
        if (axis === 'x') rMesh.position.set(offset * w, -h / 2, 0);
        else rMesh.position.set(0, -h / 2, offset * d);
        group.add(rMesh);
        rollers.push(rMesh);
    });

    worldGroup.add(group);
    platformMeshes.push(deckMesh);

    const box = {
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        stepNumber,
        deltaX: 0,
        deltaZ: 0,
        slopeAngle,
        slopeAxis: axis,
        slideDirX: slopeAngle === 0 ? 0 : axis === 'x' ? (slopeAngle > 0 ? -1 : 1) : 0,
        slideDirZ: slopeAngle === 0 ? 0 : axis === 'z' ? (slopeAngle > 0 ? 1 : -1) : 0,
        slideSpeed: slopeAngle === 0 ? 0 : 0.35
    };
    colliders.push(box);

    rollingRails.push({
        group,
        rollers,
        box,
        baseX: x,
        baseY: y,
        baseZ: z,
        w,
        h,
        d,
        axis,
        range,
        speed,
        phase,
        slopeAngle
    });
}

// Obstacle B: 4-Blade Rotating Sweeper Spinner (Vòng quay có 4 thanh đẩy)
function addFourBladeSweeper(x, y, z, bladeLength = 4.6, rotSpeed = 1.65, bladeCount = 4) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.65, 1.5, 20),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
    );
    hub.castShadow = true;
    pivot.add(hub);

    const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.58, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.45 })
    );
    cap.position.y = 0.85;
    pivot.add(cap);

    const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0x9f1239,
        emissiveIntensity: 0.35,
        roughness: 0.25
    });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    for (let b = 0; b < bladeCount; b++) {
        const armHolder = new THREE.Group();
        armHolder.rotation.y = (b * Math.PI * 2) / bladeCount;

        const blade = new THREE.Mesh(
            new RoundedBoxGeometry(bladeLength, 0.44, 0.44, 2, 0.08),
            bladeMat
        );
        blade.position.set(bladeLength / 2 + 0.35, 0.2, 0);
        blade.castShadow = true;
        armHolder.add(blade);

        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.48), stripeMat);
        tip.position.set(bladeLength + 0.2, 0.2, 0);
        armHolder.add(tip);

        pivot.add(armHolder);
    }

    worldGroup.add(pivot);
    sweeperSpinners.push({
        pivot,
        pos: new THREE.Vector3(x, y, z),
        bladeLength: bladeLength + 0.35,
        rotSpeed,
        bladeCount,
        angle: Math.random() * Math.PI * 2,
        hitCooldown: 0
    });
}

function spawnCollectibleGem(x, y, z) {
    const gemGeo = new THREE.OctahedronGeometry(0.7, 0);
    const gemMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
        roughness: 0.12,
        metalness: 0.8
    });
    const mesh = new THREE.Mesh(gemGeo, gemMat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    worldGroup.add(mesh);

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.05, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ring.rotation.x = Math.PI / 2;
    mesh.add(ring);

    stars.push({ mesh, baseY: y, collected: false });
}

function addChristmasTree(x, z, scale = 1) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.55, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.95 })
    );
    trunk.position.y = 1.1;
    tree.add(trunk);

    const pineMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 });
    [
        { radius: 2.6, height: 3.8, y: 2.8 },
        { radius: 2.0, height: 3.5, y: 4.7 },
        { radius: 1.35, height: 3.0, y: 6.4 }
    ].forEach(layer => {
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(layer.radius, layer.height, 9), pineMat);
        foliage.position.y = layer.y;
        tree.add(foliage);
    });

    const lightColors = [0xef4444, 0xfacc15, 0x38bdf8, 0xf472b6];
    for (let i = 0; i < 10; i++) {
        const angle = i * 2.4;
        const y = 2.2 + i * 0.48;
        const radius = Math.max(0.35, 2.25 - i * 0.18);
        const light = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 8, 6),
            new THREE.MeshBasicMaterial({ color: lightColors[i % lightColors.length] })
        );
        light.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        tree.add(light);
    }

    const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.55 })
    );
    star.position.y = 8.15;
    tree.add(star);
    tree.scale.setScalar(scale);
    tree.position.set(x, 0, z);
    worldGroup.add(tree);
}

function addSnowPatch(x, z, radius, aspect = 0.72) {
    const patch = new THREE.Mesh(
        new THREE.CircleGeometry(1, 24),
        new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            emissive: 0x7dd3fc,
            emissiveIntensity: 0.08,
            roughness: 1,
            transparent: true,
            opacity: 0.88,
            depthWrite: false
        })
    );
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0.035, z);
    patch.scale.set(radius, radius * aspect, 1);
    worldGroup.add(patch);
}

function buildChristmasMapDecorations(mapId) {
    const map1Trees = [
        [-40, -40, 1.05], [-25, -43, 0.9], [40, -40, 1.1], [43, -5, 1.0],
        [40, 39, 1.1], [-40, 39, 1.05], [-43, 2, 0.95], [-26, 42, 0.9]
    ];
    const map2Trees = [
        [-43, -44, 1.05], [-25, -45, 0.9], [44, -42, 1.1], [45, 0, 0.95],
        [42, 43, 1.05], [-42, 42, 1.05], [-45, 0, 0.95], [-26, 45, 0.9]
    ];
    const map1Snow = [[-32, -31, 7], [31, -30, 8], [35, 22, 7], [-36, 20, 8], [24, 40, 6]];
    const map2Snow = [[-34, -34, 8], [34, -34, 7], [35, 30, 8], [-35, 32, 7], [0, -43, 6]];
    const trees = mapId === 'map1' ? map1Trees : map2Trees;
    const patches = mapId === 'map1' ? map1Snow : map2Snow;

    trees.forEach(([x, z, scale]) => addChristmasTree(x, z, scale));
    patches.forEach(([x, z, radius]) => addSnowPatch(x, z, radius));

    const reindeerSpawns = mapId === 'map1'
        ? [[-31, -28, 4], [32, 30, 5]]
        : [[-34, -31, 5], [35, 31, 4]];
    reindeerSpawns.forEach(([x, z, patrolRadius], index) => {
        const reindeer = createReindeerModel();
        reindeer.scale.setScalar(2.15);
        reindeer.position.set(x, 0, z);
        worldGroup.add(reindeer);
        christmasReindeers.push({
            group: reindeer,
            originX: x,
            originZ: z,
            patrolRadius,
            speed: 0.18,
            phase: index * Math.PI
        });
    });
}

function addClimbDifficultyExtension(mapId, baseStep, topY) {
    const extraSteps = (Math.max(1, state.climbLevel) - 1) * 4;
    const colors = mapId === 'map1'
        ? [0x06b6d4, 0x3b82f6, 0x8b5cf6, 0x10b981]
        : [0x6366f1, 0xec4899, 0x06b6d4, 0xf59e0b];
    const phase = mapId === 'map2' ? Math.PI / 6 : 0;
    const platformSpacingRadius = 9.5;
    const platformSize = 5.2;

    for (let i = 0; i < extraSteps; i++) {
        const angle = phase + i * Math.PI / 3;
        const x = Math.cos(angle) * platformSpacingRadius;
        const z = Math.sin(angle) * platformSpacingRadius;
        const y = topY + (i + 1) * 1.85;
        const step = baseStep + i + 1;
        if (i % 2 === 0) {
            const axis = i % 4 === 0 ? 'x' : 'z';
            addRollingRailPlatform(
                x, y, z, platformSize, 1.1, platformSize, axis, 2.5,
                mapId === 'map2' ? 1.5 : 1.2,
                i * 0.8,
                step,
                mapId === 'map2' ? Math.PI / 12 : 0
            );
        } else {
            const sweeperPadSize = 7.5;
            addPlatformBlock(x, y, z, sweeperPadSize, 1.2, sweeperPadSize, colors[i % colors.length], true, step);
            addFourBladeSweeper(x, y + 0.6, z, 3.4, mapId === 'map2' ? 1.25 : 0.9, 3);
        }
        spawnCollectibleGem(x, y + 1.85, z);
    }
}

function createLobbySaucer() {
    const saucer = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.22 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 });
    const domeMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x0891b2,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.78,
        roughness: 0.16
    });
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.45, 0.52, 24), hullMat);
    saucer.add(hull);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.12, 10, 32), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.05;
    saucer.add(rim);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 12), domeMat);
    dome.scale.set(1, 0.62, 1);
    dome.position.y = 0.48;
    saucer.add(dome);

    const lights = [];
    for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const light = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 8, 6),
            new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf472b6 : 0x67e8f9 })
        );
        light.position.set(Math.cos(angle) * 2.05, -0.08, Math.sin(angle) * 2.05);
        saucer.add(light);
        lights.push(light);
    }

    const beamMaterial = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.25, 4.2, 20, 1, true), beamMaterial);
    beam.position.y = -2.35;
    saucer.add(beam);

    saucer.position.set(-5.3, 4.0, -7.0);
    saucer.scale.setScalar(0.95);
    worldGroup.add(saucer);
    lobbyFlyingSaucers.push({ group: saucer, baseY: 4.0, beamMaterial, lights, phase: Math.random() * Math.PI * 2 });
}

function createLobbyAlien() {
    const alien = new THREE.Group();
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.5, metalness: 0.12 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x052e2b, roughness: 0.25, metalness: 0.2 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });

    const body = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.15, 0.72, 4, 0.22), greenMat);
    body.position.y = 0.9;
    alien.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.88, 18, 14), greenMat);
    head.scale.set(0.9, 1.08, 0.72);
    head.position.set(0, 2.05, 0);
    alien.add(head);

    [-1, 1].forEach(side => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), eyeMat);
        eye.scale.set(0.72, 1.35, 0.48);
        eye.position.set(side * 0.32, 2.12, 0.58);
        alien.add(eye);
        const arm = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.85, 0.24, 3, 0.07), greenMat);
        arm.position.set(side * 0.62, 1.0, 0);
        arm.rotation.z = side * -0.22;
        alien.add(arm);
    });

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.55, 8), darkMat);
    antenna.position.set(0, 2.92, 0);
    alien.add(antenna);
    const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), glowMat);
    antennaTip.position.set(0, 3.24, 0);
    alien.add(antennaTip);

    const footLeft = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.2, 0.52, 3, 0.08), darkMat);
    footLeft.position.set(-0.25, 0.1, 0.02);
    alien.add(footLeft);
    const footRight = footLeft.clone();
    footRight.position.x = 0.25;
    alien.add(footRight);

    alien.position.set(4.8, 0, -7.5);
    alien.scale.setScalar(0.92);
    worldGroup.add(alien);
    lobbyAliens.push({ group: alien, baseY: 0, phase: 1.2, head });
}

function addLobbyGift(x, z, size, color) {
    const gift = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.12 });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.3 });
    const box = new THREE.Mesh(new RoundedBoxGeometry(size, size * 0.72, size * 0.78, 3, 0.1), boxMat);
    box.position.y = size * 0.36;
    gift.add(box);
    const lid = new THREE.Mesh(new RoundedBoxGeometry(size * 1.08, size * 0.16, size * 0.84, 3, 0.06), boxMat);
    lid.position.y = size * 0.78;
    gift.add(lid);
    const ribbon = new THREE.Mesh(new RoundedBoxGeometry(size * 0.14, size * 0.9, size * 0.86, 2, 0.04), ribbonMat);
    ribbon.position.y = size * 0.42;
    gift.add(ribbon);
    [-1, 1].forEach(side => {
        const bow = new THREE.Mesh(new THREE.TorusGeometry(size * 0.18, size * 0.06, 6, 12), ribbonMat);
        bow.position.set(side * size * 0.15, size * 0.94, 0);
        bow.rotation.y = side * 0.5;
        gift.add(bow);
    });
    gift.position.set(x, 0, z);
    worldGroup.add(gift);
}

function addLobbyStocking(x, z, color) {
    const stocking = new THREE.Group();
    const clothMat = new THREE.MeshStandardMaterial({ color, roughness: 0.82 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.32 });
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.84, 0.24, 4, 0.1), clothMat);
    leg.position.y = 0.75;
    stocking.add(leg);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.3, 0.25, 4, 0.12), clothMat);
    foot.position.set(0.12, 0.34, 0);
    stocking.add(foot);
    const cuff = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.2, 0.3, 3, 0.06), cuffMat);
    cuff.position.y = 1.2;
    stocking.add(cuff);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12, Math.PI), goldMat);
    loop.position.set(-0.12, 1.38, 0);
    loop.rotation.z = Math.PI;
    stocking.add(loop);
    stocking.position.set(x, 0, z);
    worldGroup.add(stocking);
}

function addLobbyCandyCane(x, z, scale = 1) {
    const candyCane = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.8, 0),
        new THREE.Vector3(0, 1.75, 0),
        new THREE.Vector3(0.08, 2.35, 0),
        new THREE.Vector3(0.48, 2.58, 0),
        new THREE.Vector3(0.9, 2.3, 0)
    ]);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });
    candyCane.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.16, 10, false), whiteMat));
    [0.42, 0.82, 1.22, 1.62].forEach(y => {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 6, 14), redMat);
        stripe.rotation.x = Math.PI / 2;
        stripe.position.set(0, y, 0);
        candyCane.add(stripe);
    });
    candyCane.scale.setScalar(scale);
    candyCane.position.set(x, 0, z);
    worldGroup.add(candyCane);
}

function buildLobbyThemeDecorations() {
    if (state.backgroundTheme === 'noel') {
        addChristmasTree(-5.2, -8.0, 0.72);
        addChristmasTree(-9.0, -10.0, 0.48);
        const lobbyReindeer = createReindeerModel();
        lobbyReindeer.scale.setScalar(1.45);
        lobbyReindeer.rotation.y = -Math.PI / 2;
        lobbyReindeer.position.set(5.2, 0, -8.5);
        worldGroup.add(lobbyReindeer);
        christmasReindeers.push({
            group: lobbyReindeer,
            originX: 5.2,
            originZ: -8.5,
            patrolRadius: 1.3,
            speed: 0.22,
            phase: 0
        });
        addLobbyGift(-2.2, -8.2, 1.05, 0xdc2626);
        addLobbyGift(-0.7, -9.0, 0.78, 0x15803d);
        addLobbyGift(2.0, -8.7, 0.9, 0x2563eb);
        addLobbyCandyCane(3.6, -8.4, 0.9);
        addLobbyStocking(-3.8, -8.1, 0xb91c1c);
        addLobbyStocking(0.7, -10.0, 0x166534);
    } else {
        createLobbySaucer();
        createLobbyAlien();
    }
}

// Main Menu 3D Showcase Podium
function buildMenuShowcaseWorld() {
    clearWorld();
    MAP_BOUNDS.halfSize = 35;

    const floorTex = createRobloxStudTexture('#1e293b', 'rgba(56, 189, 248, 0.22)', 24, 24);
    const floor = new THREE.Mesh(
        new THREE.BoxGeometry(70, 2, 70),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 })
    );
    floor.position.set(0, -1, 0);
    floor.receiveShadow = true;
    worldGroup.add(floor);

    const podium = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.8, 0.5, 36),
        new THREE.MeshStandardMaterial({ color: 0x90ee90, metalness: 0.1, roughness: 0.45 })
    );
    podium.position.set(0, 0.25, 0);
    podium.receiveShadow = true;
    worldGroup.add(podium);

    const neonRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.35, 0.08, 12, 48),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    neonRing.rotation.x = Math.PI / 2;
    neonRing.position.set(0, 0.52, 0);
    worldGroup.add(neonRing);

    buildLobbyThemeDecorations();

    state.pos.set(0, 0.5, 0);
    state.vel.set(0, 0, 0);
    player.root.position.copy(state.pos);
    player.root.rotation.y = state.menuTurntableYaw;
}
