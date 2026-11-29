'use strict';
// Chế độ Chạy ngang 3 làn (runner): địa hình theo chunk, hố gai, bục/dốc/bậc, vật phẩm tông phá/ủi hố, vật lý runner.

// Mode 3: Side-scrolling 3-lane runner (Zombie Tsunami style).
// The player runs along +X. Lanes are rows along Z (lane 0 = top of screen, lane 2 = bottom).
// Swipe up/down anywhere on the 3D view (or W/S, arrows) changes lane; tap/click anywhere or Space jumps.
// Terrain: spike pits across all lanes, crates, towers, ramps (walk down by themselves) and stairs.
// Pickups: 💥 Ram smashes obstacles, 🌉 Bridge fills pits for a few seconds.
const RUNNER_LANE_GAP = 3.8;
const RUNNER_COINS_PER_GEM = 20;
const RUNNER_CHUNK_LEN = 26;
const RUNNER_START_X = -60;
const RUNNER_ROAD_HALF = 5.75;
const RUNNER_PIT_DEPTH = 3;
const RUNNER_SPIKE_DEATH_FEET = -1.05;
const RUNNER_POWER_SECONDS = 7;
const runnerLaneZ = (lane) => (lane - 1) * RUNNER_LANE_GAP;
const runnerPieceHeight = (p, x) => p.h0 + (p.h1 - p.h0) * ((x - p.x0) / (p.x1 - p.x0));
const runnerChunks = [];
const runnerItems = [];
const runnerDebris = [];
let runnerGfx = null;
let runnerAura = null;
let runnerBridgePit = null;
let runnerMouse = null;

// Terrain pieces are [x0, x1, heightAtX0, heightAtX1] relative to the structure start.
const RUNNER_STRUCTURES = {
    crate:  { depth: 2.3, pieces: (x) => [[x, x + 2.2, 1.65, 1.65]] },
    tower:  { depth: 3.4, pieces: (x) => [[x, x + 6, 2.2, 2.2]] },
    ramp:   { depth: 3.4, pieces: (x) => [[x, x + 5, 2.4, 2.4], [x + 5, x + 13, 2.4, 0]] },
    stairs: { depth: 3.4, pieces: (x) => [[x, x + 4, 1.2, 1.2], [x + 4, x + 8, 2.4, 2.4], [x + 8, x + 16, 2.4, 0]] }
};

function createRunnerGfx() {
    return {
        roadMat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 }),
        outerMat: new THREE.MeshStandardMaterial({ color: 0x0b1120, roughness: 0.9 }),
        stripeMat: new THREE.MeshBasicMaterial({ color: 0x67e8f9 }),
        railMat: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.6 }),
        pitFloorMat: new THREE.MeshStandardMaterial({ color: 0x2b0a0a, emissive: 0x7f1d1d, emissiveIntensity: 0.7, roughness: 1 }),
        pitRimMat: new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 1.0 }),
        spikeGeo: new THREE.ConeGeometry(0.34, 1.7, 7),
        spikeMat: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.28, emissive: 0x991b1b, emissiveIntensity: 0.5 }),
        bridgeMat: new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.0, transparent: true, opacity: 0.82 }),
        coinGeo: new THREE.TorusGeometry(0.48, 0.16, 8, 18),
        coinMat: new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.8, metalness: 0.65, roughness: 0.25 }),
        poleGeo: new THREE.BoxGeometry(0.22, 4.2, 0.22),
        poleMat: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.4 }),
        lampGeo: new THREE.BoxGeometry(0.35, 0.18, 1.2),
        lampMats: [new THREE.MeshBasicMaterial({ color: 0x22d3ee }), new THREE.MeshBasicMaterial({ color: 0xf472b6 })]
    };
}

function makeRunnerEmojiSprite(emoji, size) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.font = '96px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 64, 70);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
    sprite.scale.set(size, size, 1);
    return sprite;
}

