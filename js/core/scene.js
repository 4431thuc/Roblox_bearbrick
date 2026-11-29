'use strict';
// Scene, camera (perspective + orthographic cho Bomber), renderer, backdrop Galaxy/Noel, ánh sáng (dirLight đổ bóng).

// ==========================================
// 2. THREE.JS SCENE, SPACE-OBBY SKY & LIGHTING
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b132b);
scene.fog = new THREE.FogExp2(0x132043, 0.0055);

const perspectiveCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 700);
const bomberCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 700);
let camera = perspectiveCamera;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
container.appendChild(renderer.domElement);

function addHolidayBranch(parent, start, end, radius, material) {
    const direction = new THREE.Vector3().subVectors(end, start);
    const branch = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.72, radius, direction.length(), 7),
        material
    );
    branch.position.copy(start).add(end).multiplyScalar(0.5);
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    parent.add(branch);
    return branch;
}

function createReindeerModel() {
    const reindeer = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0x8b5a36, roughness: 0.86 });
    const lightFurMat = new THREE.MeshStandardMaterial({ color: 0xd6b18a, roughness: 0.9 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd6b47a, roughness: 0.72 });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.35 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

    const body = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.82, 0.8, 4, 0.18), furMat);
    body.position.y = 1.08;
    reindeer.add(body);

    const neck = new THREE.Mesh(new RoundedBoxGeometry(0.48, 1.05, 0.52, 4, 0.14), furMat);
    neck.position.set(0.62, 1.62, 0);
    neck.rotation.z = -0.42;
    reindeer.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10), furMat);
    head.scale.set(1.1, 0.88, 0.84);
    head.position.set(0.98, 2.1, 0);
    reindeer.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), lightFurMat);
    muzzle.scale.set(1.2, 0.75, 0.8);
    muzzle.position.set(1.34, 1.98, 0);
    reindeer.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), noseMat);
    nose.position.set(1.58, 2.02, 0);
    reindeer.add(nose);

    [-1, 1].forEach(side => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), eyeMat);
        eye.position.set(1.12, 2.2, side * 0.32);
        reindeer.add(eye);

        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 5), furMat);
        ear.position.set(0.64, 2.35, side * 0.4);
        ear.rotation.z = -0.5;
        ear.rotation.x = side * 0.3;
        reindeer.add(ear);

        const antlerBase = new THREE.Vector3(0.72, 2.45, side * 0.2);
        const antlerTop = new THREE.Vector3(0.65, 3.02, side * 0.34);
        addHolidayBranch(reindeer, antlerBase, antlerTop, 0.085, antlerMat);
        addHolidayBranch(reindeer, antlerTop, new THREE.Vector3(0.36, 3.28, side * 0.4), 0.06, antlerMat);
        addHolidayBranch(reindeer, antlerTop, new THREE.Vector3(0.94, 3.26, side * 0.55), 0.06, antlerMat);
    });

    const legPivots = [];
    [-0.55, 0.55].forEach(x => {
        [-0.25, 0.25].forEach(z => {
            const pivot = new THREE.Group();
            pivot.position.set(x, 0.78, z);
            const leg = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.72, 0.22, 3, 0.05), furMat);
            leg.position.y = -0.34;
            pivot.add(leg);
            reindeer.add(pivot);
            legPivots.push(pivot);
        });
    });
    reindeer.userData.legPivots = legPivots;
    return reindeer;
}

