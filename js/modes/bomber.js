'use strict';
// Chế độ Đặt bom (bomber): ma trận map, quái/Boss, bom, vật phẩm nâng cấp, chiêu Boss, vật lý và hiệu ứng.

// ==========================================
// MODE 4 - BOMBER ADVENTURE (MAP 1, TWO STAGES)
// Tile-grid Bomberman gameplay: destructible crates, cross-shaped bombs,
// chasing monsters and a final boss.
// ==========================================
function disposeBomberOverlay(object) {
    object.traverse(child => {
        if (child.geometry && !child.isSprite) child.geometry.dispose();
        if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(material => material.dispose());
            else {
                if (child.material.map) child.material.map.dispose();
                child.material.dispose();
            }
        }
    });
}

function createBomberHealthBar(ownerGroup, width, offsetY, showDamageTicks = false) {
    const group = new THREE.Group();
    const height = 0.38;
    const background = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({ color: 0x020617, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false })
    );
    const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height * 0.68),
        new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false })
    );
    fill.position.z = 0.025;
    background.renderOrder = 15;
    fill.renderOrder = 16;
    group.add(background, fill);
    let ticks = null;
    if (showDamageTicks) {
        ticks = new THREE.LineSegments(
            new THREE.BufferGeometry(),
            new THREE.LineBasicMaterial({ color: 0x020617, depthTest: false, depthWrite: false, toneMapped: false })
        );
        ticks.position.z = 0.05;
        ticks.renderOrder = 17;
        group.add(ticks);
    }
    worldGroup.add(group);
    const bar = { group, fill, ticks, ownerGroup, width, offsetY, maxHp: 0, tickDamage: 0 };
    bomberHealthBars.push(bar);
    updateBomberHealthBar(bar, ownerGroup === player.root ? state.hp : 1, ownerGroup === player.root ? state.maxHp : 1);
    return bar;
}

function createBomberPlayerFootprint() {
    const group = new THREE.Group();
    const size = 3.72;
    const area = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({
            color: 0xfdba74,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
            depthWrite: false
        })
    );
    area.rotation.x = -Math.PI / 2;
    area.position.y = 0.035;
    group.add(area);

    const outline = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(size, size)),
        new THREE.LineBasicMaterial({ color: 0xffedd5, transparent: true, opacity: 0.9, depthWrite: false })
    );
    outline.rotation.x = -Math.PI / 2;
    outline.position.y = 0.052;
    group.add(outline);
    worldGroup.add(group);
    return group;
}

function updateBomberHealthBar(bar, hp, maxHp) {
    if (!bar) return;
    const pct = maxHp > 0 ? THREE.MathUtils.clamp(hp / maxHp, 0, 1) : 0;
    bar.fill.scale.x = pct;
    bar.fill.position.x = -bar.width * (1 - pct) * 0.5;
    bar.fill.material.color.setHex(pct > 0.5 ? 0x22c55e : pct > 0.25 ? 0xfacc15 : 0xef4444);
    updateBomberHealthBarTicks(bar, maxHp);
}

function updateBomberHealthBarTicks(bar, maxHp) {
    if (!bar.ticks) return;
    const damage = BOMBER_BLAST_DAMAGE + bomberUpgrade.damageBonus;
    if (bar.maxHp === maxHp && bar.tickDamage === damage) return;
    const points = [];
    for (let hp = maxHp - damage; hp > 0; hp -= damage) {
        const x = bar.width * (hp / maxHp - 0.5);
        points.push(new THREE.Vector3(x, -0.19, 0), new THREE.Vector3(x, 0.19, 0));
    }
    bar.ticks.geometry.dispose();
    bar.ticks.geometry = new THREE.BufferGeometry().setFromPoints(points);
    bar.maxHp = maxHp;
    bar.tickDamage = damage;
}

function removeBomberHealthBar(bar) {
    if (!bar) return;
    worldGroup.remove(bar.group);
    const index = bomberHealthBars.indexOf(bar);
    if (index >= 0) bomberHealthBars.splice(index, 1);
    if (bomberPlayerHealthBar === bar) bomberPlayerHealthBar = null;
    disposeBomberOverlay(bar.group);
}

function showBomberDamagePopup(position, amount, color = '#fb7185', label = null) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 80;
    const context = canvas.getContext('2d');
    context.font = '900 48px Inter, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.lineJoin = 'round';
    context.lineWidth = 9;
    context.strokeStyle = 'rgba(15, 23, 42, 0.95)';
    context.strokeText(label || `−${Math.ceil(amount)} HP`, 128, 40);
    context.fillStyle = color;
    context.fillText(label || `−${Math.ceil(amount)} HP`, 128, 40);

    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true,
        depthTest: false,
        depthWrite: false
    }));
    sprite.position.copy(position);
    sprite.scale.set(3.2, 1, 1);
    sprite.renderOrder = 20;
    worldGroup.add(sprite);
    bomberDamagePopups.push({ sprite, life: 0.9, duration: 0.9 });
}

function addBomberWaterWave(axis, centerX, centerZ, offset, length, phase) {
    const segmentCount = 96;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((segmentCount + 1) * 3), 3));
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.48,
        depthWrite: false
    }));
    line.frustumCulled = false;
    line.renderOrder = 2;
    worldGroup.add(line);
    bomberWaterWaves.push({ line, axis, centerX, centerZ, offset, length, phase, segmentCount });
}

function addBomberWaterRing() {
    const addStrip = (geometry, material, x, z) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, 0.07, z);
        worldGroup.add(mesh);
    };
    addStrip(bomberWaterHorizontalGeometry, bomberWaterHorizontalMaterial, 0, BOMBER_ORIGIN);
    addStrip(bomberWaterHorizontalGeometry, bomberWaterHorizontalMaterial, 0, -BOMBER_ORIGIN);
    addStrip(bomberWaterVerticalGeometry, bomberWaterVerticalMaterial, BOMBER_ORIGIN, 0);
    addStrip(bomberWaterVerticalGeometry, bomberWaterVerticalMaterial, -BOMBER_ORIGIN, 0);

    for (let i = 0; i < BOMBER_GRID_SIZE; i++) {
        bomberHardCells.add(bomberCellKey(i, 0));
        bomberHardCells.add(bomberCellKey(i, BOMBER_GRID_SIZE - 1));
        if (i > 0 && i < BOMBER_GRID_SIZE - 1) {
            bomberHardCells.add(bomberCellKey(0, i));
            bomberHardCells.add(bomberCellKey(BOMBER_GRID_SIZE - 1, i));
        }
    }

    const waveOffsets = [-1.12, -0.05, 1.02];
    waveOffsets.forEach((offset, index) => {
        addBomberWaterWave('x', 0, BOMBER_ORIGIN, offset, 50, index * 1.8);
        addBomberWaterWave('x', 0, -BOMBER_ORIGIN, offset, 50, index * 1.8 + 0.8);
        addBomberWaterWave('z', BOMBER_ORIGIN, 0, offset, 42, index * 1.8 + 1.4);
        addBomberWaterWave('z', -BOMBER_ORIGIN, 0, offset, 42, index * 1.8 + 2.2);
    });
}

function updateBomberWater(time) {
    const flow = (time * 0.035) % 1;
    bomberWaterTexture.offset.x = flow;
    bomberWaterVerticalTexture.offset.y = flow;

    bomberWaterWaves.forEach(wave => {
        const positions = wave.line.geometry.attributes.position;
        for (let i = 0; i <= wave.segmentCount; i++) {
            const along = (i / wave.segmentCount - 0.5) * wave.length;
            const ripple = Math.sin(along * 0.52 - time * 2.1 + wave.phase) * 0.18;
            const sway = wave.offset + ripple;
            const y = 0.105 + Math.sin(along * 0.68 - time * 2.6 + wave.phase) * 0.018;
            if (wave.axis === 'x') positions.setXYZ(i, wave.centerX + along, y, wave.centerZ + sway);
            else positions.setXYZ(i, wave.centerX + sway, y, wave.centerZ + along);
        }
        positions.needsUpdate = true;
    });
}

function bomberCellKey(col, row) { return `${col},${row}`; }

function bomberCellWorld(col, row) {
    return { x: BOMBER_ORIGIN + col * BOMBER_TILE, z: BOMBER_ORIGIN + row * BOMBER_TILE };
}

function bomberWorldToCell(x, z) {
    return {
        col: THREE.MathUtils.clamp(Math.round((x - BOMBER_ORIGIN) / BOMBER_TILE), 0, BOMBER_GRID_SIZE - 1),
        row: THREE.MathUtils.clamp(Math.round((z - BOMBER_ORIGIN) / BOMBER_TILE), 0, BOMBER_GRID_SIZE - 1)
    };
}

function bomberCellBlocked(col, row) {
    if (col <= 0 || row <= 0 || col >= BOMBER_GRID_SIZE - 1 || row >= BOMBER_GRID_SIZE - 1) return true;
    const key = bomberCellKey(col, row);
    return bomberHardCells.has(key) || bomberWaterCells.has(key) || bomberSoftByCell.has(key);
}

function addBomberWaterCell(col, row) {
    const { x, z } = bomberCellWorld(col, row);
    const water = new THREE.Mesh(bomberWaterCellGeometry, bomberWaterHorizontalMaterial);
    water.rotation.x = -Math.PI / 2;
    water.position.set(x, 0.075, z);
    worldGroup.add(water);
    bomberWaterCells.add(bomberCellKey(col, row));
}

function addBomberHardWall(col, row) {
    const { x, z } = bomberCellWorld(col, row);
    const wallHeight = 1.675;
    const mesh = new THREE.Mesh(
        new RoundedBoxGeometry(3.88, wallHeight, 3.88, 3, 0.12),
        bomberStoneWallMaterial
    );
    mesh.position.set(x, wallHeight * 0.5, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);

    const cap = new THREE.Mesh(
        new THREE.BoxGeometry(3.72, 0.07, 3.72),
        bomberStoneCapMaterial
    );
    cap.position.set(x, wallHeight + 0.035, z);
    cap.receiveShadow = true;
    worldGroup.add(cap);

    const wallHalf = 1.94;
    const collider = { minX: x - wallHalf, maxX: x + wallHalf, minY: 0, maxY: wallHeight, minZ: z - wallHalf, maxZ: z + wallHalf, stepNumber: 0, cameraOccluder: mesh };
    colliders.push(collider);
    cameraOccluders.push(mesh);
    bomberHardCells.add(bomberCellKey(col, row));
    return mesh;
}