// Continuous strip beside the road (also forms the side walls of every pit) + rails + lamps.
function addRunnerShell(group, xa, xb) {
    const g = runnerGfx;
    const len = xb - xa;
    const cx = xa + len / 2;
    const outerW = 11 - RUNNER_ROAD_HALF;
    for (const side of [-1, 1]) {
        const outer = new THREE.Mesh(new THREE.BoxGeometry(len, RUNNER_PIT_DEPTH, outerW), g.outerMat);
        outer.position.set(cx, -0.05 - RUNNER_PIT_DEPTH / 2, side * (RUNNER_ROAD_HALF + outerW / 2));
        outer.receiveShadow = true;
        group.add(outer);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.18, 0.22), g.railMat);
        rail.position.set(cx, 0.12, side * 5.9);
        group.add(rail);
    }
    for (let x = Math.ceil(xa / 24) * 24; x < xb; x += 24) {
        for (const side of [-1, 1]) {
            const post = new THREE.Group();
            const pole = new THREE.Mesh(g.poleGeo, g.poleMat);
            pole.position.y = 2.1;
            post.add(pole);
            const lamp = new THREE.Mesh(g.lampGeo, g.lampMats[side < 0 ? 0 : 1]);
            lamp.position.set(0, 4.1, -side * 0.5);
            post.add(lamp);
            post.position.set(x, 0, side * 7.4);
            group.add(post);
        }
    }
}

// Thick road slab: its ends become the pit's end walls.
function addRunnerRoad(group, xa, xb) {
    const len = xb - xa;
    if (len < 0.05) return;
    const g = runnerGfx;
    const h = RUNNER_PIT_DEPTH + 0.08;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(len, h, RUNNER_ROAD_HALF * 2), g.roadMat);
    slab.position.set(xa + len / 2, 0.08 - h / 2, 0);
    slab.receiveShadow = true;
    group.add(slab);
    for (const z of [-RUNNER_LANE_GAP / 2, RUNNER_LANE_GAP / 2]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.075), g.stripeMat);
        stripe.position.set(xa + len / 2, 0.105, z);
        group.add(stripe);
    }
}

// Spike pit: dark glowing floor, a field of spikes, glowing rims and a hidden bridge plate.
function buildRunnerPit(group, px0, px1) {
    const g = runnerGfx;
    const width = px1 - px0;
    const cx = px0 + width / 2;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.2, RUNNER_ROAD_HALF * 2), g.pitFloorMat);
    floor.position.set(cx, -RUNNER_PIT_DEPTH, 0);
    group.add(floor);

    const cols = Math.max(3, Math.floor(width / 1.1));
    const rows = 10;
    const spikes = new THREE.InstancedMesh(g.spikeGeo, g.spikeMat, cols * rows);
    spikes.frustumCulled = false;
    const dummy = new THREE.Object3D();
    let n = 0;
    for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
            const s = 0.9 + Math.random() * 0.2;
            dummy.position.set(
                px0 + (c + 0.5) * (width / cols) + (Math.random() - 0.5) * 0.25,
                -2.9 + 0.85 * s,
                -5.2 + (r + 0.5) * (10.4 / rows) + (Math.random() - 0.5) * 0.25
            );
            dummy.scale.set(1, s, 1);
            dummy.updateMatrix();
            spikes.setMatrixAt(n++, dummy.matrix);
        }
    }
    spikes.instanceMatrix.needsUpdate = true;
    group.add(spikes);

    for (const x of [px0 + 0.1, px1 - 0.1]) {
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, RUNNER_ROAD_HALF * 2), g.pitRimMat);
        rim.position.set(x, 0.11, 0);
        group.add(rim);
    }

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.14, RUNNER_ROAD_HALF * 2), g.bridgeMat);
    bridge.position.set(cx, 0, 0);
    bridge.visible = false;
    group.add(bridge);
    return bridge;
}

