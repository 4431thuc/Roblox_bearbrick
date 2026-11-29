'use strict';
// Chế độ Leo thang (climb): buildClimbMap1 / buildClimbMap2.

// Mode 1 - Map 1: Rainbow Sky Tower (18 Steps, Water Pool +5 HP/s, Rolling Rails, 4-Blade Sweepers, 12 Gems)
function buildClimbMap1() {
    clearWorld();
    MAP_BOUNDS.halfSize = 48;

    const grassTex = createGrassStudTexture(48, 48);
    const ground = new THREE.Mesh(
        new THREE.BoxGeometry(96, 2, 96),
        new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.68 })
    );
    ground.position.set(0, -1, 0);
    ground.receiveShadow = true;
    worldGroup.add(ground);
    colliders.push({ minX: -48, maxX: 48, minY: -2, maxY: 0, minZ: -48, maxZ: 48, stepNumber: 0 });

    // Spawn Pad & Healing Water Pool (+5 HP/s)
    addPlatformBlock(0, 0.2, 34, 8, 0.4, 8, 0x475569, true, 0);
    addHealingWaterPool(-15, 32, 11, 11);

    const palette = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x06b6d4, 0x3b82f6, 0xa855f7];

    const steps = [
        { x: 0, y: 1.5, z: 24, w: 6, d: 5, step: 1, gem: true },
        { x: 0, y: 3.2, z: 15, w: 6, d: 5, step: 2, rail: { axis: 'x', range: 4.5, speed: 1.8 } },
        { x: 8, y: 5.0, z: 8, w: 6.5, d: 6.5, step: 3, sweeper: 3.6, gem: true },
        { x: 16, y: 6.8, z: 0, w: 5.5, d: 5.5, step: 4 },
        { x: 16, y: 8.6, z: -10, w: 5.5, d: 5.5, step: 5, rail: { axis: 'z', range: 4.0, speed: 2.0 }, gem: true },
        { x: 8, y: 10.5, z: -18, w: 7, d: 7, step: 6, sweeper: 4.0 },
        { x: -2, y: 12.4, z: -20, w: 5.5, d: 5.5, step: 7, gem: true },
        { x: -12, y: 14.3, z: -16, w: 5.5, d: 5.5, step: 8, rail: { axis: 'x', range: 4.5, speed: 2.1 } },
        { x: -18, y: 16.2, z: -6, w: 7, d: 7, step: 9, sweeper: 4.1, gem: true },
        { x: -16, y: 18.2, z: 5, w: 5.5, d: 5.5, step: 10 },
        { x: -8, y: 20.2, z: 12, w: 5.5, d: 5.5, step: 11, rail: { axis: 'z', range: 4.0, speed: 2.2 }, gem: true },
        { x: 2, y: 22.2, z: 14, w: 7.5, d: 7.5, step: 12, sweeper: 4.4, gem: true },
        { x: 11, y: 24.3, z: 8, w: 5.5, d: 5.5, step: 13 },
        { x: 13, y: 26.4, z: -3, w: 5.5, d: 5.5, step: 14, rail: { axis: 'x', range: 4.2, speed: 2.3 }, gem: true },
        { x: 6, y: 28.5, z: -11, w: 7.5, d: 7.5, step: 15, sweeper: 4.4, gem: true },
        { x: -4, y: 30.6, z: -11, w: 5.5, d: 5.5, step: 16, gem: true },
        { x: -10, y: 32.7, z: -3, w: 5.5, d: 5.5, step: 17, rail: { axis: 'z', range: 3.8, speed: 2.4 }, gem: true },
        { x: 0, y: 35.0, z: 0, w: 10, d: 10, step: 18, gem: true }
    ];

    let sweeperIndex = 0;
    steps.forEach((s, idx) => {
        const col = palette[idx % palette.length];
        if (s.rail) {
            addRollingRailPlatform(s.x, s.y, s.z, s.w, 1.1, s.d, s.rail.axis, s.rail.range, s.rail.speed, idx * 0.7, s.step);
        } else {
            addPlatformBlock(s.x, s.y, s.z, s.w, 1.2, s.d, col, true, s.step);
        }
        if (s.sweeper) {
            const bladeCount = sweeperIndex < 2 ? 2 : sweeperIndex < 4 ? 3 : 4;
            const rotSpeed = (1.7 + (idx % 3) * 0.25) * 0.2;
            addFourBladeSweeper(s.x, s.y + 0.6, s.z, s.sweeper, rotSpeed, bladeCount);
            sweeperIndex++;
        }
        if (s.gem) {
            spawnCollectibleGem(s.x, s.y + 1.85, s.z);
        }
    });
    addClimbDifficultyExtension('map1', 18, 35.0);
    if (state.backgroundTheme === 'noel') buildChristmasMapDecorations('map1');
}