function addBomberSoftBlock(col, row, kind = 'wood') {
    const { x, z } = bomberCellWorld(col, row);
    const group = new THREE.Group();
    let colliderHalf = 1.02;
    let maxY = 2.75;

    if (kind === 'barrel') {
        const barrelMat = new THREE.MeshStandardMaterial({ color: 0x27657a, roughness: 0.42, metalness: 0.48 });
        const bandMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.82 });
        const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x263746, roughness: 0.5, metalness: 0.64 });
        const labelMat = new THREE.MeshStandardMaterial({ color: 0x0e7490, emissive: 0x083344, emissiveIntensity: 0.28, roughness: 0.42, metalness: 0.22 });
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.91, 0.98, 2.5, 24), barrelMat);
        barrel.position.y = 1.28;
        barrel.castShadow = true;
        barrel.receiveShadow = true;
        group.add(barrel);
        [0.3, 1.25, 2.25].forEach(y => {
            const band = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.085, 8, 24), bandMat);
            band.rotation.x = Math.PI / 2;
            band.position.y = y;
            group.add(band);
        });
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 6), darkMetalMat);
            rib.position.set(Math.sin(angle) * 0.91, 1.28, Math.cos(angle) * 0.91);
            group.add(rib);
        }
        const topRim = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.94, 0.12, 24), bandMat);
        topRim.position.y = 2.55;
        group.add(topRim);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.07, 24), darkMetalMat);
        lid.position.y = 2.645;
        group.add(lid);
        const cap = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 18), bandMat);
        cap.rotation.x = Math.PI / 2;
        cap.position.set(0.38, 2.69, 0.28);
        group.add(cap);
        const label = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.46, 0.07, 3, 0.05), labelMat);
        label.position.set(0, 1.3, 0.91);
        group.add(label);
        const droplet = new THREE.Mesh(
            new THREE.SphereGeometry(0.15, 12, 8),
            new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0891b2, emissiveIntensity: 0.42, roughness: 0.24 })
        );
        droplet.position.set(0, 1.3, 0.96);
        droplet.scale.set(0.72, 1.18, 0.42);
        group.add(droplet);
        for (const y of [0.3, 2.25]) {
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2;
                const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), darkMetalMat);
                bolt.position.set(Math.sin(angle) * 0.97, y, Math.cos(angle) * 0.97);
                group.add(bolt);
            }
        }
    } else if (kind === 'bush') {
        const foliage = new THREE.Group();
        const greens = [0x3f8f45, 0x58a84f, 0x78b957];
        const leaves = [
            [-0.48, 0.58, 0, 1.1, 0],
            [0.48, 0.58, 0, 1.1, 1],
            [0, 1.28, -0.42, 1.0, 2],
            [0, 1.28, 0.42, 1.0, 1],
            [0, 1.98, 0, 0.88, 2]
        ];
        leaves.forEach(([lx, ly, lz, scale, colorIndex]) => {
            const leaf = new THREE.Mesh(
                new RoundedBoxGeometry(1.16, 0.9, 1.16, 2, 0.13),
                new THREE.MeshStandardMaterial({ color: greens[colorIndex], roughness: 0.92 })
            );
            leaf.position.set(lx, ly, lz);
            leaf.scale.set(scale, scale, scale);
            leaf.castShadow = true;
            leaf.receiveShadow = true;
            foliage.add(leaf);
        });
        group.add(foliage);
        const stem = new THREE.Mesh(
            new RoundedBoxGeometry(0.3, 0.72, 0.3, 2, 0.06),
            new THREE.MeshStandardMaterial({ color: 0x795332, roughness: 1 })
        );
        stem.position.y = 0.38;
        group.add(stem);
        group.userData.swayGroup = foliage;
        group.userData.swayPhase = Math.random() * Math.PI * 2;
        colliderHalf = 1.05;
        maxY = 2.55;
    } else if (kind === 'metal') {
        const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.72 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.6 });
        const body = new THREE.Mesh(new RoundedBoxGeometry(2.02, 2.55, 2.02, 3, 0.12), metalMat);
        body.position.y = 1.28;
        body.castShadow = true;
        group.add(body);
        for (const y of [0.35, 2.18]) {
            const band = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.14, 2.08), darkMat);
            band.position.y = y;
            group.add(band);
        }
        const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.88), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x6b4a00, emissiveIntensity: 0.22 }));
        topMark.position.y = 2.58;
        group.add(topMark);
    } else {
        const wood = new THREE.MeshStandardMaterial({ color: 0xa96a37, roughness: 0.88 });
        const trim = new THREE.MeshStandardMaterial({ color: 0xf5c66a, roughness: 0.55, metalness: 0.08 });
        const body = new THREE.Mesh(new RoundedBoxGeometry(2.02, 2.55, 2.02, 3, 0.12), wood);
        body.position.y = 1.28;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        for (const y of [0.42, 2.15]) {
            const band = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.15, 2.08), trim);
            band.position.y = y;
            group.add(band);
        }
        const crossMat = new THREE.MeshStandardMaterial({ color: 0x75411f, roughness: 0.95 });
        const slashA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 2.04), crossMat);
        const slashB = new THREE.Mesh(new THREE.BoxGeometry(2.04, 2.25, 0.14), crossMat);
        slashA.position.y = 1.28;
        slashB.position.y = 1.28;
        group.add(slashA, slashB);
    }

    group.position.set(x, 0, z);
    worldGroup.add(group);
    const collider = { minX: x - colliderHalf, maxX: x + colliderHalf, minY: 0, maxY, minZ: z - colliderHalf, maxZ: z + colliderHalf, stepNumber: 0, cameraOccluder: group.children[0] };
    colliders.push(collider);
    cameraOccluders.push(collider.cameraOccluder);
    const block = { group, col, row, collider, hp: 1, kind };
    bomberBlocks.push(block);
    bomberSoftByCell.set(bomberCellKey(col, row), block);
    return block;
}

function buildBomberMap(mapId) {
    const grid = mapId === 'map2' ? BOMBER_MAP_2 : BOMBER_MAP_1;
    validateWallGrid(grid, 11, 11, `BOMBER_MAP_${mapId === 'map2' ? '2' : '1'}`, '012');
    clearWorld();
    MAP_BOUNDS.halfSize = 27;
    const floor = new THREE.Mesh(
        new THREE.BoxGeometry(52, 1, 52),
        new THREE.MeshStandardMaterial({ color: 0xdde9bf, emissive: 0x28351b, emissiveIntensity: 0.12, roughness: 0.94 })
    );
    floor.position.set(0, -0.5, 0);
    floor.receiveShadow = true;
    worldGroup.add(floor);
    colliders.push({ minX: -26, maxX: 26, minY: -1, maxY: 0, minZ: -26, maxZ: 26, stepNumber: 0 });

    // Alternating tiles make the arena readable from the angled camera.
    const tileGeo = new THREE.PlaneGeometry(3.94, 3.94);
    const tileMats = [
        new THREE.MeshBasicMaterial({ color: 0xe8f0d1 }),
        new THREE.MeshBasicMaterial({ color: 0xd7e6b9 })
    ];
    for (let row = 0; row < BOMBER_GRID_SIZE; row++) {
        for (let col = 0; col < BOMBER_GRID_SIZE; col++) {
            const tile = new THREE.Mesh(tileGeo, tileMats[(row + col) % 2]);
            tile.rotation.x = -Math.PI / 2;
            const pos = bomberCellWorld(col, row);
            tile.position.set(pos.x, 0.012, pos.z);
            worldGroup.add(tile);
        }
    }
    const gridLines = new THREE.GridHelper(52, 13, 0x91a77c, 0xb7c9a0);
    gridLines.position.y = 0.025;
    worldGroup.add(gridLines);

    addBomberWaterRing();
    grid.forEach((cells, row) => {
        [...cells].forEach((cell, col) => {
            if (cell === '1') addBomberHardWall(col + 1, row + 1);
            else if (cell === '2') addBomberWaterCell(col + 1, row + 1);
        });
    });

    const monsterCells = [
        [11, 1], [11, 5], [9, 7], [7, 9],
        [5, 11], [1, 7], [3, 5], [7, 3]
    ];
    const safeCells = new Set([[1, 11], [1, 10], [2, 11], ...monsterCells].map(([c, r]) => bomberCellKey(c, r)));
    // A deliberately connected obstacle layout: keep the main corridors
    // open so monsters can pathfind without destroying any boxes.
    const crateCells = [
        [1, 3], [1, 5], [1, 6], [1, 9], [2, 1], [2, 3],
        [3, 1], [3, 2], [3, 3], [3, 4], [4, 3], [5, 1],
        [5, 3], [5, 4], [5, 5], [5, 7], [5, 9], [6, 3],
        [6, 7], [7, 1], [7, 2], [8, 3], [8, 7], [8, 9],
        [9, 1], [9, 2], [9, 3], [9, 4], [9, 5], [10, 5],
        [11, 8], [11, 9]
    ];
    const blockKinds = ['wood', 'barrel', 'bush', 'metal', 'wood', 'bush', 'barrel'];
    crateCells.forEach(([col, row]) => {
        const key = bomberCellKey(col, row);
        if (!safeCells.has(key) && !bomberCellBlocked(col, row)) {
            const kind = blockKinds[(col * 3 + row * 5) % blockKinds.length];
            addBomberSoftBlock(col, row, kind);
        }
    });

    // Neon corner lamps make the map readable without changing its routes.
    for (const [col, row, color] of [[1, 1, 0x22d3ee], [11, 1, 0xf472b6], [1, 11, 0x34d399], [11, 11, 0xfbbf24]]) {
        const { x, z } = bomberCellWorld(col, row);
        const lamp = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.3, 1.35, 10),
            new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.65 })
        );
        lamp.position.set(x, 0.68, z);
        worldGroup.add(lamp);
    }
    spawnBomberStageOneEnemies(monsterCells);
    spawnInitialBomberItems();
}

function createBomberMonster(col, row, isBoss = false) {
    const { x, z } = bomberCellWorld(col, row);
    const group = new THREE.Group();
    const bodyColor = isBoss ? 0x7c3aed : [0x22c55e, 0x06b6d4, 0xf97316, 0xec4899, 0x84cc16][Math.floor(Math.random() * 5)];
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, emissive: bodyColor, emissiveIntensity: isBoss ? 0.24 : 0.12, roughness: 0.48 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x172033, roughness: 0.52 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

    const body = new THREE.Mesh(new RoundedBoxGeometry(isBoss ? 2.6 : 1.55, isBoss ? 2.7 : 1.75, isBoss ? 2.25 : 1.45, 4, 0.28), bodyMat);
    body.position.y = isBoss ? 1.65 : 1.08;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(isBoss ? 1.15 : 0.72, 16, 12), bodyMat);
    head.position.set(0, isBoss ? 3.0 : 2.05, 0.12);
    group.add(head);
    for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(isBoss ? 0.5 : 0.34, isBoss ? 1.1 : 0.72, 8), darkMat);
        ear.position.set(side * (isBoss ? 0.78 : 0.5), isBoss ? 3.92 : 2.62, 0.05);
        ear.rotation.z = side * -0.18;
        group.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(isBoss ? 0.18 : 0.13, 10, 8), eyeMat);
        eye.position.set(side * (isBoss ? 0.43 : 0.28), isBoss ? 3.02 : 2.12, isBoss ? 1.08 : 0.72);
        group.add(eye);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(isBoss ? 0.09 : 0.065, 8, 6), pupilMat);
        pupil.position.set(side * (isBoss ? 0.43 : 0.28), isBoss ? 3.02 : 2.12, isBoss ? 1.23 : 0.84);
        group.add(pupil);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(isBoss ? 0.72 : 0.42, 0.12, 0.08), darkMat);
    mouth.position.set(0, isBoss ? 2.55 : 1.72, isBoss ? 1.16 : 0.79);
    group.add(mouth);
    group.position.set(x, 0, z);
    group.scale.setScalar(isBoss ? 1.12 : 1.20);
    worldGroup.add(group);

    const level = Math.max(1, state.bomberMapLevel);
    const maxHp = isBoss ? 300 + (level - 1) * 100 : 36 + (level - 1) * 18;
    const entity = {
        group, col, row, targetCell: null,
        pathHistory: [{ col, row }],
        retreatTarget: null,
        isRetreating: false,
        walkPhase: Math.random() * Math.PI * 2,
        speed: isBoss ? 2.05 : 2.15 + Math.random() * 0.25,
        movePause: Math.random() * 0.35,
        touchCooldown: 0,
        attackAnimTimer: 0,
        hp: maxHp,
        maxHp,
        isBoss,
        damageFlash: 0,
        attackTimer: isBoss ? 4.8 : 0,
        attackPhase: isBoss ? 'idle' : null,
        nextAttackType: 'line',
        attackVisual: null,
        attackOrigin: null,
        attackDirection: null,
        attackLength: 0
    };
    entity.healthBar = createBomberHealthBar(group, isBoss ? 3.1 : 2.0, isBoss ? 5.1 : 3.85, true);
    updateBomberHealthBar(entity.healthBar, entity.hp, entity.maxHp);
    return entity;
}

function restoreBomberSpawnFade(fade) {
    if (!fade) return;
    fade.materials.forEach(({ material, opacity, transparent, depthWrite }) => {
        material.opacity = opacity;
        material.transparent = transparent;
        material.depthWrite = depthWrite;
        material.needsUpdate = true;
    });
    fade.group.visible = true;
}

function scheduleBomberSpawnFade(group, delay, duration) {
    const materials = [];
    const seenMaterials = new Set();
    group.traverse(child => {
        const childMaterials = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
        childMaterials.forEach(material => {
            if (seenMaterials.has(material)) return;
            seenMaterials.add(material);
            materials.push({
                material,
                opacity: material.opacity,
                transparent: material.transparent,
                depthWrite: material.depthWrite
            });
            material.transparent = true;
            material.depthWrite = false;
            material.opacity = 0;
            material.needsUpdate = true;
        });
    });
    group.visible = false;
    bomberSpawnFades.push({ group, materials, delay, duration, elapsed: 0 });
}