function addRunnerCoin(x, lane, y) {
    const coin = new THREE.Mesh(runnerGfx.coinGeo, runnerGfx.coinMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.set(x, y, runnerLaneZ(lane));
    worldGroup.add(coin);
    runnerCoins.push({ mesh: coin, baseY: y, collected: false });
}

function addRunnerItem(kind, x, lane) {
    const ram = kind === 'ram';
    const group = new THREE.Group();
    const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.6, 0),
        new THREE.MeshStandardMaterial({
            color: ram ? 0xfb923c : 0x22d3ee,
            emissive: ram ? 0xea580c : 0x0891b2,
            emissiveIntensity: 1.0,
            metalness: 0.4,
            roughness: 0.25
        })
    );
    group.add(gem);
    const sprite = makeRunnerEmojiSprite(ram ? '💥' : '🌉', 1.7);
    sprite.position.y = 1.5;
    group.add(sprite);
    group.position.set(x, 1.5, runnerLaneZ(lane));
    worldGroup.add(group);
    runnerItems.push({ group, gem, kind, baseY: 1.5, collected: false });
}

function addRunnerStructure(lane, kind, x0) {
    const def = RUNNER_STRUCTURES[kind];
    const depth = def.depth;
    const crate = kind === 'crate';
    const pieces = def.pieces(x0).map(([a, b, h0, h1]) => ({ x0: a, x1: b, h0, h1 }));
    const bodyColor = crate ? (Math.random() > 0.5 ? 0xf97316 : 0xef4444) : 0x0c4a6e;
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.55, metalness: 0.15 });
    const neonMat = new THREE.MeshBasicMaterial({ color: crate ? 0xfacc15 : 0x67e8f9 });
    const group = new THREE.Group();
    group.position.set(0, 0, runnerLaneZ(lane));

    for (const p of pieces) {
        const len = p.x1 - p.x0;
        const cx = p.x0 + len / 2;
        if (p.h0 === p.h1) {
            const body = new THREE.Mesh(new THREE.BoxGeometry(len, p.h0, depth), bodyMat);
            body.position.set(cx, p.h0 / 2, 0);
            body.castShadow = true;
            group.add(body);
            const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.12, depth + 0.04), neonMat);
            cap.position.set(cx, p.h0 + 0.02, 0);
            group.add(cap);
            if (!crate) {
                for (const z of [-depth / 2, depth / 2]) {
                    const glow = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.1), neonMat);
                    glow.position.set(cx, p.h0 * 0.5, z);
                    group.add(glow);
                }
            }
        } else {
            // Ramp that goes down: the player walks along it by himself.
            const shape = new THREE.Shape();
            shape.moveTo(0, 0);
            shape.lineTo(len, 0);
            shape.lineTo(0, p.h0);
            shape.lineTo(0, 0);
            const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
            geo.translate(0, 0, -depth / 2);
            const wedge = new THREE.Mesh(geo, bodyMat);
            wedge.position.set(p.x0, 0, 0);
            wedge.castShadow = true;
            group.add(wedge);
            const slopeLen = Math.hypot(len, p.h0);
            const strip = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.1, depth + 0.04), neonMat);
            strip.position.set(cx, p.h0 / 2 + 0.02, 0);
            strip.rotation.z = -Math.atan2(p.h0, len);
            group.add(strip);
        }
    }

    // Hazard panel on the front face so the wall to jump is easy to read.
    const first = pieces[0];
    const panelH = first.h0 * 0.95;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.1, panelH, depth * 0.96), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    panel.position.set(first.x0 - 0.03, panelH / 2, 0);
    group.add(panel);
    const barMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    for (const k of [-0.3, 0, 0.3]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, panelH, depth * 0.12), barMat);
        bar.position.set(first.x0 - 0.04, panelH / 2, k * depth);
        group.add(bar);
    }

    worldGroup.add(group);
    const block = { group, lane, kind, x0: pieces[0].x0, x1: pieces[pieces.length - 1].x1, pieces, color: bodyColor };
    runnerObstacles.push(block);
    return block;
}

function addRunnerStructureCoins(block) {
    for (const p of block.pieces) {
        const len = p.x1 - p.x0;
        const count = Math.max(1, Math.floor(len / 1.6));
        for (let i = 0; i < count; i++) {
            const x = p.x0 + (i + 0.5) * (len / count);
            addRunnerCoin(x, block.lane, runnerPieceHeight(p, x) + 1.25);
        }
    }
}

