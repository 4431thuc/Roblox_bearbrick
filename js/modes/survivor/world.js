'use strict';
// Sinh tồn — map vô tận: RNG theo chunk, sông/đường/cầu, cây cối InstancedMesh, gộp geometry quái, nền cỏ, nạp/xóa chunk quanh nhân vật.

// ---------- tiện ích ----------
function survRng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function survHash(x, z, salt) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(salt | 0, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
}
function survRiverZ(band, x) {
    return band * SURV_RIVER_SPACING + 40 + 22 * Math.sin(x / 64 + band * 1.9) + 9 * Math.sin(x / 21 + band * 0.7);
}
function survInRiver(x, z) {
    const band = Math.round((z - 40) / SURV_RIVER_SPACING);
    return Math.abs(z - survRiverZ(band, x)) < SURV_RIVER_HALF;
}
function survNearRoadOrRiver(x, z, margin) {
    const roadX = Math.round(x / SURV_ROAD_SPACING) * SURV_ROAD_SPACING;
    if (Math.abs(x - roadX) < SURV_ROAD_HALF + margin) return true;
    const band = Math.floor(z / SURV_RIVER_SPACING);
    const roadZ = band * SURV_RIVER_SPACING + 170;
    if (Math.abs(z - roadZ) < SURV_ROAD_HALF + margin) return true;
    for (const b of [band - 1, band, band + 1]) {
        if (Math.abs(z - survRiverZ(b, x)) < SURV_BANK_HALF + margin) return true;
    }
    return false;
}