// Mode 1 - Map 2: Space Fortress Citadel (20 Steps, Water Pool +5 HP/s, Dual Sweepers, Fast Rails, 12 Gems)
function buildClimbMap2() {
    clearWorld();
    MAP_BOUNDS.halfSize = 50;

    const spaceFloorTex = createRobloxStudTexture('#1e1b4b', 'rgba(129, 140, 248, 0.28)', 50, 50);
    const ground = new THREE.Mesh(
        new THREE.BoxGeometry(100, 2, 100),
        new THREE.MeshStandardMaterial({ map: spaceFloorTex, roughness: 0.55 })
    );
    ground.position.set(0, -1, 0);
    ground.receiveShadow = true;
    worldGroup.add(ground);
    colliders.push({ minX: -50, maxX: 50, minY: -2, maxY: 0, minZ: -50, maxZ: 50, stepNumber: 0 });

    // Spawn Pad & Healing Energy Water Pool (+5 HP/s)
    addPlatformBlock(0, 0.2, 36, 8, 0.4, 8, 0x312e81, true, 0);
    addHealingWaterPool(15, 34, 11, 11);

    const steps = [
        { x: 0, y: 1.7, z: 26, w: 6, d: 5, step: 1, gem: true },
        { x: -8, y: 3.5, z: 20, w: 5.5, d: 5.5, step: 2, rail: { axis: 'x', range: 5.0, speed: 2.1 } },
        { x: -16, y: 5.4, z: 12, w: 7, d: 7, step: 3, sweeper: 4.0, gem: true },
        { x: -20, y: 7.3, z: 2, w: 5.5, d: 5.5, step: 4 },
        { x: -18, y: 9.2, z: -9, w: 5.5, d: 5.5, step: 5, rail: { axis: 'z', range: 4.5, speed: 2.3 }, gem: true },
        { x: -10, y: 11.2, z: -18, w: 7.5, d: 7.5, step: 6, sweeper: 4.3 },
        { x: 0, y: 13.2, z: -22, w: 5.5, d: 5.5, step: 7, gem: true },
        { x: 11, y: 15.2, z: -20, w: 5.5, d: 5.5, step: 8, rail: { axis: 'x', range: 5.0, speed: 2.4 } },
        { x: 19, y: 17.2, z: -12, w: 7.5, d: 7.5, step: 9, sweeper: 4.3, gem: true },
        { x: 21, y: 19.3, z: -1, w: 5.5, d: 5.5, step: 10 },
        { x: 17, y: 21.4, z: 10, w: 5.5, d: 5.5, step: 11, rail: { axis: 'z', range: 4.5, speed: 2.5 }, gem: true },
        { x: 8, y: 23.5, z: 16, w: 7.5, d: 7.5, step: 12, sweeper: 4.5 },
        { x: -3, y: 25.6, z: 16, w: 5.5, d: 5.5, step: 13, gem: true },
        { x: -12, y: 27.7, z: 9, w: 5.5, d: 5.5, step: 14, rail: { axis: 'x', range: 4.5, speed: 2.6 }, gem: true },
        { x: -14, y: 29.8, z: -2, w: 7.5, d: 7.5, step: 15, sweeper: 4.5 },
        { x: -8, y: 31.9, z: -11, w: 5.5, d: 5.5, step: 16, gem: true },
        { x: 2, y: 34.0, z: -12, w: 5.5, d: 5.5, step: 17, rail: { axis: 'z', range: 4.2, speed: 2.7 }, gem: true },
        { x: 10, y: 36.1, z: -5, w: 7.5, d: 7.5, step: 18, sweeper: 4.6 },
        { x: 7, y: 38.2, z: 5, w: 5.5, d: 5.5, step: 19, gem: true },
        { x: 0, y: 40.5, z: 0, w: 11, d: 11, step: 20, gem: true }
    ];

    const colors = [0x6366f1, 0x8b5cf6, 0xec4899, 0x06b6d4, 0x10b981, 0xf59e0b];
    let map2SweeperIndex = 0;
    steps.forEach((s, idx) => {
        const col = colors[idx % colors.length];
        if (s.rail) {
            addRollingRailPlatform(s.x, s.y, s.z, s.w, 1.1, s.d, s.rail.axis, s.rail.range, s.rail.speed, idx * 0.9, s.step, Math.PI / 12);
        } else {
            addPlatformBlock(s.x, s.y, s.z, s.w, 1.2, s.d, col, true, s.step);
        }
        if (s.sweeper) {
            const bladeCount = map2SweeperIndex < 2 ? 2 : map2SweeperIndex < 4 ? 3 : 4;
            addFourBladeSweeper(s.x, s.y + 0.6, s.z, s.sweeper, -1.9 - (idx % 3) * 0.25, bladeCount);
            map2SweeperIndex++;
        }
        if (s.gem) {
            spawnCollectibleGem(s.x, s.y + 1.85, s.z);
        }
    });
    addClimbDifficultyExtension('map2', 20, 40.5);
    if (state.backgroundTheme === 'noel') buildChristmasMapDecorations('map2');
}