function buildRunnerWorld() {
    clearWorld();
    MAP_BOUNDS.halfSize = 18;
    runnerGfx = createRunnerGfx();
    runnerChunks.length = 0;
    runnerItems.length = 0;
    runnerDebris.length = 0;
    runnerBridgePit = null;
    runnerTouch = null;
    runnerMouse = null;

    runnerAura = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.28, depthWrite: false })
    );
    runnerAura.visible = false;
    worldGroup.add(runnerAura);

    const startGroup = new THREE.Group();
    worldGroup.add(startGroup);
    addRunnerShell(startGroup, RUNNER_START_X, 36);
    addRunnerRoad(startGroup, RUNNER_START_X, 36);
    runnerChunks.push({ x1: 36, group: startGroup });

    state.runnerLane = 1;
    state.runnerDistance = 0;
    state.runnerCoinsCollected = 0;
    state.runnerGemsEarned = 0;
    state.runnerSpeed = 17;
    state.runnerLaneCooldown = 0;
    state.runnerRamTime = 0;
    state.runnerBridgeTime = 0;
    state.runnerHudTimer = 0;
    state.pos.set(0, 0.5, runnerLaneZ(1));
    state.vel.set(0, 0, 0);
    state.isGrounded = true;
    runnerNextSpawnX = 36; // short safe run-up before the first hazard
    while (runnerNextSpawnX < 260) spawnRunnerChunk();
}

function pickRunnerStructureKind() {
    const r = Math.random();
    if (r < 0.3) return 'crate';
    if (r < 0.5) return 'tower';
    if (r < 0.8) return 'ramp';
    return 'stairs';
}

function spawnRunnerChunk() {
    const x0 = runnerNextSpawnX;
    runnerNextSpawnX += RUNNER_CHUNK_LEN;
    const x1 = runnerNextSpawnX;
    const difficulty = Math.min(1, state.runnerDistance / 1200);
    const roll = Math.random();
    const chunk = new THREE.Group();
    worldGroup.add(chunk);
    runnerChunks.push({ x1, group: chunk });
    addRunnerShell(chunk, x0, x1);

    if (roll < 0.24) {
        // Spike pit across all lanes: jump it. Coins arc over the gap; sometimes a bridge pickup before it.
        const width = 4.5 + Math.random() * (3 + 3 * difficulty);
        const px0 = x0 + 8;
        const px1 = px0 + width;
        addRunnerRoad(chunk, x0, px0);
        addRunnerRoad(chunk, px1, x1);
        const bridge = buildRunnerPit(chunk, px0, px1);
        runnerPits.push({ x0: px0, x1: px1, bridge });
        const count = Math.max(3, Math.round(width / 1.7));
        for (let i = 0; i < count; i++) {
            const t = count > 1 ? i / (count - 1) : 0.5;
            addRunnerCoin(px0 + 0.6 + t * (width - 1.2), 1, 1.9 + Math.sin(t * Math.PI) * 1.3);
        }
        if (Math.random() < 0.5) addRunnerItem('bridge', x0 + 3, Math.floor(Math.random() * 3));
    } else {
        addRunnerRoad(chunk, x0, x1);
        if (roll < 0.6) {
            // Structure in one lane: dodge it, jump over/onto it, or smash it with the ram pickup.
            const lane = Math.floor(Math.random() * 3);
            const kind = pickRunnerStructureKind();
            const offset = kind === 'ramp' ? 7 : kind === 'stairs' ? 6 : 10;
            const block = addRunnerStructure(lane, kind, x0 + offset);
            if (kind !== 'crate') addRunnerStructureCoins(block);
            for (let other = 0; other < 3; other++) {
                if (other === lane) continue;
                for (let i = 0; i < 6; i++) addRunnerCoin(x0 + 3 + i * 3.2, other, 1.25);
            }
            if (Math.random() < 0.4) addRunnerItem('ram', x0 + 3, lane);
        } else {
            // Open run with a coin trail.
            const lane = Math.floor(Math.random() * 3);
            for (let i = 0; i < 8; i++) addRunnerCoin(x0 + 2 + i * 2.6, lane, 1.25);
        }
    }
}