// Gộp nhiều khối có màu thành 1 geometry (vertex color) để mỗi quái chỉ tốn 1 draw call.
function survMergeParts(parts) {
    const positions = [];
    const normals = [];
    const colors = [];
    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const color = new THREE.Color();
    parts.forEach(([geo, hex, pos, rot = [0, 0, 0], scl = [1, 1, 1]]) => {
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        euler.set(rot[0], rot[1], rot[2]);
        quat.setFromEuler(euler);
        matrix.compose(new THREE.Vector3(pos[0], pos[1], pos[2]), quat, new THREE.Vector3(scl[0], scl[1], scl[2]));
        g.applyMatrix4(matrix);
        const pa = g.attributes.position.array;
        const na = g.attributes.normal.array;
        color.setHex(hex);
        for (let i = 0; i < pa.length; i++) { positions.push(pa[i]); normals.push(na[i]); }
        for (let i = 0; i < pa.length / 3; i++) colors.push(color.r, color.g, color.b);
        g.dispose();
        geo.dispose();
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    out.computeBoundingSphere();
    return out;
}

function survBox(w, h, d) { return new THREE.BoxGeometry(w, h, d); }

function buildSurvivorEnemyGeometries() {
    const B = survBox;
    const geo = {};
    geo.walker = survMergeParts([
        [B(0.3, 0.55, 0.34), 0x292524, [-0.24, 0.28, 0]],
        [B(0.3, 0.55, 0.34), 0x292524, [0.24, 0.28, 0]],
        [B(1.0, 0.85, 0.68), 0x92400e, [0, 0.95, 0]],
        [B(1.06, 0.15, 0.72), 0x1c1917, [0, 0.62, 0]],
        [B(0.9, 0.76, 0.78), 0xe7e5e4, [0, 1.74, 0]],
        [B(0.96, 0.22, 0.84), 0x111827, [0, 1.8, 0]],
        [B(0.56, 0.1, 0.06), 0xef4444, [0, 1.8, -0.43]],
        [B(0.24, 0.24, 0.14), 0xe7e5e4, [-0.34, 2.2, 0]],
        [B(0.24, 0.24, 0.14), 0xe7e5e4, [0.34, 2.2, 0]],
        [B(0.18, 1.0, 0.18), 0x78350f, [0.68, 1.1, -0.3], [-0.6, 0, 0]],
        [B(0.3, 0.34, 0.3), 0x57534e, [0.68, 1.5, -0.62], [-0.6, 0, 0]]
    ]);
    geo.runner = survMergeParts([
        [B(0.2, 0.55, 0.2), 0x292524, [-0.24, 0.28, -0.5]],
        [B(0.2, 0.55, 0.2), 0x292524, [0.24, 0.28, -0.5]],
        [B(0.2, 0.55, 0.2), 0x292524, [-0.24, 0.28, 0.5]],
        [B(0.2, 0.55, 0.2), 0x292524, [0.24, 0.28, 0.5]],
        [B(0.74, 0.62, 1.55), 0x57534e, [0, 0.82, 0]],
        [B(0.76, 0.1, 0.95), 0x991b1b, [0, 1.16, 0.1]],
        [B(0.64, 0.58, 0.66), 0x44403c, [0, 1.08, -0.98]],
        [B(0.36, 0.3, 0.42), 0x292524, [0, 0.97, -1.42]],
        [B(0.44, 0.09, 0.05), 0xef4444, [0, 1.18, -1.32]],
        [new THREE.ConeGeometry(0.13, 0.34, 4), 0x44403c, [-0.19, 1.5, -0.92]],
        [new THREE.ConeGeometry(0.13, 0.34, 4), 0x44403c, [0.19, 1.5, -0.92]],
        [B(0.17, 0.17, 0.78), 0x57534e, [0, 1.05, 1.0], [0.55, 0, 0]]
    ]);
    geo.archer = survMergeParts([
        [new THREE.CylinderGeometry(0.36, 0.62, 1.3, 8), 0x6d28d9, [0, 0.65, 0]],
        [B(0.8, 0.12, 0.6), 0xfacc15, [0, 1.06, 0]],
        [B(0.74, 0.64, 0.64), 0xfde68a, [0, 1.64, 0]],
        [B(0.44, 0.09, 0.05), 0x111827, [0, 1.68, -0.33]],
        [new THREE.ConeGeometry(0.82, 0.48, 10), 0xd6b25e, [0, 2.18, 0]],
        [new THREE.TorusGeometry(0.55, 0.045, 4, 12, Math.PI), 0x7c2d12, [0.6, 1.15, -0.28], [0, Math.PI / 2, Math.PI / 2]]
    ]);
    geo.brute = survMergeParts([
        [B(0.5, 0.8, 0.55), 0x1c1917, [-0.4, 0.4, 0]],
        [B(0.5, 0.8, 0.55), 0x1c1917, [0.4, 0.4, 0]],
        [B(1.6, 1.35, 1.05), 0x7f1d1d, [0, 1.45, 0]],
        [B(1.7, 0.22, 1.1), 0xfacc15, [0, 0.92, 0]],
        [B(0.45, 1.1, 0.5), 0x166534, [-1.05, 1.45, 0]],
        [B(0.45, 1.1, 0.5), 0x166534, [1.05, 1.45, 0]],
        [B(1.05, 0.92, 0.95), 0x15803d, [0, 2.6, 0]],
        [B(0.7, 0.12, 0.06), 0xfde047, [0, 2.66, -0.49]],
        [new THREE.ConeGeometry(0.16, 0.5, 6), 0xf5f5f4, [-0.42, 3.2, 0], [0, 0, 0.35]],
        [new THREE.ConeGeometry(0.16, 0.5, 6), 0xf5f5f4, [0.42, 3.2, 0], [0, 0, -0.35]],
        [B(0.2, 1.6, 0.2), 0x57534e, [1.3, 1.6, -0.4], [-0.5, 0, 0]],
        [B(0.85, 0.6, 0.14), 0xa8a29e, [1.3, 2.25, -0.85], [-0.5, 0, 0]]
    ]);
    geo.exploder = survMergeParts([
        [new THREE.SphereGeometry(0.72, 12, 10), 0x1f2937, [0, 0.95, 0]],
        [B(0.5, 0.12, 0.06), 0xfb923c, [0, 1.12, -0.68]],
        [new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6), 0xa8a29e, [0, 1.8, 0]],
        [new THREE.SphereGeometry(0.12, 8, 6), 0xfde047, [0, 2.04, 0]],
        [B(0.26, 0.24, 0.36), 0x111827, [-0.3, 0.12, 0]],
        [B(0.26, 0.24, 0.36), 0x111827, [0.3, 0.12, 0]]
    ]);
    const dragonHead = (body, accent, horn) => survMergeParts([
        [B(0.86, 0.62, 1.0), body, [0, 0, 0]],
        [B(0.62, 0.32, 0.62), body, [0, -0.1, -0.72]],
        [B(0.58, 0.14, 0.6), accent, [0, -0.34, -0.6]],
        [B(0.62, 0.1, 0.06), 0xfde047, [0, 0.12, -0.51]],
        [new THREE.ConeGeometry(0.09, 0.62, 5), horn, [-0.26, 0.48, 0.25], [-0.7, 0, 0]],
        [new THREE.ConeGeometry(0.09, 0.62, 5), horn, [0.26, 0.48, 0.25], [-0.7, 0, 0]],
        [B(0.06, 0.06, 0.8), horn, [-0.4, -0.12, -0.6], [0, 0.5, 0]],
        [B(0.06, 0.06, 0.8), horn, [0.4, -0.12, -0.6], [0, -0.5, 0]]
    ]);
    const dragonSeg = (body, accent, fin) => survMergeParts([
        [new THREE.SphereGeometry(0.46, 10, 8), body, [0, 0, 0]],
        [new THREE.SphereGeometry(0.3, 8, 6), accent, [0, -0.2, 0], [0, 0, 0], [1.2, 0.8, 1.2]],
        [new THREE.ConeGeometry(0.12, 0.42, 4), fin, [0, 0.48, 0]]
    ]);
    geo.dragonHead = dragonHead(0x16a34a, 0xfacc15, 0xfde68a);
    geo.dragonSeg = dragonSeg(0x15803d, 0xfde68a, 0xf59e0b);
    geo.bossDragonHead = dragonHead(0xdc2626, 0xfacc15, 0xfde047);
    geo.bossDragonSeg = dragonSeg(0xb91c1c, 0xfbbf24, 0xfde047);
    geo.boss_tiger = survMergeParts([
        [B(0.24, 0.6, 0.24), 0xc2410c, [-0.26, 0.3, -0.55]],
        [B(0.24, 0.6, 0.24), 0xc2410c, [0.26, 0.3, -0.55]],
        [B(0.24, 0.6, 0.24), 0xc2410c, [-0.26, 0.3, 0.55]],
        [B(0.24, 0.6, 0.24), 0xc2410c, [0.26, 0.3, 0.55]],
        [B(0.82, 0.66, 1.6), 0xea580c, [0, 0.88, 0]],
        [B(0.84, 0.12, 0.16), 0x111827, [0, 1.2, -0.45]],
        [B(0.84, 0.12, 0.16), 0x111827, [0, 1.2, 0.05]],
        [B(0.84, 0.12, 0.16), 0x111827, [0, 1.2, 0.5]],
        [B(0.8, 0.7, 0.72), 0xf97316, [0, 1.2, -1.05]],
        [B(0.46, 0.3, 0.36), 0xfef3c7, [0, 1.02, -1.5]],
        [B(0.5, 0.1, 0.05), 0xfde047, [0, 1.36, -1.42]],
        [B(0.22, 0.24, 0.12), 0xea580c, [-0.28, 1.65, -1.0]],
        [B(0.22, 0.24, 0.12), 0xea580c, [0.28, 1.65, -1.0]],
        [B(0.34, 0.06, 0.05), 0x111827, [0, 1.58, -1.42]],
        [B(0.16, 0.16, 0.9), 0xf97316, [0, 1.15, 1.1], [0.7, 0, 0]],
        [new THREE.CylinderGeometry(0.34, 0.4, 0.22, 6), 0xfacc15, [0, 1.68, -1.05]]
    ]);
    geo.boss_demon = survMergeParts([
        [B(0.5, 0.8, 0.55), 0x1e1b4b, [-0.4, 0.4, 0]],
        [B(0.5, 0.8, 0.55), 0x1e1b4b, [0.4, 0.4, 0]],
        [B(1.6, 1.4, 1.05), 0x4c1d95, [0, 1.5, 0]],
        [B(1.7, 0.22, 1.1), 0x111827, [0, 0.95, 0]],
        [B(0.45, 1.1, 0.5), 0x312e81, [-1.05, 1.5, 0]],
        [B(0.45, 1.1, 0.5), 0x312e81, [1.05, 1.5, 0]],
        [B(1.05, 0.92, 0.95), 0x1e1b4b, [0, 2.65, 0]],
        [B(0.72, 0.12, 0.06), 0xe879f9, [0, 2.7, -0.49]],
        [new THREE.ConeGeometry(0.17, 0.75, 6), 0xf5f5f4, [-0.46, 3.3, 0], [0, 0, 0.45]],
        [new THREE.ConeGeometry(0.17, 0.75, 6), 0xf5f5f4, [0.46, 3.3, 0], [0, 0, -0.45]],
        [new THREE.CylinderGeometry(0.5, 0.56, 0.2, 8), 0xfacc15, [0, 3.18, 0]],
        [B(0.16, 2.4, 0.16), 0x0f172a, [1.32, 1.7, -0.2]],
        [new THREE.OctahedronGeometry(0.34), 0xe879f9, [1.32, 3.05, -0.2]]
    ]);
    return geo;
}

function createSurvivorGfx() {
    const theme = surv.cfg.theme;
    const gfx = {
        enemyGeo: buildSurvivorEnemyGeometries(),
        enemyMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.08 }),
        trunkGeo: new THREE.CylinderGeometry(0.22, 0.32, 1.7, 6),
        crownGeo: new THREE.IcosahedronGeometry(1.35, 0),
        pineGeo: new THREE.ConeGeometry(1.25, 2.9, 7),
        bushGeo: new THREE.IcosahedronGeometry(0.85, 0),
        rockGeo: new THREE.DodecahedronGeometry(0.6, 0),
        flowerGeo: new THREE.BoxGeometry(0.22, 0.22, 0.22),
        plantMat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, flatShading: true }),
        trunkMat: new THREE.MeshStandardMaterial({ color: theme.trunk, roughness: 0.9 }),
        roadMat: new THREE.MeshStandardMaterial({ color: theme.road, roughness: 0.95 }),
        roadEdgeMat: new THREE.MeshStandardMaterial({ color: theme.roadEdge, roughness: 0.95 }),
        sandMat: new THREE.MeshStandardMaterial({ color: theme.sand, roughness: 0.95 }),
        waterMat: null,
        plankMat: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 }),
        railMat: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 }),
        orbGeo: new THREE.OctahedronGeometry(0.3, 0),
        orbMats: [
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.2 }),
            new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 1.2 }),
            new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xa21caf, emissiveIntensity: 1.3 })
        ],
        discGeo: new THREE.CircleGeometry(1, 28),
        playerHpMat: new THREE.MeshBasicMaterial({ color: 0x4ade80, depthTest: false, transparent: true }),
        armorBarMat: new THREE.MeshBasicMaterial({ color: 0x93c5fd, depthTest: false, transparent: true }),
        armorPlateGeo: new THREE.BoxGeometry(0.5, 0.9, 0.14),
        armorPlateMat: new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x3b82f6, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.25, transparent: true, opacity: 0.85 }),
        sphereGeo: new THREE.SphereGeometry(1, 14, 10),
        coneGeo: new THREE.ConeGeometry(0.5, 1, 6),
        ringGeo: new THREE.TorusGeometry(1, 0.08, 6, 40),
        cylGeo: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true),
        boxGeo: new THREE.BoxGeometry(1, 1, 1),
        barBgMat: new THREE.MeshBasicMaterial({ color: 0x3f3f46, depthTest: false }),
        barFillMat: new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }),
        barGeo: new THREE.PlaneGeometry(1, 1)
    };
    const waterCanvas = document.createElement('canvas');
    waterCanvas.width = waterCanvas.height = 64;
    const wctx = waterCanvas.getContext('2d');
    const waterColor = new THREE.Color(theme.water);
    wctx.fillStyle = `#${waterColor.getHexString()}`;
    wctx.fillRect(0, 0, 64, 64);
    wctx.strokeStyle = 'rgba(255,255,255,0.35)';
    wctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
        const y = 6 + i * 13;
        wctx.beginPath();
        for (let x = 0; x <= 64; x += 4) wctx.lineTo(x, y + Math.sin((x / 64) * Math.PI * 2 + i) * 3);
        wctx.stroke();
    }
    const waterTex = new THREE.CanvasTexture(waterCanvas);
    waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
    waterTex.colorSpace = THREE.SRGBColorSpace;
    gfx.waterTex = waterTex;
    gfx.waterMat = new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.15, metalness: 0.15, transparent: true, opacity: 0.92 });
    return gfx;
}