function updateBomberSpawnFades(dt) {
    for (let i = bomberSpawnFades.length - 1; i >= 0; i--) {
        const fade = bomberSpawnFades[i];
        fade.elapsed += dt;
        if (fade.elapsed < fade.delay) continue;
        fade.group.visible = true;
        const progress = THREE.MathUtils.clamp((fade.elapsed - fade.delay) / fade.duration, 0, 1);
        fade.materials.forEach(({ material, opacity }) => {
            material.opacity = opacity * progress;
        });
        if (progress >= 1) {
            restoreBomberSpawnFade(fade);
            bomberSpawnFades.splice(i, 1);
        }
    }
}

function getBomberReachableCells(startCol, startRow) {
    const queue = [[startCol, startRow, 0]];
    const visited = new Map([[bomberCellKey(startCol, startRow), 0]]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i = 0; i < queue.length; i++) {
        const [col, row, distance] = queue[i];
        for (const [dc, dr] of dirs) {
            const nc = col + dc, nr = row + dr;
            const key = bomberCellKey(nc, nr);
            if (nc <= 0 || nr <= 0 || nc >= BOMBER_GRID_SIZE - 1 || nr >= BOMBER_GRID_SIZE - 1) continue;
            if (visited.has(key) || bomberCellBlocked(nc, nr)) continue;
            visited.set(key, distance + 1);
            queue.push([nc, nr, distance + 1]);
        }
    }
    return [...visited.entries()].map(([key, distance]) => {
        const [col, row] = key.split(',').map(Number);
        return { col, row, distance };
    });
}

function findBomberDistantSpawnCell(minDistance = 6) {
    const playerCell = bomberWorldToCell(state.pos.x, state.pos.z);
    const reachable = getBomberReachableCells(playerCell.col, playerCell.row);
    const occupied = bomberEnemies.map(enemy => bomberWorldToCell(enemy.group.position.x, enemy.group.position.z));
    const isFree = cell => {
        if (cell.col === playerCell.col && cell.row === playerCell.row) return false;
        if (bomberCellBlocked(cell.col, cell.row)) return false;
        if (bomberBombs.some(b => b.col === cell.col && b.row === cell.row)) return false;
        if (occupied.some(pos => Math.abs(pos.col - cell.col) + Math.abs(pos.row - cell.row) < 3)) return false;
        const world = bomberCellWorld(cell.col, cell.row);
        if (Math.hypot(world.x - state.pos.x, world.z - state.pos.z) < BOMBER_TILE * 2.7) return false;
        return true;
    };
    let candidates = reachable.filter(cell => cell.distance >= minDistance && isFree(cell));
    if (!candidates.length) candidates = reachable.filter(cell => cell.distance >= 4 && isFree(cell));
    if (!candidates.length) candidates = reachable.filter(cell => cell.distance >= 2 && isFree(cell));
    if (!candidates.length) return null;
    candidates.sort((a, b) => b.distance - a.distance);
    // Pick among the farthest cells, keeping each new monster apart from the others.
    const pool = candidates.slice(0, Math.min(7, candidates.length));
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    return { col: chosen.col, row: chosen.row };
}

function refillBomberEnemies() {
    if (state.bomberStage !== 1 || state.matchEnded || state.bomberTransitioning) return;
    const desired = Math.min(8, Math.max(0, state.bomberEnemiesTotal - state.bomberKills));
    let safety = 0;
    while (bomberEnemies.length < desired && safety++ < 8) {
        const cell = findBomberDistantSpawnCell(6);
        if (!cell) break;
        bomberEnemies.push(createBomberMonster(cell.col, cell.row, false));
    }
}

function spawnBomberStageOneEnemies(fallbackCells) {
    state.bomberEnemiesTotal = 20 + (Math.max(1, state.bomberMapLevel) - 1) * 2;
    bomberEnemies.length = 0;
    const addInitialEnemy = cell => {
        const enemy = createBomberMonster(cell.col, cell.row, false);
        bomberEnemies.push(enemy);
        const order = bomberEnemies.length - 1;
        const delay = order < 4 ? 0 : 0.5 + (order - 4) * 0.1;
        const duration = order < 4 ? 0.5 : 0.2;
        scheduleBomberSpawnFade(enemy.group, delay, duration);
        scheduleBomberSpawnFade(enemy.healthBar.group, delay, duration);
    };
    // The player starts at the south-west corner. Initial enemies are
    // selected from reachable cells on the far side of the map.
    for (let i = 0; i < 8; i++) {
        let cell = findBomberDistantSpawnCell(6);
        if (!cell) {
            const fallback = fallbackCells
                .map(([col, row]) => ({ col, row, ...bomberCellWorld(col, row) }))
                .filter(c => !bomberCellBlocked(c.col, c.row) && !bomberEnemies.some(e => e.col === c.col && e.row === c.row))
                .sort((a, b) => Math.hypot(b.x - state.pos.x, b.z - state.pos.z) - Math.hypot(a.x - state.pos.x, a.z - state.pos.z));
            if (!fallback.length) break;
            cell = { col: fallback[0].col, row: fallback[0].row };
        }
        addInitialEnemy(cell);
    }
}

function startBomberGame() {
    restoreBomberPlayerDeathAnimation();
    bomberPlayerFlashTimer = 0;
    bomberGameOverModalTimer = 0;
    player.root.visible = true;
    bomberUpgrade.blastRange = 2;
    bomberUpgrade.moveSpeed = 9.6;
    bomberUpgrade.shieldHits = 0;
    bomberUpgrade.bombCapacity = 2;
    bomberUpgrade.damageBonus = 0;
    syncBomberShieldVisual();
    player.root.scale.setScalar(1.95);
    state.bomberStage = 1;
    state.bomberKills = 0;
    state.bomberEnemiesTotal = 20 + (Math.max(1, state.bomberMapLevel) - 1) * 2;
    state.bomberTransitioning = false;
    state.bomberTransitionTimer = 0;
    state.bomberBombCooldown = 0;
    state.bomberTimeRemaining = bomberStageDuration();
    state.bomberLastDisplayedTime = -1;
    bomberBoss = null;
    bomberBossExtra = null;
    bomberNextStageTimer = 0;
    const playerSpawn = bomberCellWorld(1, 11);
    state.pos.set(playerSpawn.x, 0.5, playerSpawn.z);
    buildBomberMap(state.bomberMapId);
    bomberPlayerFootprint = createBomberPlayerFootprint();
    bomberPlayerHealthBar = createBomberHealthBar(player.root, 2.8, 8.3);
    bomberIntroElapsed = 0;
    bomberIntroActive = true;
    scheduleBomberSpawnFade(player.root, 0, 0.5);
    scheduleBomberSpawnFade(bomberPlayerHealthBar.group, 0, 0.5);
    state.vel.set(0, 0, 0);
    state.camYaw = 0;
    state.camPitch = 0.34;
    state.rotationY = 0;
    state.isGrounded = true;
    updateBomberStageHUD();
}

function findBomberNextCell(startCol, startRow, targetCol, targetRow, movingEntity = null) {
    if (startCol === targetCol && startRow === targetRow) return null;
    const startKey = bomberCellKey(startCol, startRow);
    const targetKey = bomberCellKey(targetCol, targetRow);
    const queue = [[startCol, startRow]];
    const cameFrom = new Map([[startKey, null]]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let index = 0; index < queue.length; index++) {
        const [col, row] = queue[index];
        if (bomberCellKey(col, row) === targetKey) break;
        for (const [dc, dr] of dirs) {
            const nc = col + dc;
            const nr = row + dr;
            const key = bomberCellKey(nc, nr);
            if (cameFrom.has(key) || nc <= 0 || nr <= 0 || nc >= BOMBER_GRID_SIZE - 1 || nr >= BOMBER_GRID_SIZE - 1 || bomberCellBlocked(nc, nr)) continue;
            if ([bomberBoss, bomberBossExtra].some(boss => boss && boss !== movingEntity && !boss.dying && boss.col === nc && boss.row === nr)) continue;
            cameFrom.set(key, bomberCellKey(col, row));
            queue.push([nc, nr]);
        }
    }
    if (!cameFrom.has(targetKey)) return null;
    let cursor = targetKey;
    let previous = cameFrom.get(cursor);
    while (previous && previous !== startKey) {
        cursor = previous;
        previous = cameFrom.get(cursor);
    }
    const [col, row] = cursor.split(',').map(Number);
    return { col, row };
}

function chooseBomberRetreatCell(entity) {
    const isAvailable = cell => {
        if (bomberCellBlocked(cell.col, cell.row)) return false;
        if (bomberEnemies.some(other => other !== entity && !other.dying && other.col === cell.col && other.row === cell.row)) return false;
        const primaryIsFree = !bomberBoss || bomberBoss === entity || bomberBoss.dying ||
            bomberBoss.col !== cell.col || bomberBoss.row !== cell.row;
        const secondaryIsFree = !bomberBossExtra || bomberBossExtra === entity || bomberBossExtra.dying ||
            bomberBossExtra.col !== cell.col || bomberBossExtra.row !== cell.row;
        return primaryIsFree && secondaryIsFree;
    };
    const history = entity.pathHistory;
    if (history.length >= 4) {
        for (let back = 3; back >= 1; back--) {
            const cell = history[history.length - 1 - back];
            if (isAvailable(cell) && findBomberNextCell(entity.col, entity.row, cell.col, cell.row, entity)) return cell;
        }
    }

    const recent = new Set(history.slice(-4).map(cell => bomberCellKey(cell.col, cell.row)));
    const reachable = getBomberReachableCells(entity.col, entity.row);
    const currentPlayerCell = bomberWorldToCell(state.pos.x, state.pos.z);
    const hasRoute = cell => findBomberNextCell(entity.col, entity.row, cell.col, cell.row, entity) !== null;
    let candidates = reachable.filter(cell => cell.distance === 3 && isAvailable(cell) && hasRoute(cell) &&
        !recent.has(bomberCellKey(cell.col, cell.row)));
    if (!candidates.length) {
        candidates = reachable.filter(cell => cell.distance === 2 && isAvailable(cell) && hasRoute(cell) &&
            !recent.has(bomberCellKey(cell.col, cell.row)));
    }
    if (!candidates.length) candidates = reachable.filter(cell => cell.distance > 0 && cell.distance <= 3 && isAvailable(cell) && hasRoute(cell));
    candidates.sort((a, b) => {
        const distanceA = Math.abs(a.col - currentPlayerCell.col) + Math.abs(a.row - currentPlayerCell.row);
        const distanceB = Math.abs(b.col - currentPlayerCell.col) + Math.abs(b.row - currentPlayerCell.row);
        return distanceB - distanceA || b.distance - a.distance;
    });
    return candidates[0] || null;
}

function spawnBomberMeleeEffect(entity, isBoss) {
    const direction = new THREE.Vector3(
        state.pos.x - entity.group.position.x,
        0,
        state.pos.z - entity.group.position.z
    );
    if (direction.lengthSq() < 0.01) {
        direction.set(Math.sin(entity.group.rotation.y), 0, Math.cos(entity.group.rotation.y));
    } else {
        direction.normalize();
    }

    const color = isBoss ? 0xf97316 : 0xfb7185;
    const position = new THREE.Vector3(
        state.pos.x - direction.x * 0.55,
        1.65,
        state.pos.z - direction.z * 0.55
    );
    const slash = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.16, isBoss ? 1.8 : 1.35),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false })
    );
    slash.position.copy(position);
    slash.rotation.y = Math.atan2(direction.x, direction.z);
    worldGroup.add(slash);
    bomberEffects.push({ mesh: slash, life: 0.2, maxLife: 0.2, opacity: 0.95 });

    const impact = new THREE.Mesh(
        new THREE.RingGeometry(0.3, isBoss ? 0.85 : 0.65, 24),
        new THREE.MeshBasicMaterial({ color: 0xffe4e6, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })
    );
    impact.rotation.x = -Math.PI / 2;
    impact.position.set(state.pos.x, 0.12, state.pos.z);
    worldGroup.add(impact);
    bomberEffects.push({ mesh: impact, life: 0.24, maxLife: 0.24, opacity: 0.82 });

    spawnImpactSparks(new THREE.Vector3(state.pos.x, 1.2, state.pos.z), color, isBoss ? 15 : 9);
}