function collectRunnerCoin() {
    state.runnerCoinsCollected++;
    state.runnerCoinBank = (state.runnerCoinBank || 0) + 1;
    if (state.runnerCoinBank >= RUNNER_COINS_PER_GEM) {
        state.runnerCoinBank -= RUNNER_COINS_PER_GEM;
        state.runnerGemsEarned++;
        state.totalStarsAllTime++;
        showToast(L(`💎 +1 Gem (đủ ${RUNNER_COINS_PER_GEM} vòng tròn)`, `💎 +1 Gem (${RUNNER_COINS_PER_GEM} rings collected)`));
    }
    sound.playStarCollect();
    updateObjectiveHUD();
    saveManager.scheduleSave();
}

function collectRunnerItem(item) {
    if (item.kind === 'ram') {
        state.runnerRamTime = RUNNER_POWER_SECONDS;
        showToast(L(`💥 Tông phá ${RUNNER_POWER_SECONDS}s! Lao thẳng vào bục và khối để phá vỡ`, `💥 Ram ${RUNNER_POWER_SECONDS}s! Charge straight into ledges and blocks to smash them`));
    } else {
        state.runnerBridgeTime = RUNNER_POWER_SECONDS;
        showToast(L(`🌉 Ủi qua hố ${RUNNER_POWER_SECONDS}s! Hố tự lấp lại, cứ chạy thẳng`, `🌉 Bridge ${RUNNER_POWER_SECONDS}s! Pits fill in by themselves, just keep running`));
    }
    sound.playStarCollect();
    updateObjectiveHUD();
}

function smashRunnerStructure(block) {
    const mat = new THREE.MeshStandardMaterial({ color: block.color, roughness: 0.6 });
    const geo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
    for (let i = 0; i < 16; i++) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(state.pos.x + 1 + Math.random() * 1.2, 0.4 + Math.random() * 2.2, state.pos.z + (Math.random() - 0.5) * 2.4);
        worldGroup.add(mesh);
        runnerDebris.push({ mesh, vx: 5 + Math.random() * 12, vy: 3 + Math.random() * 9, vz: (Math.random() - 0.5) * 9, life: 1.2 });
    }
    worldGroup.remove(block.group);
    const idx = runnerObstacles.indexOf(block);
    if (idx >= 0) runnerObstacles.splice(idx, 1);
    sound.playStarCollect();
}

function changeRunnerLane(dir) {
    if (state.gameMode !== 'runner' || state.matchEnded || state.isPaused) return;
    state.runnerLane = THREE.MathUtils.clamp(state.runnerLane + dir, 0, 2);
}

function runnerJump() {
    if (state.gameMode !== 'runner' || state.matchEnded || state.isPaused) return;
    if (state.isGrounded) {
        state.vel.y = JUMP_FORCE;
        state.isGrounded = false;
        sound.playJump();
    }
}

function runnerPitBridged(pit) {
    return state.runnerBridgeTime > 0 || pit === runnerBridgePit;
}

// Height of the standable surface (0 = road) in this lane at x; -Infinity over an open pit.
function runnerSurfaceAt(lane, x) {
    for (const pit of runnerPits) {
        if (x >= pit.x0 && x <= pit.x1 && !runnerPitBridged(pit)) return -Infinity;
    }
    let top = 0;
    for (const block of runnerObstacles) {
        if (block.lane !== lane || x < block.x0 || x > block.x1) continue;
        for (const p of block.pieces) {
            if (x >= p.x0 && x <= p.x1) top = Math.max(top, runnerPieceHeight(p, x));
        }
    }
    return top;
}

// A piece's front face: feet clearly below its top while inside it means a crash.
function runnerWallAt(lane, x, feet) {
    for (const block of runnerObstacles) {
        if (block.lane !== lane || x < block.x0 || x > block.x1) continue;
        for (const p of block.pieces) {
            if (x >= p.x0 + 0.2 && x <= p.x1 - 0.2 && feet < runnerPieceHeight(p, x) - 0.35) return block;
        }
    }
    return null;
}