function createSantaSleigh() {
    const sleigh = new THREE.Group();
    const reindeer = [];
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.25, roughness: 0.38 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.28 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.8 });

    const sleighBody = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.65, 1.8, 4, 0.24), redMat);
    sleighBody.position.y = 1.3;
    sleigh.add(sleighBody);

    const backrest = new THREE.Mesh(new RoundedBoxGeometry(0.48, 1.35, 1.72, 4, 0.2), redMat);
    backrest.position.set(-1.25, 2.15, 0);
    sleigh.add(backrest);

    [-0.68, 0.68].forEach(z => {
        const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-1.8, 0.72, z),
            new THREE.Vector3(-2.2, 0.25, z),
            new THREE.Vector3(-1.4, 0.12, z),
            new THREE.Vector3(1.55, 0.12, z),
            new THREE.Vector3(2.0, 0.72, z)
        ]);
        sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.09, 8, false), goldMat));
    });

    const santaBody = new THREE.Mesh(new RoundedBoxGeometry(0.96, 1.2, 0.9, 4, 0.2), redMat);
    santaBody.position.set(-0.15, 2.2, 0);
    sleigh.add(santaBody);
    const belt = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.16, 0.94, 3, 0.04), goldMat);
    belt.position.set(-0.15, 2.0, 0);
    sleigh.add(belt);

    const santaHead = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10), skinMat);
    santaHead.position.set(0.02, 3.1, 0);
    sleigh.add(santaHead);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), whiteMat);
    beard.scale.set(0.9, 0.75, 0.9);
    beard.position.set(0.22, 2.86, 0);
    sleigh.add(beard);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.85, 10), redMat);
    hat.position.set(-0.02, 3.68, 0);
    hat.rotation.z = -0.22;
    sleigh.add(hat);
    const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 8, 16), whiteMat);
    hatTrim.rotation.x = Math.PI / 2;
    hatTrim.position.set(-0.02, 3.35, 0);
    sleigh.add(hatTrim);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), whiteMat);
    pom.position.set(-0.2, 4.1, 0);
    sleigh.add(pom);

    const sack = new THREE.Mesh(
        new THREE.SphereGeometry(0.82, 14, 10),
        new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 })
    );
    sack.scale.set(1.2, 1.0, 0.9);
    sack.position.set(-2.05, 2.05, 0);
    sleigh.add(sack);

    [
        { x: 4.0, z: -0.85 },
        { x: 4.0, z: 0.85 },
        { x: 7.2, z: 0 }
    ].forEach(({ x, z }) => {
        const deer = createReindeerModel();
        deer.scale.setScalar(0.62);
        deer.position.set(x, 0, z);
        sleigh.add(deer);
        reindeer.push(deer);
    });

    return { group: sleigh, reindeer };
}