function disposeBomberEntityVisuals(entity) {
    if (!entity) return;
    disposeBomberBossWarning(entity);
    worldGroup.remove(entity.group);
    removeBomberHealthBar(entity.healthBar);
    entity.healthBar = null;
    entity.group.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(material => material.dispose());
            else {
                if (child.material.map) child.material.map.dispose();
                child.material.dispose();
            }
        }
    });
}

function startBomberEntityDeath(entity) {
    if (!entity || entity.dying) return;
    const materials = [];
    const seenMaterials = new Set();
    entity.group.traverse(child => {
        const childMaterials = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
        childMaterials.forEach(material => {
            if (seenMaterials.has(material)) return;
            seenMaterials.add(material);
            materials.push({
                material,
                opacity: material.opacity,
                transparent: material.transparent,
                depthWrite: material.depthWrite
            });
            material.transparent = true;
            material.depthWrite = false;
            material.needsUpdate = true;
        });
    });
    entity.dying = true;
    entity.targetCell = null;
    if (entity.healthBar) {
        removeBomberHealthBar(entity.healthBar);
        entity.healthBar = null;
    }
    bomberDeaths.push({
        entity,
        elapsed: 0,
        duration: 0.82,
        baseY: entity.group.position.y,
        rotationX: entity.group.rotation.x,
        rotationY: entity.group.rotation.y,
        rotationZ: entity.group.rotation.z,
        scale: entity.group.scale.clone(),
        materials
    });
}

function updateBomberDeathAnimations(dt) {
    for (let i = bomberDeaths.length - 1; i >= 0; i--) {
        const death = bomberDeaths[i];
        death.elapsed += dt;
        const progress = THREE.MathUtils.clamp(death.elapsed / death.duration, 0, 1);
        const fade = THREE.MathUtils.clamp((death.elapsed - 0.2) / (death.duration - 0.2), 0, 1);
        const wobble = 1 - fade;
        const group = death.entity.group;
        group.rotation.x = death.rotationX + Math.cos(death.elapsed * 31) * 0.16 * wobble;
        group.rotation.y = death.rotationY + Math.sin(death.elapsed * 24) * 0.12 * wobble;
        group.rotation.z = death.rotationZ + Math.sin(death.elapsed * 35) * 0.2 * wobble;
        group.position.y = death.baseY + Math.abs(Math.sin(death.elapsed * 22)) * 0.12 * wobble;
        group.scale.copy(death.scale).multiplyScalar(1 - fade * 0.24);
        death.materials.forEach(({ material, opacity }) => {
            material.opacity = opacity * (1 - fade);
        });

        if (progress < 1) continue;

        const entity = death.entity;
        death.materials.forEach(({ material, opacity, transparent, depthWrite }) => {
            material.opacity = opacity;
            material.transparent = transparent;
            material.depthWrite = depthWrite;
            material.needsUpdate = true;
        });
        disposeBomberEntityVisuals(entity);
        const enemyIndex = bomberEnemies.indexOf(entity);
        if (enemyIndex >= 0) bomberEnemies.splice(enemyIndex, 1);
        bomberDeaths.splice(i, 1);

        if (bomberBoss === entity) bomberBoss = null;
        if (bomberBossExtra === entity) bomberBossExtra = null;
        if (!bomberBoss && !bomberBossExtra && state.bomberStage === 2) completeBomberMap();
    }
}

function restoreBomberPlayerDeathAnimation() {
    const death = bomberPlayerDeathAnimation;
    if (!death) return;
    death.materials.forEach(({ material, opacity, transparent, depthWrite }) => {
        material.opacity = opacity;
        material.transparent = transparent;
        material.depthWrite = depthWrite;
        material.needsUpdate = true;
    });
    player.root.position.copy(death.position);
    player.root.rotation.copy(death.rotation);
    player.root.scale.copy(death.scale);
    player.root.visible = true;
    bomberPlayerDeathAnimation = null;
}

function startBomberPlayerDeathAnimation() {
    if (bomberPlayerDeathAnimation) return;
    const materials = [];
    const seenMaterials = new Set();
    player.root.traverse(child => {
        const childMaterials = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
        childMaterials.forEach(material => {
            if (seenMaterials.has(material)) return;
            seenMaterials.add(material);
            materials.push({
                material,
                opacity: material.opacity,
                transparent: material.transparent,
                depthWrite: material.depthWrite
            });
            material.transparent = true;
            material.depthWrite = false;
            material.needsUpdate = true;
        });
    });
    bomberPlayerFlashTimer = 0;
    player.root.visible = true;
    bomberPlayerDeathAnimation = {
        elapsed: 0,
        duration: 0.82,
        position: player.root.position.clone(),
        rotation: player.root.rotation.clone(),
        scale: player.root.scale.clone(),
        materials
    };
}

function updateBomberPlayerDeathAnimation(dt) {
    const death = bomberPlayerDeathAnimation;
    if (!death) return;
    death.elapsed += dt;
    const progress = THREE.MathUtils.clamp(death.elapsed / death.duration, 0, 1);
    const fade = THREE.MathUtils.clamp((death.elapsed - 0.2) / (death.duration - 0.2), 0, 1);
    const wobble = 1 - fade;
    player.root.rotation.x = death.rotation.x + Math.cos(death.elapsed * 31) * 0.16 * wobble;
    player.root.rotation.z = death.rotation.z + Math.sin(death.elapsed * 35) * 0.2 * wobble;
    player.root.position.y = death.position.y + Math.abs(Math.sin(death.elapsed * 22)) * 0.12 * wobble;
    player.root.scale.copy(death.scale).multiplyScalar(1 - fade * 0.24);
    death.materials.forEach(({ material, opacity }) => {
        material.opacity = opacity * (1 - fade);
    });
    if (progress >= 1) {
        restoreBomberPlayerDeathAnimation();
        player.root.visible = false;
    }
}

function startBomberStageTransitionIfReady() {
    if (state.bomberStage !== 1 || state.bomberTransitioning || state.matchEnded) return;
    if (state.bomberKills < state.bomberEnemiesTotal || bomberEnemies.length > 0) return;
    state.bomberTransitioning = true;
    bomberNextStageTimer = 2.2;
    showToast(L('🏆 Đã diệt hết quái nhỏ! Chuẩn bị bước vào màn Boss…', '🏆 All minions defeated! Get ready for the Boss stage…'));
}

function updateBomberChaser(entity, dt, isBoss = false) {
    if (entity.dying) return;
    entity.touchCooldown = Math.max(0, entity.touchCooldown - dt);
    entity.movePause = Math.max(0, entity.movePause - dt);
    entity.damageFlash = Math.max(0, entity.damageFlash - dt);
    entity.attackAnimTimer = Math.max(0, entity.attackAnimTimer - dt);
    if (entity.damageFlash > 0) entity.group.children.forEach(child => {
        if (child.material && child.material.emissive) child.material.emissiveIntensity = 0.95;
    });
    else entity.group.children.forEach(child => {
        if (child.material && child.material.emissive) child.material.emissiveIntensity = isBoss ? 0.24 : 0.12;
    });

    const playerCell = bomberWorldToCell(state.pos.x, state.pos.z);
    const bossIsTelegraphing = isBoss && entity.attackPhase && entity.attackPhase !== 'idle';
    if (!bossIsTelegraphing && !entity.targetCell && entity.movePause <= 0) {
        if (entity.isRetreating && entity.retreatTarget) {
            entity.targetCell = findBomberNextCell(entity.col, entity.row, entity.retreatTarget.col, entity.retreatTarget.row, entity);
            if (!entity.targetCell) {
                entity.isRetreating = false;
                entity.retreatTarget = null;
                entity.movePause = 0.3;
            }
        } else {
            entity.targetCell = findBomberNextCell(entity.col, entity.row, playerCell.col, playerCell.row, entity);
            if (!entity.targetCell) {
                const retreatTarget = chooseBomberRetreatCell(entity);
                if (retreatTarget) {
                    entity.isRetreating = true;
                    entity.retreatTarget = retreatTarget;
                    entity.targetCell = findBomberNextCell(entity.col, entity.row, retreatTarget.col, retreatTarget.row, entity);
                }
                if (!entity.targetCell) entity.movePause = 0.45;
            }
        }
    }
    let isMoving = false;
    if (!bossIsTelegraphing && entity.targetCell) {
        const target = bomberCellWorld(entity.targetCell.col, entity.targetCell.row);
        const dx = target.x - entity.group.position.x;
        const dz = target.z - entity.group.position.z;
        const distance = Math.hypot(dx, dz);
        const step = entity.speed * dt;
        if (distance <= step + 0.06) {
            entity.group.position.x = target.x;
            entity.group.position.z = target.z;
            entity.col = entity.targetCell.col;
            entity.row = entity.targetCell.row;
            const reachedRetreat = entity.isRetreating && entity.retreatTarget &&
                entity.col === entity.retreatTarget.col && entity.row === entity.retreatTarget.row;
            if (reachedRetreat) {
                entity.isRetreating = false;
                entity.retreatTarget = null;
                entity.pathHistory = [{ col: entity.col, row: entity.row }];
            } else {
                const lastCell = entity.pathHistory[entity.pathHistory.length - 1];
                if (!lastCell || lastCell.col !== entity.col || lastCell.row !== entity.row) {
                    entity.pathHistory.push({ col: entity.col, row: entity.row });
                    if (entity.pathHistory.length > 12) entity.pathHistory.shift();
                }
            }
            entity.targetCell = null;
            entity.movePause = isBoss ? 0.16 : 0.1;
            isMoving = distance > 0.06;
        } else {
            entity.group.position.x += dx / distance * step;
            entity.group.position.z += dz / distance * step;
            entity.group.rotation.y = Math.atan2(dx, dz);
            isMoving = true;
        }
    }
    const bob = Math.sin(performance.now() * 0.005 + entity.col) * (isBoss ? 0.08 : 0.12);
    if (isMoving) entity.walkPhase += dt * (isBoss ? 9 : 13);
    const stride = isMoving ? Math.sin(entity.walkPhase) : 0;
    const attackLean = entity.attackAnimTimer > 0
        ? Math.sin((entity.attackAnimTimer / 0.24) * Math.PI) * 0.18
        : 0;
    const walkLean = isMoving ? stride * (isBoss ? 0.065 : 0.105) : 0;
    entity.group.rotation.z = THREE.MathUtils.lerp(entity.group.rotation.z, walkLean + attackLean, Math.min(1, dt * 12));
    entity.group.rotation.x = THREE.MathUtils.lerp(entity.group.rotation.x, isMoving ? Math.cos(entity.walkPhase) * 0.035 : 0, Math.min(1, dt * 10));
    entity.group.position.y = bob + (isMoving ? Math.abs(stride) * (isBoss ? 0.09 : 0.13) : 0);

    const distanceToPlayer = Math.hypot(entity.group.position.x - state.pos.x, entity.group.position.z - state.pos.z);
    if (distanceToPlayer < (isBoss ? 2.25 : 1.45) && entity.touchCooldown <= 0) {
        entity.touchCooldown = isBoss ? 1.0 : 1.15;
        entity.attackAnimTimer = 0.24;
        spawnBomberMeleeEffect(entity, isBoss);
        applyPlayerDamage(isBoss ? 22 : 12, isBoss ? L('👑 Boss va chạm! Mất 22 HP!', '👑 The Boss rammed you! -22 HP!') : L('👾 Quái nhỏ tấn công! Mất 12 HP!', '👾 A minion attacked! -12 HP!'));
    }
}

function createBomberPickupSprite(emoji, tint) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.beginPath();
    ctx.arc(64, 64, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = tint;
    ctx.stroke();
    ctx.font = '76px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 64, 68);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

function spawnBomberItem(col, row) {
    const options = [
        { type: 'flame', emoji: '🔥', color: '#f97316' },
        { type: 'speed', emoji: '👟', color: '#eab308' },
        { type: 'shield', emoji: '🛡️', color: '#06b6d4' },
        { type: 'health', emoji: '💚', color: '#22c55e' },
        { type: 'capacity', emoji: '💣', color: '#ef4444' },
        { type: 'damage', emoji: '💪', color: '#f97316' }
    ];
    const itemType = options[Math.floor(Math.random() * options.length)];
    const { x, z } = bomberCellWorld(col, row);
    const group = new THREE.Group();
    const glow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 1.0, 0.12, 24),
        new THREE.MeshBasicMaterial({ color: itemType.color, transparent: true, opacity: 0.55 })
    );
    glow.position.y = 0.12;
    group.add(glow);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: createBomberPickupSprite(itemType.emoji, itemType.color), transparent: true, depthWrite: false }));
    sprite.position.y = 1.15;
    sprite.scale.set(1.85, 1.85, 1);
    group.add(sprite);
    group.position.set(x, 0, z);
    worldGroup.add(group);
    bomberItems.push({ group, type: itemType.type, phase: Math.random() * Math.PI * 2 });
}