function finishRunnerGame(reason = L('Bạn đã va chạm với chướng ngại vật!', 'You crashed into an obstacle!')) {
    if (state.matchEnded) return;
    state.matchEnded = true;
    state.isAimingBomb = false;
    const distance = Math.floor(state.runnerDistance);
    const gems = state.runnerGemsEarned;
    const coins = state.runnerCoinsCollected;
    saveManager.scheduleSave(0);
    updateMenuStatsUI();
    document.getElementById('result-emoji').textContent = '🚄';
    document.getElementById('result-title').textContent = L('KẾT THÚC ĐƯỜNG CHẠY!', 'RUN OVER!');
    document.getElementById('result-title').className = 'text-2xl font-black text-emerald-300 tracking-tight';
    document.getElementById('result-desc').textContent = L(`${reason} Bạn đã chạy ${distance} m, nhặt ${coins} vòng tròn và đổi được ${gems} Gem.`, `${reason} You ran ${distance} m, collected ${coins} rings and traded them for ${gems} Gems.`);
    document.getElementById('result-stats').textContent = L(`Quãng đường: ${distance} m • Gem nhận: +${gems} 💎 • Vòng tròn: ${coins} 🪙 • Tốc độ cuối: ${state.runnerSpeed.toFixed(1)}`, `Distance: ${distance} m • Gems: +${gems} 💎 • Rings: ${coins} 🪙 • Final speed: ${state.runnerSpeed.toFixed(1)}`);
    beginResultPresentation('lose', 2000);
}