function createSpaceBackdrop() {
    const backdropGroup = new THREE.Group();
    scene.add(backdropGroup);
    const galaxyGroup = new THREE.Group();
    backdropGroup.add(galaxyGroup);
    const noelGroup = new THREE.Group();
    noelGroup.visible = false;
    backdropGroup.add(noelGroup);

    const starCount = 1400;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        const r = 160 + Math.random() * 220;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 20;
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xe0f2fe, size: 1.2, transparent: true, opacity: 0.85 });
    backdropGroup.add(new THREE.Points(starGeo, starMat));

    const planetGroup = new THREE.Group();
    const planet = new THREE.Mesh(
        new THREE.SphereGeometry(16, 32, 32),
        new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x312e81, emissiveIntensity: 0.35, roughness: 0.4 })
    );
    planetGroup.add(planet);

    const ring = new THREE.Mesh(
        new THREE.RingGeometry(20, 28, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    ring.rotation.x = Math.PI * 0.38;
    ring.rotation.y = 0.25;
    planetGroup.add(ring);

    planetGroup.position.set(-75, 85, -135);
    galaxyGroup.add(planetGroup);

    const moonGroup = new THREE.Group();
    const moonRadius = 9;
    moonGroup.add(new THREE.Mesh(
        new THREE.SphereGeometry(moonRadius, 28, 20),
        new THREE.MeshStandardMaterial({ color: 0xa8b4c6, roughness: 0.92, metalness: 0.02 })
    ));

    const craterGeo = new THREE.SphereGeometry(1, 12, 8);
    const craterMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 1 });
    [
        { dir: [0.2, 0.75, 0.62], size: [1.8, 1.3, 0.16] },
        { dir: [-0.62, 0.35, 0.7], size: [1.25, 0.9, 0.14] },
        { dir: [0.68, 0.05, 0.72], size: [1.1, 0.85, 0.13] },
        { dir: [-0.2, -0.55, 0.8], size: [1.55, 1.1, 0.15] },
        { dir: [0.55, -0.68, 0.48], size: [0.85, 0.7, 0.12] }
    ].forEach(({ dir, size }) => {
        const normal = new THREE.Vector3(...dir).normalize();
        const crater = new THREE.Mesh(craterGeo, craterMat);
        crater.position.copy(normal.clone().multiplyScalar(moonRadius - 0.08));
        crater.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        crater.scale.set(...size);
        moonGroup.add(crater);
    });
    moonGroup.position.set(78, 58, -175);
    galaxyGroup.add(moonGroup);

    const spacecraft = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.72,
        roughness: 0.26,
        emissive: 0x0f172a,
        emissiveIntensity: 0.35
    });
    const wingMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.65,
        roughness: 0.32
    });
    const glassMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.75,
        metalness: 0.3,
        roughness: 0.16
    });
    const engineMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });

    const fuselage = new THREE.Mesh(new RoundedBoxGeometry(11, 1.35, 2.4, 4, 0.3), hullMat);
    spacecraft.add(fuselage);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.2, 10), hullMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = 7.1;
    spacecraft.add(nose);

    const wings = new THREE.Mesh(new RoundedBoxGeometry(5.5, 0.28, 8, 3, 0.16), wingMat);
    wings.position.set(-1.3, -0.35, 0);
    spacecraft.add(wings);

    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), glassMat);
    cockpit.scale.set(1.6, 0.65, 0.78);
    cockpit.position.set(1.4, 0.83, 0);
    spacecraft.add(cockpit);

    const engineNozzleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.28 });
    [-0.72, 0.72].forEach(z => {
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.5, 12), engineNozzleMat);
        nozzle.rotation.z = Math.PI / 2;
        nozzle.position.set(-6.05, 0, z);
        spacecraft.add(nozzle);

        const engineGlow = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8), engineMat);
        engineGlow.position.set(-6.85, 0, z);
        spacecraft.add(engineGlow);
    });

    const wingLightsMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    [-3.35, 3.35].forEach(z => {
        const wingLight = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), wingLightsMat);
        wingLight.position.set(-1.7, 0.08, z);
        spacecraft.add(wingLight);
    });
    spacecraft.scale.setScalar(1.75);
    spacecraft.position.set(18, 24, -60);
    galaxyGroup.add(spacecraft);

    const cloudMaterial = new THREE.MeshStandardMaterial({
        color: 0x334155,
        emissive: 0x101827,
        emissiveIntensity: 0.3,
        roughness: 1,
        transparent: true,
        opacity: 0.82,
        depthWrite: false
    });
    const cloudGeometry = new THREE.SphereGeometry(1, 14, 10);
    const clouds = [];
    [
        { x: -110, y: 54, z: -130, scale: 1.0, speed: 0.035 },
        { x: -25, y: 66, z: -205, scale: 1.35, speed: 0.025 },
        { x: 90, y: 50, z: -160, scale: 1.1, speed: 0.03 },
        { x: 150, y: 70, z: -230, scale: 1.5, speed: 0.02 }
    ].forEach((cloud, cloudIndex) => {
        const cloudGroup = new THREE.Group();
        const puffs = [
            { x: -8, y: 0, z: 0, s: [12, 4.5, 6] },
            { x: -2, y: 2, z: 0, s: [15, 6, 8] },
            { x: 6, y: 0.5, z: 1, s: [13, 5, 7] },
            { x: 12, y: -1, z: 0, s: [9, 3.8, 6] }
        ];
        puffs.forEach(puff => {
            const mesh = new THREE.Mesh(cloudGeometry, cloudMaterial);
            mesh.position.set(puff.x, puff.y, puff.z);
            mesh.scale.set(puff.s[0] * cloud.scale, puff.s[1] * cloud.scale, puff.s[2] * cloud.scale);
            cloudGroup.add(mesh);
        });
        cloudGroup.position.set(cloud.x, cloud.y, cloud.z);
        noelGroup.add(cloudGroup);
        clouds.push({
            group: cloudGroup,
            baseX: cloud.x,
            baseZ: cloud.z,
            speed: cloud.speed,
            phase: cloudIndex * 1.7,
            range: 14 + cloudIndex * 2
        });
    });

    const santaSleigh = createSantaSleigh();
    santaSleigh.group.scale.setScalar(2.0);
    noelGroup.add(santaSleigh.group);

    const snowCount = 720;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowFallSpeeds = new Float32Array(snowCount);
    const snowDrifts = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
        snowPositions[i * 3] = (Math.random() - 0.5) * 150;
        snowPositions[i * 3 + 1] = Math.random() * 78 - 18;
        snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 150;
        snowFallSpeeds[i] = 8 + Math.random() * 15;
        snowDrifts[i] = (Math.random() - 0.5) * 3;
    }
    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowflakes = new THREE.Points(
        snowGeometry,
        new THREE.PointsMaterial({
            color: 0xe0f2fe,
            size: 2.2,
            sizeAttenuation: false,
            transparent: true,
            opacity: 0.88,
            depthWrite: false
        })
    );
    snowflakes.frustumCulled = false;
    noelGroup.add(snowflakes);

    return {
        group: backdropGroup,
        galaxyGroup,
        noelGroup,
        planet: planetGroup,
        moon: moonGroup,
        spacecraft,
        santaSleigh,
        clouds,
        snowflakes,
        snowPositions,
        snowFallSpeeds,
        snowDrifts,
        meteors: [],
        nextMeteorAt: 6 + Math.random() * 5,
        nextShowerAt: 28 + Math.random() * 14
    };
}
const spaceBackdrop = createSpaceBackdrop();