function spawnInitialBomberItems() {
    const playerCell = bomberWorldToCell(state.pos.x, state.pos.z);
    const candidates = getBomberReachableCells(playerCell.col, playerCell.row).filter(cell =>
        cell.distance > 0 && !bomberEnemies.some(enemy => enemy.col === cell.col && enemy.row === cell.row)
    );
    if (candidates.length < 6) {
        throw new Error('Bomber map needs at least 6 reachable empty cells for initial items');
    }
    for (let i = 0; i < 6; i++) {
        const index = Math.floor(Math.random() * candidates.length);
        const [cell] = candidates.splice(index, 1);
        spawnBomberItem(cell.col, cell.row);
    }
}

function syncBomberShieldVisual() {
    if (bomberUpgrade.shieldHits > 0) {
        if (!bomberShieldAura && player && player.root) {
            bomberShieldAura = new THREE.Mesh(
                new THREE.SphereGeometry(1.2, 28, 16, 0, Math.PI * 2, Math.PI / 4, Math.PI / 2),
                new THREE.MeshBasicMaterial({ color: 0x67e8f9, wireframe: true, transparent: true, opacity: 0.48, depthWrite: false })
            );
            bomberShieldAura.position.y = 1.65;
            player.root.add(bomberShieldAura);
        }
        if (bomberShieldAura) bomberShieldAura.visible = true;
    } else if (bomberShieldAura) {
        player.root.remove(bomberShieldAura);
        bomberShieldAura.geometry.dispose();
        bomberShieldAura.material.dispose();
        bomberShieldAura = null;
    }
}

function updateBomberPickups(dt) {
    for (let i = bomberItems.length - 1; i >= 0; i--) {
        const item = bomberItems[i];
        item.phase += dt * 3.2;
        item.group.position.y = 0.12 + Math.sin(item.phase) * 0.12;
        item.group.rotation.y += dt * 0.8;
        const itemPos = item.group.position;
        if (Math.hypot(state.pos.x - itemPos.x, state.pos.z - itemPos.z) < 1.25) {
            if (item.type === 'flame') {
                const old = bomberUpgrade.blastRange;
                bomberUpgrade.blastRange = Math.min(7, bomberUpgrade.blastRange + 1);
                showToast(bomberUpgrade.blastRange > old ? L(`🔥 Tăng tầm bom lên ${bomberUpgrade.blastRange} ô!`, `🔥 Blast range up to ${bomberUpgrade.blastRange} tiles!`) : L('🔥 Tầm bom đã đạt tối đa!', '🔥 Blast range is maxed!'));
            } else if (item.type === 'speed') {
                const old = bomberUpgrade.moveSpeed;
                bomberUpgrade.moveSpeed = Math.min(13.5, bomberUpgrade.moveSpeed + 1.25);
                showToast(bomberUpgrade.moveSpeed > old ? L(`👟 Tăng tốc chạy: ${bomberUpgrade.moveSpeed.toFixed(1)}!`, `👟 Move speed up: ${bomberUpgrade.moveSpeed.toFixed(1)}!`) : L('👟 Tốc độ đã đạt tối đa!', '👟 Speed is maxed!'));
            } else if (item.type === 'health') {
                const previousHp = state.hp;
                state.hp = Math.min(state.maxHp, state.hp + state.maxHp * 0.2);
                const restoredHp = state.hp - previousHp;
                updateHealthHUD();
                updateBomberHealthBar(bomberPlayerHealthBar, state.hp, state.maxHp);
                sound.playStarCollect();
                showToast(restoredHp > 0
                    ? L(`💚 Hồi ${Math.ceil(restoredHp)} HP!`, `💚 Healed ${Math.ceil(restoredHp)} HP!`)
                    : L('💚 Máu đã đầy!', '💚 HP is already full!'));
            } else if (item.type === 'shield') {
                bomberUpgrade.shieldHits = Math.min(2, bomberUpgrade.shieldHits + 1);
                syncBomberShieldVisual();
                showToast(L(`🛡️ Nhặt khiên! Đỡ được ${bomberUpgrade.shieldHits} đòn đánh.`, `🛡️ Shield picked up! Blocks ${bomberUpgrade.shieldHits} hits.`));
            } else if (item.type === 'damage') {
                bomberUpgrade.damageBonus += BOMBER_BLAST_DAMAGE * 0.5;
                bomberHealthBars.forEach(bar => updateBomberHealthBarTicks(bar, bar.maxHp));
                showToast(L(`💪 Tăng sát thương bom lên ${BOMBER_BLAST_DAMAGE + bomberUpgrade.damageBonus} HP với quái và Boss!`, `💪 Bomb damage up to ${BOMBER_BLAST_DAMAGE + bomberUpgrade.damageBonus} HP against monsters and Bosses!`));
            } else {
                const old = bomberUpgrade.bombCapacity;
                bomberUpgrade.bombCapacity = Math.min(5, bomberUpgrade.bombCapacity + 1);
                showToast(bomberUpgrade.bombCapacity > old ? L(`💣 Tăng số bom đặt liên tiếp: ${bomberUpgrade.bombCapacity} quả!`, `💣 Bomb capacity up: ${bomberUpgrade.bombCapacity} at once!`) : L('💣 Số bom đồng thời đã đạt tối đa!', '💣 Bomb capacity is maxed!'));
            }
            worldGroup.remove(item.group);
            item.group.traverse(child => {
                if (child.isSprite && child.material.map) child.material.map.dispose();
                if (child.material) child.material.dispose();
                if (child.geometry) child.geometry.dispose();
            });
            bomberItems.splice(i, 1);
            updateObjectiveHUD();
        }
    }
}

function removeBomberSoftBlock(block, dropItem = false) {
    if (!block) return;
    worldGroup.remove(block.group);
    const colliderIndex = colliders.indexOf(block.collider);
    if (colliderIndex >= 0) colliders.splice(colliderIndex, 1);
    const occluderIndex = cameraOccluders.indexOf(block.collider.cameraOccluder);
    if (occluderIndex >= 0) cameraOccluders.splice(occluderIndex, 1);
    bomberSoftByCell.delete(bomberCellKey(block.col, block.row));
    const index = bomberBlocks.indexOf(block);
    if (index >= 0) bomberBlocks.splice(index, 1);
    if (dropItem && Math.random() <= 0.46) spawnBomberItem(block.col, block.row);
}

function spawnBomberBlastTile(col, row, weapon) {
    const { x, z } = bomberCellWorld(col, row);
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(3.72, 0.3, 3.72),
        new THREE.MeshBasicMaterial({ color: weapon === 'electric' ? 0x67e8f9 : 0xff8a00, transparent: true, opacity: 0.92 })
    );
    mesh.position.set(x, 0.22, z);
    worldGroup.add(mesh);
    bomberEffects.push({ mesh, life: 0.34, maxLife: 0.34 });
}

function disposeBomberBombWarning(bomb) {
    if (!bomb || !bomb.warningMarkers) return;
    bomb.warningMarkers.forEach(marker => {
        worldGroup.remove(marker);
        marker.geometry.dispose();
        marker.material.dispose();
    });
    bomb.warningMarkers.length = 0;
    bomb.warningSignature = '';
}

function getBomberBlastCells(bomb) {
    const cells = [{ col: bomb.col, row: bomb.row }];
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dc, dr] of directions) {
        for (let distance = 1; distance <= bomberUpgrade.blastRange; distance++) {
            const col = bomb.col + dc * distance;
            const row = bomb.row + dr * distance;
            if (col <= 0 || row <= 0 || col >= BOMBER_GRID_SIZE - 1 || row >= BOMBER_GRID_SIZE - 1) break;
            const key = bomberCellKey(col, row);
            if (bomberHardCells.has(key)) break;
            cells.push({ col, row });
            if (bomberSoftByCell.has(key)) break;
        }
    }
    return cells;
}

function updateBomberBombWarning(bomb) {
    if (bomb.fuse > 0.5 || bomb.fuse <= 0) {
        disposeBomberBombWarning(bomb);
        return;
    }

    const cells = getBomberBlastCells(bomb);
    const signature = cells.map(cell => bomberCellKey(cell.col, cell.row)).join('|');
    if (signature !== bomb.warningSignature) {
        disposeBomberBombWarning(bomb);
        cells.forEach(cell => {
            const { x, z } = bomberCellWorld(cell.col, cell.row);
            const marker = new THREE.Mesh(
                new THREE.PlaneGeometry(3.82, 3.82),
                new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })
            );
            marker.rotation.x = -Math.PI / 2;
            marker.position.set(x, 0.055, z);
            marker.renderOrder = 2;
            worldGroup.add(marker);
            bomb.warningMarkers.push(marker);
        });
        bomb.warningSignature = signature;
    }

    const pulse = (Math.sin(performance.now() * 0.045) + 1) * 0.5;
    bomb.warningMarkers.forEach(marker => {
        marker.material.color.setHex(pulse > 0.52 ? 0xf97316 : 0xfef08a);
        marker.material.opacity = 0.18 + pulse * 0.48;
        const scale = 0.98 + pulse * 0.025;
        marker.scale.set(scale, scale, 1);
    });
}

function spawnBomberSmokePuff(origin, direction, travelDistance) {
    const smokeColors = [0xf8fafc, 0xcbd5e1, 0x94a3b8, 0x4b5563, 0x171717];
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.42 + Math.random() * 0.28, 8, 6),
        new THREE.MeshBasicMaterial({
            color: smokeColors[Math.floor(Math.random() * smokeColors.length)],
            transparent: true,
            opacity: 0.88,
            depthWrite: false
        })
    );
    const side = new THREE.Vector3(-direction.z, 0, direction.x);
    const sideVelocity = (Math.random() - 0.5) * 7;
    const launchDuration = 0.18;
    const velocity = direction.clone().multiplyScalar(travelDistance / launchDuration);
    velocity.addScaledVector(side, sideVelocity);
    velocity.y = 1.8 + Math.random() * 3;
    mesh.position.set(origin.x + direction.x * 0.08, 0.34, origin.z + direction.z * 0.08);
    mesh.scale.setScalar(0.8 + Math.random() * 0.55);
    worldGroup.add(mesh);
    bomberEffects.push({ mesh, life: 0.75, maxLife: 0.75, velocity, launchRemaining: launchDuration, opacity: 0.88 });
}

function spawnBomberSmokeBurst(bomb, blastCells) {
    const origin = bomberCellWorld(bomb.col, bomb.row);
    for (const cell of blastCells) {
        const dx = cell.col - bomb.col;
        const dz = cell.row - bomb.row;
        if (dx === 0 && dz === 0) {
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z]) => {
                for (let i = 0; i < 3; i++) spawnBomberSmokePuff(origin, new THREE.Vector3(x, 0, z), BOMBER_TILE * (0.25 + Math.random() * 0.45));
            });
            continue;
        }
        const direction = new THREE.Vector3(dx, 0, dz).normalize();
        for (let i = 0; i < 4; i++) {
            spawnBomberSmokePuff(origin, direction, Math.hypot(dx, dz) * BOMBER_TILE * (0.8 + Math.random() * 0.2));
        }
    }
}

function spawnBomberElectricBurst(bomb, blastCells) {
    const origin = bomberCellWorld(bomb.col, bomb.row);
    const start = new THREE.Vector3(origin.x, 1.1, origin.z);
    blastCells.forEach(cell => {
        const point = bomberCellWorld(cell.col, cell.row);
        for (let i = 0; i < 2; i++) {
            const end = new THREE.Vector3(point.x + (Math.random() - 0.5) * 2, 0.5 + Math.random() * 2, point.z + (Math.random() - 0.5) * 2);
            createLightningEffect(start, end);
        }
    });
}