function updateRunnerPhysics(dt) {
    state.runnerSpeed = Math.min(34, 17 + state.runnerDistance * 0.018);
    state.runnerLaneCooldown = 0;
    if (state.runnerRamTime > 0) state.runnerRamTime = Math.max(0, state.runnerRamTime - dt);
    if (state.runnerBridgeTime > 0) state.runnerBridgeTime = Math.max(0, state.runnerBridgeTime - dt);
    const ram = state.runnerRamTime > 0;

    // Auto-run along +X; lanes slide smoothly along Z.
    const wasGrounded = state.isGrounded;
    state.pos.x += state.runnerSpeed * dt;
    state.runnerDistance = state.pos.x;
    state.pos.z = THREE.MathUtils.lerp(state.pos.z, runnerLaneZ(state.runnerLane), Math.min(1, dt * 14));
    state.vel.y -= GRAVITY * dt;
    state.pos.y += state.vel.y * dt;

    // Keep a bridged pit solid until the player has crossed it, even if the power ends midway.
    const inPit = runnerPits.find(p => state.pos.x >= p.x0 && state.pos.x <= p.x1) || null;
    if (state.runnerBridgeTime > 0 && inPit) runnerBridgePit = inPit;
    else if (runnerBridgePit && state.runnerBridgeTime <= 0 && state.pos.x > runnerBridgePit.x1) runnerBridgePit = null;
    for (const pit of runnerPits) pit.bridge.visible = runnerPitBridged(pit);

    const feet = state.pos.y - 0.5;
    if (feet < RUNNER_SPIKE_DEATH_FEET) {
        finishRunnerGame(L('Bạn rơi vào bãi chông!', 'You fell onto the spikes!'));
        return state.runnerSpeed;
    }

    let surface = runnerSurfaceAt(state.runnerLane, state.pos.x);
    if (surface !== -Infinity) {
        const wall = runnerWallAt(state.runnerLane, state.pos.x + (ram ? 0.8 : 0), feet);
        if (wall) {
            if (!ram) {
                finishRunnerGame(L('Bạn đã đâm vào chướng ngại vật!', 'You ran into an obstacle!'));
                return state.runnerSpeed;
            }
            smashRunnerStructure(wall);
            surface = runnerSurfaceAt(state.runnerLane, state.pos.x);
        }
    }
    const gap = feet - surface; // +Infinity over an open pit
    if (surface === -Infinity) {
        state.isGrounded = false;
    } else if (state.vel.y <= 0 && gap <= 0.1 && gap >= -0.8) {
        state.pos.y = surface + 0.5;
        state.vel.y = 0;
        state.isGrounded = true;
    } else if (wasGrounded && state.vel.y <= 0 && gap > 0.1 && gap <= 0.5) {
        // Walking down a ramp: stay glued to the surface instead of hopping.
        state.pos.y = surface + 0.5;
        state.vel.y = 0;
        state.isGrounded = true;
    } else {
        state.isGrounded = false;
    }

    // Endless: spawn ahead, recycle what is behind.
    while (runnerNextSpawnX < state.pos.x + 260) spawnRunnerChunk();
    for (let i = runnerChunks.length - 1; i >= 0; i--) {
        if (runnerChunks[i].x1 < state.pos.x - 40) {
            worldGroup.remove(runnerChunks[i].group);
            runnerChunks.splice(i, 1);
        }
    }
    for (let i = runnerObstacles.length - 1; i >= 0; i--) {
        const block = runnerObstacles[i];
        if (block.x1 < state.pos.x - 30) {
            worldGroup.remove(block.group);
            runnerObstacles.splice(i, 1);
        }
    }
    for (let i = runnerPits.length - 1; i >= 0; i--) {
        if (runnerPits[i].x1 < state.pos.x - 30) runnerPits.splice(i, 1);
    }

    for (let i = runnerCoins.length - 1; i >= 0; i--) {
        const item = runnerCoins[i];
        item.mesh.rotation.y += dt * 4.5;
        item.mesh.position.y = item.baseY + Math.sin(performance.now() * 0.004 + i) * 0.12;
        if (!item.collected &&
            Math.abs(item.mesh.position.x - state.pos.x) < 1.4 &&
            Math.abs(item.mesh.position.z - state.pos.z) < 1.7) {
            item.collected = true;
            item.mesh.visible = false;
            collectRunnerCoin();
        }
        if (item.mesh.position.x < state.pos.x - 14) {
            worldGroup.remove(item.mesh);
            runnerCoins.splice(i, 1);
        }
    }

    for (let i = runnerItems.length - 1; i >= 0; i--) {
        const item = runnerItems[i];
        item.gem.rotation.y += dt * 3;
        item.group.position.y = item.baseY + Math.sin(performance.now() * 0.005 + i) * 0.2;
        if (!item.collected &&
            Math.abs(item.group.position.x - state.pos.x) < 1.6 &&
            Math.abs(item.group.position.z - state.pos.z) < 1.8) {
            item.collected = true;
            item.group.visible = false;
            collectRunnerItem(item);
        }
        if (item.group.position.x < state.pos.x - 14) {
            worldGroup.remove(item.group);
            runnerItems.splice(i, 1);
        }
    }

    for (let i = runnerDebris.length - 1; i >= 0; i--) {
        const d = runnerDebris[i];
        d.life -= dt;
        d.vy -= 28 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += dt * 8;
        d.mesh.rotation.z += dt * 6;
        d.mesh.scale.setScalar(Math.max(0.05, d.life / 1.2));
        if (d.life <= 0 || d.mesh.position.y < -0.5) {
            worldGroup.remove(d.mesh);
            runnerDebris.splice(i, 1);
        }
    }

    if (runnerAura) {
        const active = ram || state.runnerBridgeTime > 0;
        const ending = (ram && state.runnerRamTime < 1.5) || (!ram && state.runnerBridgeTime > 0 && state.runnerBridgeTime < 1.5);
        runnerAura.visible = active && (!ending || Math.floor(performance.now() / 120) % 2 === 0);
        runnerAura.position.set(state.pos.x, state.pos.y + 0.6, state.pos.z);
        runnerAura.material.color.setHex(ram ? 0xfb923c : 0x22d3ee);
    }

    state.runnerHudTimer -= dt;
    if (state.runnerHudTimer <= 0) {
        state.runnerHudTimer = 0.2;
        updateObjectiveHUD();
    }
    player.root.position.copy(state.pos);
    player.root.rotation.y = THREE.MathUtils.lerp(player.root.rotation.y, -Math.PI / 2, dt * 8);
    return state.runnerSpeed;
}