function createSurvivorGround() {
    const theme = surv.cfg.theme;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = theme.ground[0];
    ctx.fillRect(0, 0, 128, 128);
    const rand = survRng(7);
    for (let i = 0; i < 90; i++) {
        ctx.fillStyle = theme.ground[1 + Math.floor(rand() * 3)];
        const s = 6 + rand() * 18;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(rand() * 128, rand() * 128, s, s * (0.5 + rand()));
    }
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 70; i++) {
        const x = rand() * 128;
        const y = rand() * 128;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rand() * 3 - 1.5, y - 4 - rand() * 4); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const size = 440;
    tex.repeat.set(size / 10, size / 10);
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    return ground;
}

// ---------- map vô tận theo chunk ----------
function survAddStrip(group, mat, cx, cz, w, d, y) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, y, cz);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
}

function survRibbonGeometry(band, x0, x1, half, uvScale) {
    const steps = Math.max(2, Math.ceil((x1 - x0) / 2));
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= steps; i++) {
        const x = x0 + ((x1 - x0) * i) / steps;
        const z = survRiverZ(band, x);
        positions.push(x, 0, z - half, x, 0, z + half);
        uvs.push(x / uvScale, 0, x / uvScale, 1);
        if (i < steps) {
            const a = i * 2;
            indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
}

function buildSurvivorChunk(cx, cz) {
    const g = surv.gfx;
    const theme = surv.cfg.theme;
    const group = new THREE.Group();
    const x0 = cx * SURV_CHUNK;
    const z0 = cz * SURV_CHUNK;
    const x1 = x0 + SURV_CHUNK;
    const z1 = z0 + SURV_CHUNK;
    const rand = survRng(survHash(cx, cz, surv.cfg.level * 97 + 13));

    // Đường đất dọc (theo trục Z) mỗi 150 đơn vị.
    const roadXs = [];
    for (let k = Math.floor((x0 - 4) / SURV_ROAD_SPACING); k <= Math.ceil((x1 + 4) / SURV_ROAD_SPACING); k++) {
        const rx = k * SURV_ROAD_SPACING;
        if (rx >= x0 - SURV_ROAD_HALF - 0.5 && rx <= x1 + SURV_ROAD_HALF + 0.5) roadXs.push(rx);
    }
    roadXs.forEach(rx => {
        survAddStrip(group, g.roadEdgeMat, rx, z0 + SURV_CHUNK / 2, SURV_ROAD_HALF * 2 + 1, SURV_CHUNK, 0.02);
        survAddStrip(group, g.roadMat, rx, z0 + SURV_CHUNK / 2, SURV_ROAD_HALF * 2, SURV_CHUNK, 0.03);
    });
    // Đường đất ngang (theo trục X), nằm giữa hai dải sông.
    for (let b = Math.floor(z0 / SURV_RIVER_SPACING) - 1; b <= Math.floor(z1 / SURV_RIVER_SPACING) + 1; b++) {
        const rz = b * SURV_RIVER_SPACING + 170;
        if (rz >= z0 - SURV_ROAD_HALF - 0.5 && rz <= z1 + SURV_ROAD_HALF + 0.5) {
            survAddStrip(group, g.roadEdgeMat, x0 + SURV_CHUNK / 2, rz, SURV_CHUNK, SURV_ROAD_HALF * 2 + 1, 0.025);
            survAddStrip(group, g.roadMat, x0 + SURV_CHUNK / 2, rz, SURV_CHUNK, SURV_ROAD_HALF * 2, 0.035);
        }
    }
    // Sông uốn lượn + bờ cát + cầu gỗ chỗ đường cắt sông.
    for (let b = Math.floor(z0 / SURV_RIVER_SPACING) - 1; b <= Math.floor(z1 / SURV_RIVER_SPACING) + 1; b++) {
        let minZ = Infinity;
        let maxZ = -Infinity;
        for (let x = x0; x <= x1; x += 4) {
            const z = survRiverZ(b, x);
            minZ = Math.min(minZ, z);
            maxZ = Math.max(maxZ, z);
        }
        if (maxZ + SURV_BANK_HALF < z0 || minZ - SURV_BANK_HALF > z1) continue;
        const bank = new THREE.Mesh(survRibbonGeometry(b, x0, x1, SURV_BANK_HALF, 10), g.sandMat);
        bank.position.y = 0.04;
        bank.receiveShadow = true;
        group.add(bank);
        const water = new THREE.Mesh(survRibbonGeometry(b, x0, x1, SURV_RIVER_HALF, 10), g.waterMat);
        water.position.y = 0.07;
        group.add(water);
        roadXs.forEach(rx => {
            if (rx < x0 || rx >= x1) return;
            const bz = survRiverZ(b, rx);
            const slope = (survRiverZ(b, rx + 1) - survRiverZ(b, rx - 1)) / 2;
            const bridge = new THREE.Group();
            const deck = new THREE.Mesh(new THREE.BoxGeometry(SURV_ROAD_HALF * 2 + 1.2, 0.32, SURV_BANK_HALF * 2 + 2), g.plankMat);
            deck.position.y = 0.2;
            deck.castShadow = true;
            deck.receiveShadow = true;
            bridge.add(deck);
            [-1, 1].forEach(side => {
                const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, SURV_BANK_HALF * 2 + 2), g.railMat);
                rail.position.set(side * (SURV_ROAD_HALF + 0.5), 1.05, 0);
                bridge.add(rail);
                for (let p = -2; p <= 2; p++) {
                    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 0.24), g.railMat);
                    post.position.set(side * (SURV_ROAD_HALF + 0.5), 0.6, p * (SURV_BANK_HALF * 0.42));
                    post.castShadow = true;
                    bridge.add(post);
                }
            });
            bridge.position.set(rx, 0, bz);
            bridge.rotation.y = Math.atan(slope) * 0.25;
            group.add(bridge);
        });
    }

    // Cây cối, bụi, đá, hoa: InstancedMesh theo từng loại.
    const buckets = { trunk: [], crown: [], pine: [], bush: [], rock: [], flower: [] };
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const pick = arr => arr[Math.floor(rand() * arr.length)];
    const place = (key, x, y, z, s, rotY, color, sy = s) => {
        q.setFromAxisAngle(up, rotY);
        m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, sy, s));
        buckets[key].push({ matrix: m.clone(), color });
    };
    const treeCount = 8 + Math.floor(rand() * 8);
    for (let i = 0; i < treeCount; i++) {
        const x = x0 + rand() * SURV_CHUNK;
        const z = z0 + rand() * SURV_CHUNK;
        if (Math.hypot(x, z) < 11 || survNearRoadOrRiver(x, z, 2.2)) continue;
        const roll = rand();
        const s = 0.85 + rand() * 0.55;
        const rotY = rand() * Math.PI * 2;
        if (roll < 0.42) {
            place('trunk', x, 0.85 * s, z, s, rotY, theme.trunk);
            place('crown', x, 2.55 * s, z, s * (0.95 + rand() * 0.3), rotY, pick(theme.foliage));
            if (rand() < 0.5) place('crown', x + 0.5 * s, 3.2 * s, z - 0.3 * s, s * 0.7, rotY, pick(theme.foliage));
        } else if (roll < 0.62) {
            place('trunk', x, 0.85 * s, z, s, rotY, theme.trunk);
            place('crown', x, 2.5 * s, z, s * 1.05, rotY, pick(theme.blossom));
            place('crown', x - 0.6 * s, 2.9 * s, z + 0.3 * s, s * 0.72, rotY, pick(theme.blossom));
        } else if (roll < 0.78) {
            place('trunk', x, 0.6 * s, z, s * 0.8, rotY, theme.trunk, s * 0.7);
            place('pine', x, 2.3 * s, z, s, rotY, theme.pine);
        } else {
            place('bush', x, 0.45 * s, z, s, rotY, pick(theme.foliage), s * 0.75);
        }
    }
    const rockCount = 2 + Math.floor(rand() * 4);
    for (let i = 0; i < rockCount; i++) {
        const x = x0 + rand() * SURV_CHUNK;
        const z = z0 + rand() * SURV_CHUNK;
        if (survNearRoadOrRiver(x, z, 0.8)) continue;
        const s = 0.5 + rand() * 0.9;
        place('rock', x, 0.25 * s, z, s, rand() * 6, theme.rock, s * 0.7);
    }
    const flowerCount = 10 + Math.floor(rand() * 14);
    for (let i = 0; i < flowerCount; i++) {
        const x = x0 + rand() * SURV_CHUNK;
        const z = z0 + rand() * SURV_CHUNK;
        if (survNearRoadOrRiver(x, z, 0.4)) continue;
        place('flower', x, 0.14, z, 0.8 + rand() * 0.6, rand() * 6, pick(theme.flower));
    }
    const geoFor = { trunk: g.trunkGeo, crown: g.crownGeo, pine: g.pineGeo, bush: g.bushGeo, rock: g.rockGeo, flower: g.flowerGeo };
    const color = new THREE.Color();
    Object.entries(buckets).forEach(([key, list]) => {
        if (!list.length) return;
        const inst = new THREE.InstancedMesh(geoFor[key], key === 'trunk' ? g.trunkMat : g.plantMat, list.length);
        list.forEach((item, idx) => {
            inst.setMatrixAt(idx, item.matrix);
            if (key !== 'trunk') inst.setColorAt(idx, color.setHex(item.color));
        });
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.castShadow = key !== 'flower';
        inst.receiveShadow = true;
        inst.computeBoundingSphere();
        group.add(inst);
    });
    return group;
}