function bomberBodyOverlapsBlast(position, blastCells, halfWidth, halfDepth = halfWidth) {
    const blastHalf = 1.86;
    let overlapArea = 0;
    blastCells.forEach(cell => {
        const overlapX = Math.max(0, Math.min(position.x + halfWidth, cell.x + blastHalf) - Math.max(position.x - halfWidth, cell.x - blastHalf));
        const overlapZ = Math.max(0, Math.min(position.z + halfDepth, cell.z + blastHalf) - Math.max(position.z - halfDepth, cell.z - blastHalf));
        overlapArea += overlapX * overlapZ;
    });
    const bodyArea = halfWidth * halfDepth * 4;
    return overlapArea >= bodyArea / 3;
}

function explodeBomberBomb(bombIndex) {
    const bomb = bomberBombs[bombIndex];
    if (!bomb) return;
    disposeBomberBombWarning(bomb);
    worldGroup.remove(bomb.group);
    disposeBomberOverlay(bomb.group);
    bomberBombs.splice(bombIndex, 1);
    if (bomb.weapon === 'electric') sound.playLightning();
    else sound.playBombExplosion();

    const blastCells = getBomberBlastCells(bomb);
    blastCells.slice(1).forEach(cell => {
        const softBlock = bomberSoftByCell.get(bomberCellKey(cell.col, cell.row));
        if (!softBlock) return;
        removeBomberSoftBlock(softBlock, true);
        const position = bomberCellWorld(cell.col, cell.row);
        spawnImpactSparks(new THREE.Vector3(position.x, 1.4, position.z), 0xf59e0b, 12);
    });
    blastCells.forEach(cell => spawnBomberBlastTile(cell.col, cell.row, bomb.weapon));
    const blastWorld = blastCells.map(cell => ({ ...cell, ...bomberCellWorld(cell.col, cell.row) }));
    if (bomb.weapon === 'electric') spawnBomberElectricBurst(bomb, blastCells);
    else spawnBomberSmokeBurst(bomb, blastCells);
    const enemyDamage = BOMBER_BLAST_DAMAGE + bomberUpgrade.damageBonus;

    for (let i = bomberEnemies.length - 1; i >= 0; i--) {
        const enemy = bomberEnemies[i];
        if (enemy.dying) continue;
        const halfSize = enemy.isBoss ? 1.5 : 0.93;
        const hit = bomberBodyOverlapsBlast(enemy.group.position, blastWorld, halfSize);
        if (hit) {
            const previousHp = enemy.hp;
            enemy.hp = Math.max(0, enemy.hp - enemyDamage);
            const damage = previousHp - enemy.hp;
            updateBomberHealthBar(enemy.healthBar, enemy.hp, enemy.maxHp);
            showBomberDamagePopup(enemy.group.position.clone().add(new THREE.Vector3(0, enemy.isBoss ? 5.8 : 4.3, 0)), damage, '#fca5a5');
            spawnImpactSparks(enemy.group.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x86efac, enemy.hp <= 0 ? 22 : 10);
            sound.playHit(enemy.hp <= 0);
            if (enemy.hp <= 0) {
                startBomberEntityDeath(enemy);
                state.bomberKills++;
            } else {
                enemy.damageFlash = 0.36;
            }
        }
    }

    [bomberBoss, bomberBossExtra].forEach(boss => {
        if (!boss || boss.dying || !bomberBodyOverlapsBlast(boss.group.position, blastWorld, 1.5)) return;
        const previousHp = boss.hp;
        boss.hp = Math.max(0, boss.hp - enemyDamage);
        const damage = previousHp - boss.hp;
        boss.damageFlash = 0.36;
        updateBomberHealthBar(boss.healthBar, boss.hp, boss.maxHp);
        showBomberDamagePopup(boss.group.position.clone().add(new THREE.Vector3(0, 5.1, 0)), damage, '#fda4af');
        spawnImpactSparks(boss.group.position.clone().add(new THREE.Vector3(0, 2.5, 0)), 0xc084fc, 26);
        sound.playHit(boss.hp <= 0);
        showToast(L(`💥 Boss trúng bom! Còn ${boss.hp}/${boss.maxHp} HP`, `💥 Boss hit! ${boss.hp}/${boss.maxHp} HP left`));
        if (boss.hp <= 0) {
            disposeBomberBossWarning(boss);
            spawnImpactSparks(boss.group.position.clone().add(new THREE.Vector3(0, 2, 0)), 0xfacc15, 40);
            startBomberEntityDeath(boss);
        }
    });

    const playerPosition = { x: state.pos.x, z: state.pos.z };
    const playerHit = bomberBodyOverlapsBlast(playerPosition, blastWorld, 1.45);
    if (playerHit) applyPlayerDamage(BOMBER_BLAST_DAMAGE, L(`💥 Bạn đứng trong vùng nổ! Mất ${BOMBER_BLAST_DAMAGE} HP!`, `💥 You were caught in the blast! -${BOMBER_BLAST_DAMAGE} HP!`));

    // Bombs touching the blast are chain-detonated on the next update tick.
    bomberBombs.forEach(other => {
        if (blastCells.some(cell => cell.col === other.col && cell.row === other.row)) other.fuse = Math.min(other.fuse, 0.04);
    });
    updateObjectiveHUD();

    if (state.bomberStage === 1 && state.bomberKills < state.bomberEnemiesTotal) refillBomberEnemies();
    startBomberStageTransitionIfReady();
}