function spawnSpaceMeteor(laneOffset = 0, inShower = false) {
    const forward = camera.getWorldDirection(new THREE.Vector3());
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    if (right.lengthSq() < 0.1) right.set(1, 0, 0);
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();

    const start = camera.position.clone()
        .addScaledVector(forward, 150 + Math.random() * 45)
        .addScaledVector(right, laneOffset + (Math.random() - 0.5) * (inShower ? 14 : 110))
        .addScaledVector(up, 55 + Math.random() * 65);
    const direction = forward.clone()
        .addScaledVector(right, (Math.random() - 0.5) * (inShower ? 0.28 : 0.85))
        .addScaledVector(up, -0.45 - Math.random() * 0.25)
        .normalize();
    const color = Math.random() > 0.5 ? 0xfef3c7 : 0x7dd3fc;
    const meteor = new THREE.Group();

    const glow = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 8, 6),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 })
    );
    const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    meteor.add(glow, core);

    const tailPoints = [
        new THREE.Vector3(0, 0, 0),
        direction.clone().multiplyScalar(-12 - Math.random() * 9)
    ];
    const tailGeometry = new THREE.BufferGeometry().setFromPoints(tailPoints);
    const tailGlow = new THREE.Line(tailGeometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.38 }));
    const tailCore = new THREE.Line(tailGeometry.clone(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
    meteor.add(tailGlow, tailCore);

    meteor.position.copy(start);
    spaceBackdrop.galaxyGroup.add(meteor);
    const life = 1.8 + Math.random() * 1.2;
    spaceBackdrop.meteors.push({
        group: meteor,
        velocity: direction.multiplyScalar(95 + Math.random() * 65),
        life,
        maxLife: life,
        materials: [glow.material, tailGlow.material, tailCore.material]
    });
}

function updateSpaceBackdrop(dt, elapsedTime) {
    if (state.backgroundTheme === 'noel') {
        spaceBackdrop.clouds.forEach(cloud => {
            const drift = elapsedTime * cloud.speed + cloud.phase;
            cloud.group.position.x = cloud.baseX + Math.sin(drift) * cloud.range;
            cloud.group.position.z = cloud.baseZ + Math.cos(drift * 0.7) * 8;
        });

        const sleighPhase = elapsedTime * 0.075;
        spaceBackdrop.santaSleigh.group.position.set(
            Math.sin(sleighPhase) * 40,
            24 + Math.sin(elapsedTime * 0.35) * 2.5,
            -70
        );
        spaceBackdrop.santaSleigh.group.rotation.y = Math.cos(sleighPhase) >= 0 ? 0 : Math.PI;
        spaceBackdrop.santaSleigh.reindeer.forEach((deer, deerIndex) => {
            deer.userData.legPivots.forEach((leg, legIndex) => {
                leg.rotation.z = Math.sin(elapsedTime * 5 + deerIndex + legIndex * Math.PI) * 0.22;
            });
        });

        spaceBackdrop.snowflakes.position.copy(camera.position);
        const snowPositions = spaceBackdrop.snowPositions;
        for (let i = 0; i < spaceBackdrop.snowFallSpeeds.length; i++) {
            const offset = i * 3;
            snowPositions[offset] += spaceBackdrop.snowDrifts[i] * dt;
            snowPositions[offset + 1] -= spaceBackdrop.snowFallSpeeds[i] * dt;
            snowPositions[offset + 2] += spaceBackdrop.snowDrifts[i] * dt * 0.35;
            if (snowPositions[offset + 1] < -18) {
                snowPositions[offset] = (Math.random() - 0.5) * 150;
                snowPositions[offset + 1] = 55 + Math.random() * 30;
                snowPositions[offset + 2] = (Math.random() - 0.5) * 150;
            }
        }
        spaceBackdrop.snowflakes.geometry.attributes.position.needsUpdate = true;
    } else {
        spaceBackdrop.planet.rotation.y = elapsedTime * 0.08;
        spaceBackdrop.moon.rotation.y += dt * 0.012;

        const orbit = elapsedTime * 0.045;
        const shipX = 18 + Math.sin(orbit) * 24;
        const shipZ = -60 + Math.cos(orbit) * 10;
        spaceBackdrop.spacecraft.position.set(shipX, 24 + Math.sin(orbit * 1.7) * 3, shipZ);
        spaceBackdrop.spacecraft.rotation.y = Math.atan2(Math.sin(orbit) * 22, Math.cos(orbit) * 32);
        spaceBackdrop.spacecraft.rotation.z = Math.sin(orbit * 1.7) * 0.035;

        if (elapsedTime >= spaceBackdrop.nextMeteorAt) {
            spawnSpaceMeteor();
            spaceBackdrop.nextMeteorAt = elapsedTime + 7 + Math.random() * 11;
        }
        if (elapsedTime >= spaceBackdrop.nextShowerAt) {
            const count = 3 + Math.floor(Math.random() * 3);
            for (let i = 0; i < count; i++) {
                spawnSpaceMeteor((i - (count - 1) / 2) * 16, true);
            }
            spaceBackdrop.nextShowerAt = elapsedTime + 34 + Math.random() * 24;
        }
    }

    for (let i = spaceBackdrop.meteors.length - 1; i >= 0; i--) {
        const meteor = spaceBackdrop.meteors[i];
        meteor.life -= dt;
        meteor.group.position.addScaledVector(meteor.velocity, dt);
        const opacity = Math.max(0, Math.min(1, meteor.life / meteor.maxLife));
        meteor.materials.forEach((material, index) => {
            if (index > 0) material.opacity = opacity * (index === 1 ? 0.38 : 0.9);
            else material.opacity = opacity * 0.35;
        });
        if (meteor.life <= 0) {
            spaceBackdrop.galaxyGroup.remove(meteor.group);
            meteor.group.traverse(object => {
                if (object.geometry) object.geometry.dispose();
                if (object.material) {
                    if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
                    else object.material.dispose();
                }
            });
            spaceBackdrop.meteors.splice(i, 1);
        }
    }
}

const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e3a2f, 0.95);
hemiLight.position.set(0, 80, 0);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
dirLight.position.set(40, 85, 35);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 5;
dirLight.shadow.camera.far = 220;
const shadowSize = 68;
dirLight.shadow.camera.left = -shadowSize;
dirLight.shadow.camera.right = shadowSize;
dirLight.shadow.camera.top = shadowSize;
dirLight.shadow.camera.bottom = -shadowSize;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);