function disposeSurvivorChunk(group) {
    const g = surv.gfx;
    const shared = g ? new Set([g.trunkGeo, g.crownGeo, g.pineGeo, g.bushGeo, g.rockGeo, g.flowerGeo]) : new Set();
    group.traverse(obj => {
        if (obj.isInstancedMesh) obj.dispose();
        if (obj.geometry && !shared.has(obj.geometry)) obj.geometry.dispose();
    });
    if (group.parent) group.parent.remove(group);
}

function updateSurvivorChunks(force = false) {
    const pcx = Math.floor(state.pos.x / SURV_CHUNK);
    const pcz = Math.floor(state.pos.z / SURV_CHUNK);
    const key = `${pcx},${pcz}`;
    if (!force && key === surv.lastChunkKey) return;
    surv.lastChunkKey = key;
    for (let dx = -SURV_CHUNK_RADIUS; dx <= SURV_CHUNK_RADIUS; dx++) {
        for (let dz = -SURV_CHUNK_RADIUS; dz <= SURV_CHUNK_RADIUS; dz++) {
            const ck = `${pcx + dx},${pcz + dz}`;
            if (!surv.chunks.has(ck)) {
                const chunk = buildSurvivorChunk(pcx + dx, pcz + dz);
                surv.group.add(chunk);
                surv.chunks.set(ck, { group: chunk, cx: pcx + dx, cz: pcz + dz });
            }
        }
    }
    surv.chunks.forEach((chunk, ck) => {
        if (Math.abs(chunk.cx - pcx) > SURV_CHUNK_RADIUS + 1 || Math.abs(chunk.cz - pcz) > SURV_CHUNK_RADIUS + 1) {
            disposeSurvivorChunk(chunk.group);
            surv.chunks.delete(ck);
        }
    });
}