function createBomberWeaponModel(weapon) {
    const group = new THREE.Group();
    if (weapon === 'electric') {
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.9, 1.05, 1.4, 16),
            new THREE.MeshStandardMaterial({ color: 0x164e63, metalness: 0.65, roughness: 0.3, emissive: 0x0e7490, emissiveIntensity: 0.3 })
        );
        body.position.y = 0.8;
        body.castShadow = true;
        group.add(body);
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 1.2 }));
        core.position.y = 1.6;
        group.add(core);
        for (const x of [-0.5, 0.5]) {
            const prong = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.16), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 }));
            prong.position.set(x, 1.7, 0);
            group.add(prong);
        }
    } else {
        const shell = new THREE.Mesh(
            new THREE.SphereGeometry(1.12, 20, 16),
            new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.55, roughness: 0.3, emissive: 0x7c2d12, emissiveIntensity: 0.32 })
        );
        shell.position.y = 0.9;
        shell.castShadow = true;
        group.add(shell);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5 }));
        cap.position.y = 1.62;
        group.add(cap);
    }
    const fuse = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.38, 8), new THREE.MeshBasicMaterial({ color: weapon === 'electric' ? 0x67e8f9 : 0xfef08a }));
    fuse.position.set(0.13, 1.93, 0);
    group.add(fuse);
    group.userData.fuse = fuse;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.30, 0.09, 8, 28), new THREE.MeshBasicMaterial({ color: weapon === 'electric' ? 0x22d3ee : 0xfb923c, transparent: true, opacity: 0.85 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.1;
    group.add(ring);
    return group;
}

function placeBomberBomb() {
    if (state.screen !== 'playing' || state.matchEnded || state.isPaused || state.gameMode !== 'bomber') return;
    if (bomberBombs.length >= bomberUpgrade.bombCapacity) {
        showToast(L(`💣 Bạn chỉ có thể đặt tối đa ${bomberUpgrade.bombCapacity} bom cùng lúc!`, `💣 You can only place ${bomberUpgrade.bombCapacity} bombs at once!`));
        return;
    }
    let { col, row } = bomberWorldToCell(state.pos.x, state.pos.z);
    if (bomberCellBlocked(col, row)) {
        const nearby = [[col - 1, row], [col + 1, row], [col, row - 1], [col, row + 1]]
            .filter(([c, r]) => !bomberCellBlocked(c, r))
            .map(([c, r]) => ({ col: c, row: r, ...bomberCellWorld(c, r) }))
            .sort((a, b) => Math.hypot(a.x - state.pos.x, a.z - state.pos.z) - Math.hypot(b.x - state.pos.x, b.z - state.pos.z));
        if (!nearby.length || Math.hypot(nearby[0].x - state.pos.x, nearby[0].z - state.pos.z) > BOMBER_TILE * 0.78) return;
        col = nearby[0].col;
        row = nearby[0].row;
    }
    if (bomberBombs.some(bomb => bomb.col === col && bomb.row === row)) {
        showToast(L('💣 Ô này đã có bom, hãy di chuyển sang ô khác!', '💣 There is already a bomb here, move to another tile!'));
        return;
    }
    const cell = bomberCellWorld(col, row);
    const group = createBomberWeaponModel(state.bomberWeapon);
    group.position.set(cell.x, 0, cell.z);
    worldGroup.add(group);
    bomberBombs.push({ group, col, row, weapon: state.bomberWeapon, fuse: 2.35, phase: 0, warningMarkers: [], warningSignature: '' });
    sound.playThrow();
    showToast(L(`💣 Đã đặt bom! Chạy khỏi vùng nổ ${bomberUpgrade.blastRange} ô!`, `💣 Bomb placed! Run out of the ${bomberUpgrade.blastRange}-tile blast!`));
    updateObjectiveHUD();
}

function startBomberStageTwo() {
    if (state.matchEnded || state.bomberStage !== 1) return;
    state.bomberStage = 2;
    state.bomberTransitioning = false;
    state.bomberTimeRemaining = bomberStageDuration();
    state.bomberLastDisplayedTime = -1;
    bomberNextStageTimer = 0;
    bomberBombs.forEach(b => {
        disposeBomberBombWarning(b);
        worldGroup.remove(b.group);
        disposeBomberOverlay(b.group);
    });
    bomberBombs.length = 0;
    bomberBossExtra = null;
    if (state.bomberMapLevel >= 4) {
        const centerSpawn = bomberCellWorld(6, 5);
        state.pos.set(centerSpawn.x, 0.5, centerSpawn.z);
        state.vel.set(0, 0, 0);
        player.root.position.set(state.pos.x, state.pos.y, state.pos.z + BOMBER_PLAYER_RENDER_OFFSET_Z);
    }
    bomberBoss = createBomberMonster(11, 1, true);
    if (state.bomberMapLevel >= 4) {
        bomberBossExtra = createBomberMonster(1, 11, true);
        bomberBossExtra.attackTimer = 7.1;
        bomberBossExtra.nextAttackType = 'aoe';
    }
    const bossCount = bomberBossExtra ? 2 : 1;
    document.getElementById('hud-mode-title').textContent =
        `BOMBER ADVENTURE • MAP ${state.bomberMapId === 'map2' ? '2' : '1'} • LV ${state.bomberMapLevel}⭐ • ${L('MÀN 2', 'STAGE 2')}`;
    showToast(bossCount === 2
        ? L('👑👑 HAI BOSS XUẤT HIỆN Ở HAI GÓC! Né các đòn nổ lệch nhịp và phản công bằng bom!', '👑👑 TWO BOSSES APPEAR IN TWO CORNERS! Dodge their off-beat blasts and strike back with bombs!')
        : state.bomberMapId === 'map2'
            ? L('👑 BOSS XUẤT HIỆN! Né luồng nổ thẳng và các ô nổ ngẫu nhiên; dùng bom để phản công!', '👑 BOSS APPEARS! Dodge the straight blasts and the random tile blasts; strike back with bombs!')
            : L('👑 BOSS XUẤT HIỆN! Né luồng nổ thẳng và vùng nổ quanh Boss; dùng bom để phản công!', '👑 BOSS APPEARS! Dodge the straight blasts and the area around the Boss; strike back with bombs!'));
    updateObjectiveHUD();
}

function completeBomberMap() {
    if (state.matchEnded) return;
    state.matchEnded = true;
    const bomberHud = document.getElementById('bomber-stage-hud');
    if (bomberHud) bomberHud.classList.add('hidden');
    document.getElementById('bomber-time-progress-wrap').classList.add('hidden');
    document.getElementById('bomber-boss-health-wrap').classList.add('hidden');
    const completedLevel = state.bomberMapLevel;
    const defeatedBossCount = completedLevel >= 4 ? 2 : 1;
    state.bomberMapLevel += 1;
    state.bomberMapLevels[state.bomberMapId] = state.bomberMapLevel;
    state.completedMaps[`bomber_${state.bomberMapId}`] = true;
    state.totalStarsAllTime += 10;
    state.totalTargetsAllTime += 5;
    if (document.pointerLockElement) document.exitPointerLock?.();
    saveManager.saveNow(true);
    updateMenuStatsUI();
    const elapsedSec = Math.floor((performance.now() - state.matchStartTime) / 1000);
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const secs = String(elapsedSec % 60).padStart(2, '0');
    document.getElementById('result-emoji').textContent = '👑';
    document.getElementById('result-title').textContent = L(`CHIẾN THẮNG LEVEL ${completedLevel}!`, `LEVEL ${completedLevel} WON!`);
    document.getElementById('result-title').className = 'text-2xl font-black text-amber-300 tracking-tight';
    document.getElementById('result-desc').textContent = L(`Bạn đã hạ đủ ${state.bomberEnemiesTotal} quái nhỏ và ${defeatedBossCount} Boss. Map ${state.bomberMapId === 'map2' ? '2' : '1'} tăng lên Level ${state.bomberMapLevel}⭐!`, `You defeated all ${state.bomberEnemiesTotal} minions and ${defeatedBossCount} Boss. Map ${state.bomberMapId === 'map2' ? '2' : '1'} is now Level ${state.bomberMapLevel}⭐!`);
    document.getElementById('result-stats').textContent = L(`Thời gian: ${mins}:${secs} • Thưởng: +10 💎 +5 🎯 • Quái nhỏ đã hạ: ${state.bomberKills}/${state.bomberEnemiesTotal}`, `Time: ${mins}:${secs} • Reward: +10 💎 +5 🎯 • Minions defeated: ${state.bomberKills}/${state.bomberEnemiesTotal}`);
    beginResultPresentation('victory', 3000);
}

function bomberIsBlockedAt(x, z, halfX = BOMBER_PLAYER_HALF, halfZ = BOMBER_PLAYER_HALF) {
    // Grid-aligned AABB collision: the enlarged character is treated as a
    // square footprint. This removes the rounded-corner sliding that let
    // the player drift off the corridor center when pushing into a wall.
    const check = (key) => {
        const [col, row] = key.split(',').map(Number);
        const center = bomberCellWorld(col, row);
        const obstacleHalf = bomberHardCells.has(key) || bomberWaterCells.has(key) ? 1.94 : 1.02;
        const overlapX = Math.abs(x - center.x) < obstacleHalf + halfX - 0.015;
        const overlapZ = Math.abs(z - center.z) < obstacleHalf + halfZ - 0.015;
        return overlapX && overlapZ;
    };
    for (const key of bomberHardCells) if (check(key)) return true;
    for (const key of bomberWaterCells) if (check(key)) return true;
    for (const key of bomberSoftByCell.keys()) if (check(key)) return true;
    return false;
}

function bomberLaneOverlapRatio(position, laneCenter) {
    const laneHalf = BOMBER_TILE * 0.5;
    const bodyMin = position - BOMBER_PLAYER_HALF;
    const bodyMax = position + BOMBER_PLAYER_HALF;
    const overlap = Math.max(0, Math.min(bodyMax, laneCenter + laneHalf) - Math.max(bodyMin, laneCenter - laneHalf));
    return overlap / (BOMBER_PLAYER_HALF * 2);
}

function moveBomberAxis(axis, amount) {
    if (Math.abs(amount) < 0.0001) return;
    const start = state.pos[axis];
    const otherAxis = axis === 'x' ? 'z' : 'x';
    const other = state.pos[otherAxis];
    const target = start + amount;
    const isBlocked = value => axis === 'x'
        ? bomberIsBlockedAt(value, other)
        : bomberIsBlockedAt(other, value);
    if (!isBlocked(target)) {
        state.pos[axis] = target;
        return;
    }
    let low = 0;
    let high = 1;
    for (let i = 0; i < 10; i++) {
        const mid = (low + high) * 0.5;
        if (isBlocked(start + amount * mid)) high = mid;
        else low = mid;
    }
    state.pos[axis] = start + amount * low;
}

function updateBomberPlayerPhysics(dt) {
    if (bomberIntroActive) {
        state.vel.set(0, 0, 0);
        player.root.position.set(state.pos.x, state.pos.y, state.pos.z + BOMBER_PLAYER_RENDER_OFFSET_Z);
        player.root.rotation.y = state.rotationY;
        return 0;
    }

    const inputX = (state.keys.d ? 1 : 0) - (state.keys.a ? 1 : 0) + state.joyVec.x;
    const inputZ = (state.keys.s ? 1 : 0) - (state.keys.w ? 1 : 0) + state.joyVec.y;
    let moveX = 0;
    let moveZ = 0;

    // Strict four-direction input. Never apply movement on two axes at once.
    if (Math.abs(inputX) > 0.16 || Math.abs(inputZ) > 0.16) {
        if (Math.abs(inputX) > Math.abs(inputZ)) moveX = Math.sign(inputX);
        else moveZ = Math.sign(inputZ);
    }

    const speed = bomberUpgrade.moveSpeed;
    const beforeX = state.pos.x;
    const beforeZ = state.pos.z;
    const snapSpeed = Math.max(speed * 1.6, 11);
    const centerTolerance = 0.025;

    if (moveX !== 0) {
        // Horizontal travel is only allowed on the exact centerline of a row.
        const row = THREE.MathUtils.clamp(Math.round((state.pos.z - BOMBER_ORIGIN) / BOMBER_TILE), 1, BOMBER_GRID_SIZE - 2);
        const centerZ = bomberCellWorld(1, row).z;
        const offsetZ = centerZ - state.pos.z;
        if (Math.abs(offsetZ) > centerTolerance) {
            const alignStep = Math.sign(offsetZ) * Math.min(Math.abs(offsetZ), snapSpeed * dt);
            const nextZ = state.pos.z + alignStep;
            const enteredLane = bomberLaneOverlapRatio(state.pos.z, centerZ) >= 0.75;
            const alignHalfZ = enteredLane ? BOMBER_PLAYER_HALF * 0.25 : BOMBER_PLAYER_HALF;
            // If a block prevents centering, don't let horizontal input
            // produce a diagonal scrape along its corner.
            if (!bomberIsBlockedAt(state.pos.x, nextZ, BOMBER_PLAYER_HALF, alignHalfZ)) state.pos.z = nextZ;
        } else {
            state.pos.z = centerZ;
            moveBomberAxis('x', moveX * speed * dt);
        }
    } else if (moveZ !== 0) {
        // Vertical travel is only allowed on the exact centerline of a column.
        const col = THREE.MathUtils.clamp(Math.round((state.pos.x - BOMBER_ORIGIN) / BOMBER_TILE), 1, BOMBER_GRID_SIZE - 2);
        const centerX = bomberCellWorld(col, 1).x;
        const offsetX = centerX - state.pos.x;
        if (Math.abs(offsetX) > centerTolerance) {
            const alignStep = Math.sign(offsetX) * Math.min(Math.abs(offsetX), snapSpeed * dt);
            const nextX = state.pos.x + alignStep;
            const enteredLane = bomberLaneOverlapRatio(state.pos.x, centerX) >= 0.75;
            const alignHalfX = enteredLane ? BOMBER_PLAYER_HALF * 0.25 : BOMBER_PLAYER_HALF;
            if (!bomberIsBlockedAt(nextX, state.pos.z, alignHalfX, BOMBER_PLAYER_HALF)) state.pos.x = nextX;
        } else {
            state.pos.x = centerX;
            moveBomberAxis('z', moveZ * speed * dt);
        }
    }

    state.pos.y = 0.5;
    state.vel.set((state.pos.x - beforeX) / Math.max(dt, 0.0001), 0, (state.pos.z - beforeZ) / Math.max(dt, 0.0001));
    const horizontalSpeed = Math.hypot(state.vel.x, state.vel.z);
    if (horizontalSpeed > 0.1) {
        const targetAngle = Math.atan2(-state.vel.x, -state.vel.z);
        let diff = targetAngle - state.rotationY;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        state.rotationY += diff * (1 - Math.exp(-72 * dt));
    }

    updateBomberWorld(dt);
    player.root.position.set(state.pos.x, state.pos.y, state.pos.z + BOMBER_PLAYER_RENDER_OFFSET_Z);
    player.root.rotation.y = state.rotationY;
    return horizontalSpeed;
}

function disposeBomberBossWarning(boss) {
    if (!boss || !boss.attackVisual) return;
    worldGroup.remove(boss.attackVisual);
    boss.attackVisual.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
            else child.material.dispose();
        }
    });
    boss.attackVisual = null;
}

function startBomberBossLineWarning(boss) {
    const origin = new THREE.Vector3(boss.group.position.x, 0.18, boss.group.position.z);
    const playerDir = new THREE.Vector3(state.pos.x - origin.x, 0, state.pos.z - origin.z);
    if (playerDir.lengthSq() < 0.01) playerDir.set(1, 0, 0);
    playerDir.normalize();
    const edge = 21.6;
    const tx = Math.abs(playerDir.x) < 0.0001 ? Infinity : (playerDir.x > 0 ? edge - origin.x : -edge - origin.x) / playerDir.x;
    const tz = Math.abs(playerDir.z) < 0.0001 ? Infinity : (playerDir.z > 0 ? edge - origin.z : -edge - origin.z) / playerDir.z;
    const length = Math.max(4, Math.min(60, tx > 0 ? tx : Infinity, tz > 0 ? tz : Infinity));
    const group = new THREE.Group();
    const beam = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.14, length),
        new THREE.MeshBasicMaterial({ color: 0xfb315f, transparent: true, opacity: 0.42, depthWrite: false })
    );
    beam.position.set(0, 0, 0);
    group.add(beam);
    const core = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.18, length),
        new THREE.MeshBasicMaterial({ color: 0xffd2dc, transparent: true, opacity: 0.62, depthWrite: false })
    );
    group.add(core);
    group.position.set(origin.x + playerDir.x * length * 0.5, 0.2, origin.z + playerDir.z * length * 0.5);
    group.rotation.y = Math.atan2(playerDir.x, playerDir.z);
    worldGroup.add(group);
    boss.attackOrigin = origin.clone();
    boss.attackDirection = playerDir.clone();
    boss.attackLength = length;
    boss.attackVisual = group;
    boss.attackType = 'line';
    boss.attackPhase = 'warning';
    boss.attackTimer = 1.15;
    showToast(L('👑 BOSS: Sắp phóng luồng nổ thẳng! Né khỏi đường màu đỏ!', '👑 BOSS: Straight blast incoming! Get off the red line!'));
}

function startBomberBossAoeWarning(boss) {
    const group = new THREE.Group();
    if (state.bomberMapId === 'map2') {
        const candidates = [[], []];
        for (let row = 1; row < BOMBER_GRID_SIZE - 1; row++) {
            for (let col = 1; col < BOMBER_GRID_SIZE - 1; col++) {
                if (!bomberCellBlocked(col, row)) candidates[(col + row) % 2].push({ col, row });
            }
        }
        const available = candidates.filter(cells => cells.length >= 12);
        if (!available.length) throw new Error('Bomber map 2 needs at least 12 separate empty path cells for the boss attack');
        const cells = available[Math.floor(Math.random() * available.length)];
        for (let i = cells.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [cells[i], cells[j]] = [cells[j], cells[i]];
        }
        boss.attackCells = cells.slice(0, 12).map(cell => ({ ...cell, ...bomberCellWorld(cell.col, cell.row) }));
        boss.attackCells.forEach(cell => {
            const marker = new THREE.Mesh(
                new THREE.PlaneGeometry(3.72, 3.72),
                new THREE.MeshBasicMaterial({ color: 0xff354d, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
            );
            marker.rotation.x = -Math.PI / 2;
            marker.position.set(cell.x, 0.14, cell.z);
            group.add(marker);
        });
        worldGroup.add(group);
        boss.attackVisual = group;
        boss.attackType = 'cells';
        boss.attackPhase = 'warning';
        boss.attackTimer = 1.3;
        showToast(L('👑 BOSS: 12 ô sắp phát nổ! Né khỏi các ô màu đỏ!', '👑 BOSS: 12 tiles about to blow! Get off the red tiles!'));
        return;
    }
    const disk = new THREE.Mesh(
        new THREE.CircleGeometry(BOMBER_BOSS_AOE_RADIUS, 48),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.20, side: THREE.DoubleSide, depthWrite: false })
    );
    disk.rotation.x = -Math.PI / 2;
    disk.position.y = 0.11;
    group.add(disk);
    const ring = new THREE.Mesh(
        new THREE.RingGeometry(BOMBER_BOSS_AOE_RADIUS - 0.5, BOMBER_BOSS_AOE_RADIUS - 0.05, 48),
        new THREE.MeshBasicMaterial({ color: 0xff354d, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.16;
    group.add(ring);
    group.position.set(boss.group.position.x, 0, boss.group.position.z);
    worldGroup.add(group);
    boss.attackOrigin = new THREE.Vector3(boss.group.position.x, 0, boss.group.position.z);
    boss.attackVisual = group;
    boss.attackType = 'aoe';
    boss.attackPhase = 'warning';
    boss.attackTimer = 1.3;
    showToast(L('👑 BOSS: Sắp phát nổ diện rộng! Lùi xa khỏi vùng đỏ!', '👑 BOSS: Wide blast incoming! Back away from the red zone!'));
}

function spawnBomberBossLineFlash(origin, direction, length) {
    for (const [width, height, color, opacity] of [
        [3.7, 0.28, 0xfb315f, 0.32],
        [1.35, 0.38, 0xff527b, 0.65],
        [0.42, 0.42, 0xffffff, 1]
    ]) {
        const beam = new THREE.Mesh(
            new THREE.BoxGeometry(width, height, length),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
        );
        beam.position.set(origin.x + direction.x * length * 0.5, 1.15, origin.z + direction.z * length * 0.5);
        beam.rotation.y = Math.atan2(direction.x, direction.z);
        worldGroup.add(beam);
        bomberEffects.push({ mesh: beam, life: 0.4, maxLife: 0.4, opacity });
    }
}

function spawnBomberBossElectricCell(cell) {
    spawnBomberBlastTile(cell.col, cell.row, 'electric');
    for (let i = 0; i < 3; i++) {
        const start = new THREE.Vector3(cell.x + (Math.random() - 0.5) * 2, 3.2, cell.z + (Math.random() - 0.5) * 2);
        const end = new THREE.Vector3(cell.x + (Math.random() - 0.5) * 3, 0.35, cell.z + (Math.random() - 0.5) * 3);
        createLightningEffect(start, end, true);
    }
}

function spawnBomberBossSmokeBurst(center) {
    for (let i = 0; i < 24; i++) {
        const angle = i * Math.PI * 2 / 24;
        const direction = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
        for (let j = 0; j < 4; j++) {
            spawnBomberSmokePuff(center, direction, BOMBER_BOSS_AOE_RADIUS * (0.25 + Math.random() * 0.75));
        }
    }
}

function updateBomberBossAbilities(boss, dt) {
    if (!boss || boss.dying || state.bomberStage !== 2 || state.matchEnded) return;
    if (boss.attackPhase === 'idle') {
        boss.attackTimer -= dt;
        if (boss.attackTimer <= 0) {
            if (boss.nextAttackType === 'line') {
                startBomberBossLineWarning(boss);
                boss.nextAttackType = 'aoe';
            } else {
                startBomberBossAoeWarning(boss);
                boss.nextAttackType = 'line';
            }
        }
        return;
    }

    boss.attackTimer -= dt;
    if (boss.attackVisual) {
        const pulse = 0.78 + Math.sin(performance.now() * 0.018) * 0.18;
        if (boss.attackType === 'line') boss.attackVisual.scale.set(1, 1, pulse);
        boss.attackVisual.children.forEach(child => {
            if (child.material) child.material.opacity = (boss.attackType === 'line' ? 0.34 : 0.20) + Math.max(0, Math.sin(performance.now() * 0.02)) * 0.35;
        });
    }
    if (boss.attackTimer > 0) return;

    if (boss.attackType === 'line') {
        const relative = new THREE.Vector3(state.pos.x - boss.attackOrigin.x, 0, state.pos.z - boss.attackOrigin.z);
        const along = relative.dot(boss.attackDirection);
        const across = Math.abs(relative.x * boss.attackDirection.z - relative.z * boss.attackDirection.x);
        spawnBomberBossLineFlash(boss.attackOrigin, boss.attackDirection, boss.attackLength);
        sound.playShoot();
        if (along > 0.6 && along < boss.attackLength && across < 2.15) {
            applyPlayerDamage(26, L('💥 Boss phóng luồng nổ thẳng! Mất 26 HP!', '💥 The Boss fired a straight blast! -26 HP!'));
        }
    } else if (boss.attackType === 'cells') {
        boss.attackCells.forEach(spawnBomberBossElectricCell);
        sound.playLightning();
        if (bomberBodyOverlapsBlast(state.pos, boss.attackCells, 1.45)) {
            applyPlayerDamage(30, L('💥 Boss cho nổ các ô ngẫu nhiên! Mất 30 HP!', '💥 The Boss blew up random tiles! -30 HP!'));
        }
        boss.attackCells = null;
    } else {
        const center = boss.attackOrigin;
        const distance = Math.hypot(state.pos.x - center.x, state.pos.z - center.z);
        const blast = new THREE.Mesh(
            new THREE.CylinderGeometry(BOMBER_BOSS_AOE_RADIUS, BOMBER_BOSS_AOE_RADIUS, 0.22, 40),
            new THREE.MeshBasicMaterial({ color: 0xff7a18, transparent: true, opacity: 0.85, depthWrite: false })
        );
        blast.position.set(center.x, 0.25, center.z);
        worldGroup.add(blast);
        bomberEffects.push({ mesh: blast, life: 0.34, maxLife: 0.34 });
        spawnBomberBossSmokeBurst(center);
        sound.playBombExplosion();
        spawnImpactSparks(new THREE.Vector3(center.x, 1.2, center.z), 0xfb7185, 32);
        if (distance <= BOMBER_BOSS_AOE_RADIUS) applyPlayerDamage(30, L('💥 Boss phát nổ diện rộng! Mất 30 HP!', '💥 The Boss unleashed a wide blast! -30 HP!'));
    }
    disposeBomberBossWarning(boss);
    boss.attackPhase = 'idle';
    boss.attackTimer = 3.4;
}

function updateBomberVisuals(dt) {
    const time = performance.now() * 0.001;
    if (bomberWaterWaves.length) updateBomberWater(time);
    if (bomberPlayerFootprint) {
        bomberPlayerFootprint.position.set(state.pos.x, 0, state.pos.z + BOMBER_PLAYER_RENDER_OFFSET_Z);
    }
    if (bomberShieldAura && state.gameMode === 'bomber') {
        bomberShieldAura.rotation.y += dt * 1.6;
        bomberShieldAura.rotation.x = Math.sin(time * 1.4) * 0.08;
    }
    updateBomberSpawnFades(dt);
    if (bomberIntroActive) {
        bomberIntroElapsed += dt;
        if (bomberIntroElapsed >= 1) {
            bomberIntroElapsed = 1;
            bomberIntroActive = false;
        }
    }
    updateBomberDeathAnimations(dt);
    for (const block of bomberBlocks) {
        const foliage = block.group.userData.swayGroup;
        if (!foliage) continue;
        const phase = block.group.userData.swayPhase;
        foliage.rotation.z = Math.sin(time * 1.7 + phase) * 0.035;
        foliage.rotation.x = Math.cos(time * 1.3 + phase) * 0.025;
    }

    for (let i = bomberEffects.length - 1; i >= 0; i--) {
        const effect = bomberEffects[i];
        effect.life -= dt;
        if (effect.velocity) {
            const travelTime = Math.min(dt, effect.launchRemaining);
            if (travelTime > 0) {
                effect.mesh.position.addScaledVector(effect.velocity, travelTime);
                effect.launchRemaining -= travelTime;
            }
            if (effect.launchRemaining <= 0) {
                effect.velocity.set(0, 0.65, 0);
                effect.mesh.position.y += dt * 0.65;
            }
            effect.mesh.scale.addScalar(dt * 0.8);
        }
        const opacity = effect.opacity !== undefined ? effect.opacity : 0.92;
        effect.mesh.material.opacity = Math.max(0, effect.life / effect.maxLife) * opacity;
        if (effect.life <= 0) {
            worldGroup.remove(effect.mesh);
            effect.mesh.geometry.dispose();
            effect.mesh.material.dispose();
            bomberEffects.splice(i, 1);
        }
    }

    updateBomberPlayerDeathAnimation(dt);
    if (state.gameMode === 'bomber' && !bomberPlayerDeathAnimation && !state.matchEnded) {
        if (bomberPlayerFlashTimer > 0) {
            bomberPlayerFlashTimer = Math.max(0, bomberPlayerFlashTimer - dt);
            player.root.visible = Math.floor(bomberPlayerFlashTimer * 16) % 2 === 0;
        } else {
            player.root.visible = true;
        }
    }
    if (bomberGameOverModalTimer > 0) {
        bomberGameOverModalTimer = Math.max(0, bomberGameOverModalTimer - dt);
        if (bomberGameOverModalTimer === 0) {
            document.getElementById('result-modal').classList.remove('hidden');
        }
    }

    for (const bar of bomberHealthBars) {
        const owner = bar.ownerGroup.position;
        bar.group.position.set(owner.x, owner.y + bar.offsetY, owner.z + 0.18);
        bar.group.quaternion.copy(bomberCamera.quaternion);
    }

    for (let i = bomberDamagePopups.length - 1; i >= 0; i--) {
        const popup = bomberDamagePopups[i];
        popup.life -= dt;
        popup.sprite.position.y += dt * 1.15;
        popup.sprite.material.opacity = Math.max(0, popup.life / popup.duration);
        if (popup.life <= 0) {
            worldGroup.remove(popup.sprite);
            disposeBomberOverlay(popup.sprite);
            bomberDamagePopups.splice(i, 1);
        }
    }
}

function updateBomberWorld(dt) {
    if (state.gameMode !== 'bomber' || state.screen !== 'playing' || state.matchEnded) return;

    // Each stage has its own level-dependent countdown. The short inter-stage
    // transition is not charged against either stage's play time.
    const deathSequenceInProgress =
        (state.bomberStage === 2 && [bomberBoss, bomberBossExtra].filter(Boolean).length > 0 &&
            [bomberBoss, bomberBossExtra].filter(Boolean).every(boss => boss.dying)) ||
        (state.bomberStage === 1 && state.bomberKills >= state.bomberEnemiesTotal);
    if (!state.bomberTransitioning && !deathSequenceInProgress) {
        state.bomberTimeRemaining = Math.max(0, state.bomberTimeRemaining - dt);
        const shownSecond = Math.ceil(state.bomberTimeRemaining);
        if (shownSecond !== state.bomberLastDisplayedTime) {
            state.bomberLastDisplayedTime = shownSecond;
            updateBomberStageHUD();
        }
        if (state.bomberTimeRemaining <= 0) {
            triggerGameOver();
            return;
        }
    }

    updateBomberPickups(dt);
    for (let i = bomberBombs.length - 1; i >= 0; i--) {
        const bomb = bomberBombs[i];
        bomb.fuse -= dt;
        bomb.phase += dt * 14;
        updateBomberBombWarning(bomb);
        const pulse = 1 + Math.max(0, Math.sin(bomb.phase)) * 0.1;
        bomb.group.scale.setScalar(pulse);
        bomb.group.rotation.y += dt * 1.8;
        bomb.group.userData.fuse.material.color.setHex(Math.sin(bomb.phase * 1.7) > 0 ? 0xffffff : bomb.weapon === 'electric' ? 0x22d3ee : 0xf97316);
        if (bomb.fuse <= 0) explodeBomberBomb(i);
    }

    if (state.bomberStage === 1 && !state.bomberTransitioning && bomberEnemies.length < Math.min(8, state.bomberEnemiesTotal - state.bomberKills)) {
        refillBomberEnemies();
    }
    bomberEnemies.forEach(enemy => updateBomberChaser(enemy, dt, false));
    [bomberBoss, bomberBossExtra].forEach(boss => {
        if (!boss) return;
        updateBomberBossAbilities(boss, dt);
        updateBomberChaser(boss, dt, true);
    });

    startBomberStageTransitionIfReady();

    if (state.bomberTransitioning) {
        bomberNextStageTimer -= dt;
        if (bomberNextStageTimer <= 0) startBomberStageTwo();
    }
}
