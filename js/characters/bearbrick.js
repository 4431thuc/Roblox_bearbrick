'use strict';
// Class BearbrickCharacter: dựng mesh, phụ kiện VIP, súng/bom dầu gội, vũ khí cận chiến (thương/cung/kiếm+khiên, bảng màu skin vũ khí), animation. Cuối file tạo instance `player`.

class BearbrickCharacter {
    constructor(skinKey = 'chrome') {
        this.root = new THREE.Group();
        this.materials = {};
        this.weaponsVisible = true;
        this.initMaterials(SKINS[skinKey] || SKINS.chrome);
        this.buildMesh();
        this.applySkin(skinKey);
    }

    initMaterials(palette) {
        const makeVinylMat = (color, roughness = 0.2, metalness = 0.22) =>
            new THREE.MeshStandardMaterial({ color, roughness, metalness });

        this.materials.body = makeVinylMat(palette.body);
        this.materials.head = makeVinylMat(palette.head);
        this.materials.ears = makeVinylMat(palette.ears, 0.18, 0.35);
        this.materials.snout = makeVinylMat(palette.snout, 0.28, 0.08);
        this.materials.nose = makeVinylMat(palette.nose, 0.15, 0.1);
        this.materials.belly = makeVinylMat(palette.belly, 0.22, 0.35);
        this.materials.limbs = makeVinylMat(palette.limbs);
        this.materials.paws = makeVinylMat(palette.paws, 0.18, 0.3);
        this.materials.eyes = new THREE.MeshStandardMaterial({
            color: palette.eyes,
            roughness: 0.1,
            emissive: palette.eyes,
            emissiveIntensity: 0.35
        });
    }

    clearVipAccessories() {
        const clearGroup = (grp) => {
            if (!grp) return;
            while (grp.children.length > 0) {
                const child = grp.children[0];
                grp.remove(child);
            }
        };
        clearGroup(this.vipHeadGroup);
        clearGroup(this.vipBodyGroup);
        clearGroup(this.vipRightArmGroup);
        if (this.leftEar) this.leftEar.visible = true;
        if (this.rightEar) this.rightEar.visible = true;
        if (this.snoutMesh) this.snoutMesh.visible = true;
        if (this.noseMesh) this.noseMesh.visible = true;
        if (this.leftEye) this.leftEye.visible = true;
        if (this.rightEye) this.rightEye.visible = true;
        if (this.bellyMesh) this.bellyMesh.visible = true;
    }

    buildVipAccessories(skinKey) {
        this.clearVipAccessories();

        if (skinKey === 'batman') {
            // Hide round bear ears & replace with sharp pointed Bat-Cowl ears + bat-mask brow + cape + utility belt + bat emblem
            this.leftEar.visible = false;
            this.rightEar.visible = false;

            const cowlMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.25, metalness: 0.35 });
            const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.25, roughness: 0.2, metalness: 0.7 });

            // Pointed Bat Ears
            const earConeGeo = new THREE.ConeGeometry(0.16, 0.56, 4);
            const batEarL = new THREE.Mesh(earConeGeo, cowlMat);
            batEarL.position.set(-0.46, 1.12, 0.02);
            batEarL.rotation.y = Math.PI / 4;
            batEarL.castShadow = true;
            this.vipHeadGroup.add(batEarL);

            const batEarR = new THREE.Mesh(earConeGeo, cowlMat);
            batEarR.position.set(0.46, 1.12, 0.02);
            batEarR.rotation.y = Math.PI / 4;
            batEarR.castShadow = true;
            this.vipHeadGroup.add(batEarR);

            // Cowl Brow Ridge
            const brow = new THREE.Mesh(new RoundedBoxGeometry(1.26, 0.24, 1.02, 3, 0.06), cowlMat);
            brow.position.set(0, 0.72, -0.02);
            this.vipHeadGroup.add(brow);

            // Chest Bat Emblem
            const emblem = new THREE.Mesh(
                new THREE.PlaneGeometry(0.68, 0.42),
                new THREE.MeshStandardMaterial({ map: batmanLogoTex, transparent: true, roughness: 0.25 })
            );
            emblem.rotation.y = Math.PI;
            emblem.position.set(0, 0.78, -0.415);
            this.vipBodyGroup.add(emblem);

            // Gold Utility Belt + Pouches
            const belt = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.16, 0.76, 3, 0.04), goldMat);
            belt.position.set(0, 0.06, 0);
            this.vipBodyGroup.add(belt);

            const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.20, 0.12, 2, 0.02), goldMat);
            buckle.position.set(0, 0.06, -0.37);
            this.vipBodyGroup.add(buckle);

            // Flowing Dark Scalloped Bat-Cape on Back
            const capeMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.6, side: THREE.DoubleSide });
            const cape = new THREE.Mesh(new RoundedBoxGeometry(1.24, 1.55, 0.08, 3, 0.03), capeMat);
            cape.position.set(0, 0.35, 0.44);
            cape.rotation.x = 0.18;
            cape.castShadow = true;
            this.vipBodyGroup.add(cape);
        } else if (skinKey === 'thor') {
            // Winged Asgardian Helmet, Blonde Hair Locks, 6 Silver Armor Discs, Crimson Cape & Mjolnir Hammer!
            const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 });
            const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, side: THREE.DoubleSide });
            const hairMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

            // Silver Helmet Dome & Nose Guard
            const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.66, 0.36, 24), silverMat);
            helm.position.set(0, 0.82, 0);
            this.vipHeadGroup.add(helm);

            const noseGuard = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.28, 0.08), silverMat);
            noseGuard.position.set(0, 0.62, -0.50);
            this.vipHeadGroup.add(noseGuard);

            // Helmet Side Wings
            [-1, 1].forEach(side => {
                const wing = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.44, 0.34, 2, 0.03), silverMat);
                wing.position.set(side * 0.68, 0.92, 0.04);
                wing.rotation.z = side * -0.25;
                wing.rotation.x = -0.25;
                this.vipHeadGroup.add(wing);
            });

            // Golden Locks at back of head
            const hairBack = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.88, 0.22, 3, 0.08), hairMat);
            hairBack.position.set(0, 0.38, 0.48);
            this.vipHeadGroup.add(hairBack);

            // 6 Asgardian Silver Chest Discs
            const discGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.06, 18);
            discGeo.rotateX(Math.PI / 2);
            [-0.26, 0.26].forEach(dx => {
                [0.86, 0.58, 0.30].forEach(dy => {
                    const disc = new THREE.Mesh(discGeo, silverMat);
                    disc.position.set(dx, dy, -0.405);
                    this.vipBodyGroup.add(disc);
                });
            });

            // Crimson Flowing Cape
            const cape = new THREE.Mesh(new RoundedBoxGeometry(1.22, 1.52, 0.08, 3, 0.03), crimsonMat);
            cape.position.set(0, 0.35, 0.44);
            cape.rotation.x = 0.16;
            cape.castShadow = true;
            this.vipBodyGroup.add(cape);

            // 3D Mjolnir Hammer mounted at hip belt
            const mjolnirGroup = new THREE.Group();
            const hammerHead = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.26, 0.26, 3, 0.04), silverMat);
            mjolnirGroup.add(hammerHead);
            const handleMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
            const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.48, 12), handleMat);
            handle.position.y = -0.32;
            mjolnirGroup.add(handle);
            mjolnirGroup.position.set(-0.68, 0.05, -0.1);
            mjolnirGroup.rotation.z = 0.35;
            this.vipBodyGroup.add(mjolnirGroup);
        } else if (skinKey === 'captain') {
            // Winged 'A' Helmet, Star Chest Emblem, Red/White Belly Stripes, Iconic Vibranium Shield on Back!
            const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
            const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
            const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.25 });

            // Helmet Side Wings
            [-1, 1].forEach(side => {
                const wing = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.28, 0.22, 2, 0.02), whiteMat);
                wing.position.set(side * 0.64, 0.82, -0.05);
                wing.rotation.y = side * -0.2;
                this.vipHeadGroup.add(wing);
            });

            // Forehead 'A' Badge
            const badgeA = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.20, 0.08, 2, 0.02), whiteMat);
            badgeA.position.set(0, 0.82, -0.49);
            this.vipHeadGroup.add(badgeA);

            // Chest White Star
            const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), whiteMat);
            star.scale.set(1, 1, 0.3);
            star.position.set(0, 0.82, -0.41);
            this.vipBodyGroup.add(star);

            // Red & White Abdominal Stripes
            [-0.24, -0.08, 0.08, 0.24].forEach((sx, idx) => {
                const stripe = new THREE.Mesh(
                    new THREE.BoxGeometry(0.14, 0.48, 0.06),
                    idx % 2 === 0 ? redMat : whiteMat
                );
                stripe.position.set(sx, 0.36, -0.39);
                this.vipBodyGroup.add(stripe);
            });

            // Iconic Red-White-Blue Vibranium Shield mounted on Back!
            const shieldGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.12, 32);
            shieldGeo.rotateX(Math.PI / 2);
            const shieldMat = new THREE.MeshStandardMaterial({
                map: captainShieldTex,
                metalness: 0.55,
                roughness: 0.2
            });
            const shield = new THREE.Mesh(shieldGeo, [blueMat, shieldMat, shieldMat]);
            shield.position.set(0, 0.58, 0.46);
            shield.castShadow = true;
            this.vipBodyGroup.add(shield);
        } else if (skinKey === 'spiderman') {
            // Full Masked Spider-Man Head with Sculpted Angular White Lenses + Black Rims + Web Chest Suit!
            this.snoutMesh.visible = false;
            this.noseMesh.visible = false;
            this.leftEye.visible = false;
            this.rightEye.visible = false;

            const rimMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
            const lensMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

            [-1, 1].forEach(side => {
                const eyeGroup = new THREE.Group();
                const rim = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.20, 0.08, 3, 0.04), rimMat);
                const lens = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.13, 0.09, 3, 0.03), lensMat);
                eyeGroup.add(rim);
                eyeGroup.add(lens);
                eyeGroup.position.set(side * 0.26, 0.54, -0.48);
                eyeGroup.rotation.z = side * 0.28;
                eyeGroup.rotation.y = side * -0.18;
                this.vipHeadGroup.add(eyeGroup);
            });

            // Webbed Spider Chest Plate
            const chestWeb = new THREE.Mesh(
                new RoundedBoxGeometry(0.76, 0.72, 0.08, 3, 0.04),
                new THREE.MeshStandardMaterial({ map: spidermanWebTex, roughness: 0.3 })
            );
            chestWeb.position.set(0, 0.62, -0.39);
            this.vipBodyGroup.add(chestWeb);
        } else if (skinKey === 'maczt') {
            // VIP Nhân Viên Maczt: Tech Visor Glasses, Customer Support Headset + Boom Mic, Branded MACZT Chest & Back Uniform + ID Lanyard!
            const frameMat = new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.7, roughness: 0.2 });
            const visorMat = new THREE.MeshStandardMaterial({
                color: 0x38bdf8,
                emissive: 0x0284c7,
                emissiveIntensity: 0.55,
                transparent: true,
                opacity: 0.85,
                roughness: 0.1
            });
            const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.3 });

            // Sleek Tech Visor Glasses
            const visor = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.20, 0.10, 3, 0.03), visorMat);
            visor.position.set(0, 0.56, -0.50);
            this.vipHeadGroup.add(visor);

            const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.12), frameMat);
            bridge.position.set(0, 0.64, -0.50);
            this.vipHeadGroup.add(bridge);

            // Operator Headset + Mic
            const earCup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.10, 16), orangeMat);
            earCup.rotation.z = Math.PI / 2;
            earCup.position.set(-0.65, 0.56, 0);
            this.vipHeadGroup.add(earCup);

            const micArm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.48), frameMat);
            micArm.position.set(-0.62, 0.42, -0.24);
            micArm.rotation.y = -0.35;
            this.vipHeadGroup.add(micArm);

            // Branded MACZT VIP Uniform Front & Back Panels
            const uniformMat = new THREE.MeshStandardMaterial({ map: macztLogoTex, roughness: 0.25 });
            const frontUniform = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.82, 0.08, 3, 0.04), uniformMat);
            frontUniform.position.set(0, 0.58, -0.39);
            this.vipBodyGroup.add(frontUniform);

            const backUniform = new THREE.Mesh(new RoundedBoxGeometry(0.94, 0.90, 0.08, 3, 0.04), uniformMat);
            backUniform.position.set(0, 0.58, 0.39);
            this.vipBodyGroup.add(backUniform);

            // VIP Employee ID Card Lanyard
            const idCard = new THREE.Mesh(
                new RoundedBoxGeometry(0.22, 0.30, 0.04, 2, 0.01),
                new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x38bdf8, emissiveIntensity: 0.25 })
            );
            idCard.position.set(0.28, 0.28, -0.43);
            idCard.rotation.z = -0.12;
            this.vipBodyGroup.add(idCard);
        } else if (skinKey === 'hiepkhach') {
            // VIP Hiệp Khách: búi tóc + trâm vàng, khăn buộc trán tím có đuôi bay, áo choàng cổ chéo và đai lưng.
            const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.15 });
            const purpleMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, emissive: 0x4c1d95, emissiveIntensity: 0.35, roughness: 0.35 });
            const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xa16207, emissiveIntensity: 0.3, roughness: 0.25, metalness: 0.75 });
            const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
            const cyanMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0891b2, emissiveIntensity: 0.6, roughness: 0.2 });

            const hairCap = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.3, 1.02, 4, 0.12), hairMat);
            hairCap.position.set(0, 0.86, 0.02);
            this.vipHeadGroup.add(hairCap);
            const bun = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), hairMat);
            bun.position.set(0, 1.12, 0.1);
            this.vipHeadGroup.add(bun);
            const bunRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 20), goldMat);
            bunRing.rotation.x = Math.PI / 2;
            bunRing.position.set(0, 1.0, 0.1);
            this.vipHeadGroup.add(bunRing);
            const hairpin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), goldMat);
            hairpin.rotation.z = Math.PI / 2 - 0.25;
            hairpin.position.set(0, 1.14, 0.1);
            this.vipHeadGroup.add(hairpin);

            const headband = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.13, 1.04, 3, 0.05), purpleMat);
            headband.position.set(0, 0.74, 0);
            this.vipHeadGroup.add(headband);
            const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), cyanMat);
            gem.position.set(0, 0.74, -0.53);
            this.vipHeadGroup.add(gem);
            [-1, 1].forEach(side => {
                const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.03), purpleMat);
                tail.position.set(side * 0.13, 0.46, 0.56);
                tail.rotation.set(0.42, 0, side * 0.22);
                this.vipHeadGroup.add(tail);
            });

            [-1, 1].forEach(side => {
                const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.78, 0.05), whiteMat);
                lapel.position.set(side * 0.16, 0.74, -0.385);
                lapel.rotation.z = -side * 0.48;
                this.vipBodyGroup.add(lapel);
                const trim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.055), cyanMat);
                trim.position.set(side * 0.24, 0.74, -0.39);
                trim.rotation.z = -side * 0.48;
                this.vipBodyGroup.add(trim);
                const pad = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.14, 0.62, 3, 0.05), purpleMat);
                pad.position.set(side * 0.66, 1.13, 0);
                pad.rotation.z = -side * 0.18;
                this.vipBodyGroup.add(pad);
            });
            const sash = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.2, 0.78, 3, 0.06), purpleMat);
            sash.position.set(0, 0.16, 0);
            this.vipBodyGroup.add(sash);
            const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.17, 0.06, 2, 0.03), goldMat);
            buckle.position.set(0, 0.16, -0.4);
            this.vipBodyGroup.add(buckle);
            [-1, 1].forEach(side => {
                const sashTail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.03), purpleMat);
                sashTail.position.set(side * 0.12 + 0.28, -0.12, -0.41);
                sashTail.rotation.z = side * 0.12;
                this.vipBodyGroup.add(sashTail);
            });
        }
    }

    applySkin(skinKey) {
        const palette = SKINS[skinKey];
        if (!palette) return;
        Object.keys(this.materials).forEach(key => {
            this.materials[key].color.setHex(palette[key]);
            if (key === 'eyes') {
                this.materials[key].emissive.setHex(palette[key]);
            }
        });
        this.buildVipAccessories(skinKey);
    }

    buildMesh() {
        this.bodyPivot = new THREE.Group();
        this.bodyPivot.position.y = 1.15;
        this.root.add(this.bodyPivot);

        const torsoGeo = new RoundedBoxGeometry(1.18, 1.15, 0.74, 4, 0.18);
        this.torso = new THREE.Mesh(torsoGeo, this.materials.body);
        this.torso.position.y = 0.58;
        this.torso.castShadow = true;
        this.torso.receiveShadow = true;
        this.bodyPivot.add(this.torso);

        const bellyGeo = new RoundedBoxGeometry(0.68, 0.62, 0.1, 3, 0.08);
        this.bellyMesh = new THREE.Mesh(bellyGeo, this.materials.belly);
        this.bellyMesh.position.set(0, 0.56, -0.35);
        this.bodyPivot.add(this.bellyMesh);

        const waistGeo = new RoundedBoxGeometry(1.10, 0.26, 0.70, 3, 0.1);
        const waistMesh = new THREE.Mesh(waistGeo, this.materials.limbs);
        waistMesh.position.y = 0.02;
        waistMesh.castShadow = true;
        this.bodyPivot.add(waistMesh);

        this.vipBodyGroup = new THREE.Group();
        this.bodyPivot.add(this.vipBodyGroup);

        this.headPivot = new THREE.Group();
        this.headPivot.position.y = 1.22;
        this.bodyPivot.add(this.headPivot);

        const headGeo = new RoundedBoxGeometry(1.24, 0.96, 0.98, 5, 0.26);
        const headMesh = new THREE.Mesh(headGeo, this.materials.head);
        headMesh.position.y = 0.48;
        headMesh.castShadow = true;
        headMesh.receiveShadow = true;
        this.headPivot.add(headMesh);

        const earGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 24);
        earGeo.rotateX(Math.PI / 2);

        this.leftEar = new THREE.Mesh(earGeo, this.materials.ears);
        this.leftEar.position.set(-0.47, 0.96, -0.02);
        this.leftEar.castShadow = true;
        this.headPivot.add(this.leftEar);

        this.rightEar = new THREE.Mesh(earGeo, this.materials.ears);
        this.rightEar.position.set(0.47, 0.96, -0.02);
        this.rightEar.castShadow = true;
        this.headPivot.add(this.rightEar);

        const snoutGeo = new RoundedBoxGeometry(0.46, 0.32, 0.22, 4, 0.11);
        this.snoutMesh = new THREE.Mesh(snoutGeo, this.materials.snout);
        this.snoutMesh.position.set(0, 0.36, -0.47);
        this.headPivot.add(this.snoutMesh);

        const noseGeo = new RoundedBoxGeometry(0.16, 0.11, 0.08, 2, 0.03);
        this.noseMesh = new THREE.Mesh(noseGeo, this.materials.nose);
        this.noseMesh.position.set(0, 0.42, -0.57);
        this.headPivot.add(this.noseMesh);

        const eyeGeo = new THREE.SphereGeometry(0.068, 16, 16);
        this.leftEye = new THREE.Mesh(eyeGeo, this.materials.eyes);
        this.leftEye.position.set(-0.24, 0.56, -0.47);
        this.headPivot.add(this.leftEye);

        this.rightEye = new THREE.Mesh(eyeGeo, this.materials.eyes);
        this.rightEye.position.set(0.24, 0.56, -0.47);
        this.headPivot.add(this.rightEye);

        this.vipHeadGroup = new THREE.Group();
        this.headPivot.add(this.vipHeadGroup);

        const createArm = (sideSign) => {
            const shoulderPivot = new THREE.Group();
            shoulderPivot.position.set(sideSign * 0.82, 1.02, 0);

            const armGeo = new RoundedBoxGeometry(0.36, 0.88, 0.38, 4, 0.13);
            const armMesh = new THREE.Mesh(armGeo, this.materials.limbs);
            armMesh.position.y = -0.38;
            armMesh.castShadow = true;
            shoulderPivot.add(armMesh);

            const pawGeo = new THREE.TorusGeometry(0.15, 0.075, 12, 20, Math.PI * 1.45);
            pawGeo.rotateY(Math.PI / 2);
            pawGeo.rotateX(Math.PI * 0.75);
            const pawMesh = new THREE.Mesh(pawGeo, this.materials.paws);
            pawMesh.position.set(0, -0.88, -0.03);
            pawMesh.castShadow = true;
            shoulderPivot.add(pawMesh);

            return shoulderPivot;
        };

        // Left Arm -> Shampoo Bomb
        this.leftArmGroup = createArm(-1);
        this.bodyPivot.add(this.leftArmGroup);

        this.leftBombHandPoint = new THREE.Object3D();
        this.leftBombHandPoint.position.set(0, -0.92, -0.14);
        this.leftArmGroup.add(this.leftBombHandPoint);

        this.heldShampoo = createShampooBottleMesh(1.12);
        this.heldShampoo.position.copy(this.leftBombHandPoint.position);
        this.heldShampoo.rotation.x = -Math.PI / 2.2;
        this.leftArmGroup.add(this.heldShampoo);
        this.throwAnimTimer = 0;

        // Right Arm -> Laser Blaster
        this.rightArmGroup = createArm(1);
        this.bodyPivot.add(this.rightArmGroup);

        this.gunGroup = new THREE.Group();
        this.gunGroup.position.set(0, -0.86, -0.18);
        this.gunGroup.rotation.x = -Math.PI / 2;

        const gunBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.78 });
        const gunAccentMat = new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x06b6d4,
            emissiveIntensity: 0.95,
            roughness: 0.2
        });

        const grip = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.28, 0.16, 2, 0.03), gunBodyMat);
        grip.position.set(0, -0.05, 0.05);
        this.gunGroup.add(grip);

        const barrel = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.22, 0.76, 3, 0.04), gunBodyMat);
        barrel.position.set(0, 0.1, -0.24);
        barrel.castShadow = true;
        this.gunGroup.add(barrel);

        this.gunCoreMat = gunAccentMat;
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.07, 0.52), this.gunCoreMat);
        core.position.set(0, 0.12, -0.26);
        this.gunGroup.add(core);

        this.muzzlePoint = new THREE.Object3D();
        this.muzzlePoint.position.set(0, 0.1, -0.66);
        this.gunGroup.add(this.muzzlePoint);

        this.muzzleFlashMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
        this.muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 10), this.muzzleFlashMat);
        this.muzzleFlash.position.copy(this.muzzlePoint.position);
        this.muzzleFlash.visible = false;
        this.gunGroup.add(this.muzzleFlash);

        this.rightArmGroup.add(this.gunGroup);
        this.recoilAmount = 0;
        this.stepTimer = 0;

        const createLeg = (sideSign) => {
            const hipPivot = new THREE.Group();
            hipPivot.position.set(sideSign * 0.31, 0, 0);

            const legGeo = new RoundedBoxGeometry(0.46, 1.05, 0.52, 4, 0.14);
            const legMesh = new THREE.Mesh(legGeo, this.materials.limbs);
            legMesh.position.y = -0.52;
            legMesh.castShadow = true;
            legMesh.receiveShadow = true;
            hipPivot.add(legMesh);

            const footGeo = new RoundedBoxGeometry(0.48, 0.18, 0.62, 3, 0.07);
            const footMesh = new THREE.Mesh(footGeo, this.materials.paws);
            footMesh.position.set(0, -1.04, -0.05);
            footMesh.castShadow = true;
            hipPivot.add(footMesh);

            return hipPivot;
        };

        this.leftLeg = createLeg(-1);
        this.rightLeg = createLeg(1);
        this.bodyPivot.add(this.leftLeg);
        this.bodyPivot.add(this.rightLeg);

        this.buildMeleeWeapons();
        scene.add(this.root);
    }

    // Vũ khí cận chiến cho chế độ Sinh tồn: thương, cung, kiếm + khiên.
    buildMeleeWeapons() {
        this.meleeKind = null;
        this.meleeAttackTimer = 0;
        this.meleeAttackDuration = 0.3;
        this.meleeCombatTimer = 0;

        const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.3, metalness: 0.8, roughness: 0.25 });
        const shaftMat = new THREE.MeshStandardMaterial({ color: 0x3730a3, metalness: 0.45, roughness: 0.35 });
        const glowMat = new THREE.MeshStandardMaterial({ color: 0xcffafe, emissive: 0x22d3ee, emissiveIntensity: 1.6, metalness: 0.3, roughness: 0.12 });
        const auraMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
        const tasselMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.3, roughness: 0.6 });
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.55, metalness: 0.1 });
        const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.35, metalness: 0.9, roughness: 0.18 });

        this.meleeGroup = new THREE.Group();
        this.bodyPivot.add(this.meleeGroup);

        // THƯƠNG: mũi chỉ về -Z, gốc tại tay cầm.
        const spear = new THREE.Group();
        const shaftGeo = new THREE.CylinderGeometry(0.055, 0.055, 3.7, 10);
        shaftGeo.rotateX(Math.PI / 2);
        const shaft = new THREE.Mesh(shaftGeo, shaftMat);
        shaft.position.z = -0.55;
        shaft.castShadow = true;
        spear.add(shaft);
        [-1.6, -0.2, 1.2].forEach(z => {
            const ringGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.12, 10);
            ringGeo.rotateX(Math.PI / 2);
            const ring = new THREE.Mesh(ringGeo, goldMat);
            ring.position.z = z;
            spear.add(ring);
        });
        const collarGeo = new THREE.CylinderGeometry(0.07, 0.13, 0.26, 10);
        collarGeo.rotateX(-Math.PI / 2);
        const collar = new THREE.Mesh(collarGeo, goldMat);
        collar.position.z = -2.46;
        spear.add(collar);
        const bladeGeo = new THREE.ConeGeometry(0.2, 1.05, 4);
        bladeGeo.rotateX(-Math.PI / 2);
        const blade = new THREE.Mesh(bladeGeo, glowMat);
        blade.scale.set(1, 0.42, 1);
        blade.position.z = -3.1;
        spear.add(blade);
        const aura = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), auraMat);
        aura.scale.set(1, 0.7, 2.4);
        aura.position.z = -3.0;
        spear.add(aura);
        this.spearAura = aura;
        const tasselGeo = new THREE.ConeGeometry(0.17, 0.5, 8);
        const tassel = new THREE.Mesh(tasselGeo, tasselMat);
        tassel.position.set(0, -0.2, -2.3);
        spear.add(tassel);
        this.spearModel = spear;
        this.meleeGroup.add(spear);

        // CUNG: cầm dọc ở tay trái, gốc tại chỗ nắm.
        const bow = new THREE.Group();
        const bowRadius = 0.95;
        const bowArc = Math.PI * 0.82;
        const limbGeo = new THREE.TorusGeometry(bowRadius, 0.055, 6, 24, bowArc);
        limbGeo.rotateZ(-bowArc / 2);
        limbGeo.rotateY(Math.PI / 2);
        const limb = new THREE.Mesh(limbGeo, woodMat);
        limb.position.z = bowRadius;
        bow.add(limb);
        const tipZ = bowRadius - Math.cos(bowArc / 2) * bowRadius;
        const tipY = Math.sin(bowArc / 2) * bowRadius;
        [-1, 1].forEach(side => {
            const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), goldMat);
            tip.position.set(0, side * tipY, tipZ);
            bow.add(tip);
        });
        const gripGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.32, 8);
        const grip = new THREE.Mesh(gripGeo, goldMat);
        bow.add(grip);
        this.bowStringPositions = new Float32Array([0, tipY, tipZ, 0, 0, tipZ, 0, -tipY, tipZ]);
        const stringGeo = new THREE.BufferGeometry();
        stringGeo.setAttribute('position', new THREE.BufferAttribute(this.bowStringPositions, 3));
        this.bowString = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xe0f2fe }));
        bow.add(this.bowString);
        this.bowRestZ = tipZ;
        const arrow = new THREE.Group();
        const arrowShaftGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6);
        arrowShaftGeo.rotateX(Math.PI / 2);
        arrow.add(new THREE.Mesh(arrowShaftGeo, woodMat));
        const arrowTipGeo = new THREE.ConeGeometry(0.07, 0.24, 6);
        arrowTipGeo.rotateX(-Math.PI / 2);
        const arrowTip = new THREE.Mesh(arrowTipGeo, glowMat);
        arrowTip.position.z = -0.78;
        arrow.add(arrowTip);
        this.nockedArrow = arrow;
        bow.add(arrow);
        this.bowModel = bow;
        this.meleeGroup.add(bow);

        // KIẾM: gắn vào tay phải, lưỡi chỉ về -Z.
        const sword = new THREE.Group();
        sword.position.set(0, -0.88, -0.05);
        const hiltGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.36, 8);
        hiltGeo.rotateX(Math.PI / 2);
        const hilt = new THREE.Mesh(hiltGeo, woodMat);
        hilt.position.z = 0.05;
        sword.add(hilt);
        const guard = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.1, 0.14, 2, 0.03), goldMat);
        guard.position.z = -0.16;
        sword.add(guard);
        const swordBlade = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.045, 1.6), steelMat);
        swordBlade.position.z = -1.0;
        swordBlade.castShadow = true;
        sword.add(swordBlade);
        const swordTipGeo = new THREE.ConeGeometry(0.12, 0.34, 4);
        swordTipGeo.rotateX(-Math.PI / 2);
        const swordTip = new THREE.Mesh(swordTipGeo, steelMat);
        swordTip.scale.set(1, 0.38, 1);
        swordTip.position.z = -1.96;
        sword.add(swordTip);
        const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldMat);
        pommel.position.z = 0.26;
        sword.add(pommel);
        this.swordModel = sword;
        this.rightArmGroup.add(sword);

        // KHIÊN: tròn, mặt hướng về trước.
        const shield = new THREE.Group();
        const plateGeo = new THREE.CylinderGeometry(0.66, 0.66, 0.12, 28);
        plateGeo.rotateX(Math.PI / 2);
        const plateMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.55, roughness: 0.3 });
        const plate = new THREE.Mesh(plateGeo, plateMat);
        plate.castShadow = true;
        shield.add(plate);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 8, 28), goldMat);
        shield.add(rim);
        const boss = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), goldMat);
        boss.scale.set(1, 1, 0.6);
        boss.position.z = -0.07;
        shield.add(boss);
        const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 6, 24), glowMat);
        emblem.position.z = -0.065;
        shield.add(emblem);
        this.shieldModel = shield;
        this.meleeGroup.add(shield);

        this.meleeMats = { shaft: shaftMat, gold: goldMat, glow: glowMat, aura: auraMat, tassel: tasselMat, wood: woodMat, steel: steelMat, plate: plateMat };
        this.setMeleeWeapon(null);
    }

    // Đổi màu vũ khí theo skin (mỗi nhóm vũ khí có bảng màu riêng).
    setMeleePalette(p) {
        const m = this.meleeMats;
        if (!m || !p) return;
        const paint = (mat, hex, glowScale) => {
            mat.color.setHex(hex);
            if (mat.emissive) mat.emissive.set(hex).multiplyScalar(glowScale);
        };
        paint(m.shaft, p.shaft, 0.2);
        paint(m.gold, p.gold, 0.4);
        paint(m.glow, p.glow, 1.0);
        paint(m.aura, p.aura, 0);
        paint(m.tassel, p.tassel, 0.3);
        paint(m.wood, p.wood, 0.1);
        paint(m.steel, p.steel, 0.5);
        paint(m.plate, p.plate, 0.15);
    }

    setMeleeWeapon(kind) {
        this.meleeKind = ['spear', 'bow', 'sword'].includes(kind) ? kind : null;
        if (!this.spearModel) return;
        this.spearModel.visible = this.meleeKind === 'spear';
        this.bowModel.visible = this.meleeKind === 'bow';
        this.swordModel.visible = this.meleeKind === 'sword';
        this.shieldModel.visible = this.meleeKind === 'sword';
        if (this.vipRightArmGroup) this.vipRightArmGroup.visible = this.meleeKind === null;
        this.meleeAttackTimer = 0;
        this.meleeCombatTimer = 0;
        if (this.bodyPivot) this.bodyPivot.rotation.y = 0;
        this.meleePose = null;
    }

    triggerMeleeAttack() {
        if (!this.meleeKind) return;
        this.meleeAttackDuration = this.meleeKind === 'sword' ? 0.36 : this.meleeKind === 'spear' ? 0.32 : 0.3;
        this.meleeAttackTimer = this.meleeAttackDuration;
        this.meleeCombatTimer = 1.4;
    }

    animateMelee(dt, elapsedTime, isMenuShowcase) {
        if (!this.meleeKind) return;
        if (this.meleeAttackTimer > 0) this.meleeAttackTimer = Math.max(0, this.meleeAttackTimer - dt);
        if (this.meleeCombatTimer > 0) this.meleeCombatTimer = Math.max(0, this.meleeCombatTimer - dt);
        const attacking = this.meleeAttackTimer > 0;
        const p = attacking ? 1 - this.meleeAttackTimer / this.meleeAttackDuration : 1;
        const handPos = (side, angle) => new THREE.Vector3(side * 0.82, 1.02 - 0.88 * Math.cos(angle), -0.88 * Math.sin(angle));
        const lerp = THREE.MathUtils.lerp;
        const k = isMenuShowcase ? 1 : Math.min(1, dt * 16);
        // Tư thế tay được làm mượt riêng để không bị animation đi bộ ghi đè.
        const pose = this.meleePose || (this.meleePose = { rx: 0.55, rz: -0.1, lx: 0.4, lz: 0.08, twist: 0 });

        if (this.meleeKind === 'spear') {
            let armAngle = 0.55;
            let push = 0;
            if (attacking) {
                if (p < 0.3) { armAngle = 0.55 - 0.3 * (p / 0.3); push = -0.35 * (p / 0.3); }
                else if (p < 0.6) { const t = (p - 0.3) / 0.3; armAngle = 0.25 + 1.2 * t; push = -0.35 + 1.75 * t; }
                else { const t = (p - 0.6) / 0.4; armAngle = 1.45 - 0.9 * t; push = 1.4 * (1 - t); }
                pose.rx = armAngle;
            } else {
                if (isMenuShowcase) armAngle += Math.sin(elapsedTime * 2.2) * 0.05;
                pose.rx = lerp(pose.rx, armAngle, k);
            }
            this.rightArmGroup.rotation.x = pose.rx;
            this.rightArmGroup.rotation.z = -0.1;
            const hand = handPos(1, pose.rx);
            this.spearModel.position.set(hand.x - 0.08, hand.y + 0.02, hand.z + 0.75 - push);
            this.spearModel.rotation.set(0.1, 0.06, 0);
            if (this.spearAura) {
                const pulse = 1 + Math.sin(elapsedTime * 9) * 0.12 + (attacking ? 0.5 : 0);
                this.spearAura.scale.set(pulse, 0.7 * pulse, 2.4 * pulse);
            }
            if (attacking) this.leftArmGroup.rotation.x = 0.9;
        } else if (this.meleeKind === 'bow') {
            const aiming = this.meleeCombatTimer > 0 || isMenuShowcase;
            pose.lx = lerp(pose.lx, aiming ? 1.45 : 0.35, k);
            pose.lz = lerp(pose.lz, aiming ? -0.25 : 0.08, k);
            this.leftArmGroup.rotation.x = pose.lx;
            this.leftArmGroup.rotation.z = pose.lz;
            const lh = handPos(-1, pose.lx);
            const aimBlend = THREE.MathUtils.clamp((pose.lx - 0.35) / 1.1, 0, 1);
            this.bowModel.position.set(lh.x + 0.32 * aimBlend, lh.y, lh.z - 0.05);
            this.bowModel.rotation.set(-0.9 * (1 - aimBlend), 0, 0.18 * aimBlend);
            let draw = 0;
            if (aiming) {
                draw = attacking ? (p < 0.25 ? 0 : Math.min(1, (p - 0.25) / 0.6)) : 1;
                if (isMenuShowcase) draw = 0.75 + Math.sin(elapsedTime * 2) * 0.15;
                pose.rx = lerp(pose.rx, 1.35 - draw * 0.15, k);
                pose.rz = lerp(pose.rz, 0.35, k);
                this.rightArmGroup.rotation.x = pose.rx;
                this.rightArmGroup.rotation.z = pose.rz;
            } else {
                pose.rx = this.rightArmGroup.rotation.x;
                pose.rz = this.rightArmGroup.rotation.z;
            }
            const pullZ = this.bowRestZ + draw * 0.62;
            this.bowStringPositions[5] = pullZ;
            this.bowString.geometry.attributes.position.needsUpdate = true;
            this.nockedArrow.visible = aiming && draw > 0.05;
            this.nockedArrow.position.set(0, 0, pullZ - 0.62);
        } else {
            let armAngle = 0.65;
            let twist = 0;
            if (attacking) {
                if (p < 0.28) { const t = p / 0.28; armAngle = 0.65 + 1.95 * t; twist = 0.45 * t; }
                else if (p < 0.6) { const t = (p - 0.28) / 0.32; armAngle = 2.6 - 2.85 * t; twist = 0.45 - 1.0 * t; }
                else { const t = (p - 0.6) / 0.4; armAngle = -0.25 + 0.9 * t; twist = -0.55 * (1 - t); }
                pose.rx = armAngle;
                pose.twist = twist;
            } else {
                if (isMenuShowcase) armAngle += Math.sin(elapsedTime * 2.2) * 0.05;
                pose.rx = lerp(pose.rx, armAngle, k);
                pose.twist = lerp(pose.twist, 0, k);
            }
            this.rightArmGroup.rotation.x = pose.rx;
            this.rightArmGroup.rotation.z = -0.12;
            this.bodyPivot.rotation.y = pose.twist;
            pose.lx = lerp(pose.lx, 1.05, k);
            this.leftArmGroup.rotation.x = pose.lx;
            this.leftArmGroup.rotation.z = -0.12;
            const sh = handPos(-1, pose.lx);
            this.shieldModel.position.set(sh.x + 0.12, sh.y + 0.05, sh.z - 0.16);
            this.shieldModel.rotation.set(0, 0.28, 0);
        }
    }

    setWeaponsEquipped(equipped) {
        this.weaponsVisible = equipped;
        if (this.gunGroup) this.gunGroup.visible = equipped;
        if (this.heldShampoo) this.heldShampoo.visible = equipped;
        if (this.muzzleFlash && !equipped) this.muzzleFlash.visible = false;
    }

    animate(dt, speed, isGrounded, verticalVelocity, elapsedTime, aimPitchAngle = 0, isAimingBomb = false, isMenuShowcase = false) {
        if (isMenuShowcase) {
            const idleWave = Math.sin(elapsedTime * 2.4);
            this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, dt * 10);
            this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, dt * 10);
            this.leftArmGroup.rotation.x = 0.12 + idleWave * 0.05;
            this.leftArmGroup.rotation.z = 0.14;
            this.rightArmGroup.rotation.x = 1.25 + Math.cos(elapsedTime * 2.2) * 0.06;
            this.rightArmGroup.rotation.z = -0.12;
            this.bodyPivot.position.y = 1.15 + idleWave * 0.035;
            this.bodyPivot.rotation.z = 0;
            this.headPivot.rotation.y = Math.sin(elapsedTime * 1.4) * 0.14;
            this.muzzleFlash.visible = false;
            this.heldShampoo.visible = this.weaponsVisible;
            if (this.meleeKind) {
                this.leftArmGroup.rotation.z = 0.14;
                this.animateMelee(dt, elapsedTime, true);
            }
            return;
        }

        const isMoving = speed > 0.15;
        this.recoilAmount = THREE.MathUtils.lerp(this.recoilAmount, 0, dt * 18);
        this.muzzleFlash.visible = this.weaponsVisible && this.recoilAmount > 0.55;
        if (this.throwAnimTimer > 0) this.throwAnimTimer -= dt;
        this.heldShampoo.visible = this.weaponsVisible && this.throwAnimTimer <= 0.15;

        if (!isGrounded) {
            const targetArmAngle = THREE.MathUtils.clamp(verticalVelocity * 0.15 + 1.2, 0.4, 2.4);
            if (!isAimingBomb && this.throwAnimTimer <= 0) {
                this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, targetArmAngle, dt * 12);
                this.leftArmGroup.rotation.z = THREE.MathUtils.lerp(this.leftArmGroup.rotation.z, 0.25, dt * 10);
            }
            if (!this.weaponsVisible) {
                this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, targetArmAngle, dt * 12);
                this.rightArmGroup.rotation.z = THREE.MathUtils.lerp(this.rightArmGroup.rotation.z, -0.25, dt * 10);
            }
            this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -0.35, dt * 10);
            this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0.25, dt * 10);
            this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, 1.15, dt * 10);
        } else if (isMoving) {
            const walkFreq = 11.5;
            const swing = Math.sin(elapsedTime * walkFreq) * 0.85;
            const bounce = Math.abs(Math.cos(elapsedTime * walkFreq)) * 0.12;

            this.stepTimer += dt * walkFreq;
            if (this.stepTimer >= Math.PI) {
                this.stepTimer -= Math.PI;
                sound.playStep();
            }

            this.leftLeg.rotation.x = swing;
            this.rightLeg.rotation.x = -swing;

            if (!isAimingBomb && this.throwAnimTimer <= 0) {
                this.leftArmGroup.rotation.x = -swing * 0.9;
                this.leftArmGroup.rotation.z = 0.08;
            }
            if (!this.weaponsVisible) {
                this.rightArmGroup.rotation.x = swing * 0.9;
                this.rightArmGroup.rotation.z = -0.08;
            }

            this.bodyPivot.position.y = 1.15 + bounce;
            this.bodyPivot.rotation.z = Math.sin(elapsedTime * walkFreq) * 0.045;
            this.headPivot.rotation.y = Math.sin(elapsedTime * walkFreq * 0.5) * 0.06;
        } else {
            const idleWave = Math.sin(elapsedTime * 2.5);
            this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, dt * 10);
            this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, dt * 10);

            if (!isAimingBomb && this.throwAnimTimer <= 0) {
                this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, 0, dt * 10);
                this.leftArmGroup.rotation.z = 0.08 + idleWave * 0.03;
            }
            if (!this.weaponsVisible) {
                this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, 0, dt * 10);
                this.rightArmGroup.rotation.z = -0.08 - idleWave * 0.03;
            }

            this.bodyPivot.position.y = 1.15 + idleWave * 0.025;
            this.bodyPivot.rotation.z = THREE.MathUtils.lerp(this.bodyPivot.rotation.z, 0, dt * 8);
            this.headPivot.rotation.y = Math.sin(elapsedTime * 1.1) * 0.08;
        }

        if (this.weaponsVisible) {
            if (isAimingBomb) {
                this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, 2.55, dt * 16);
                this.leftArmGroup.rotation.z = THREE.MathUtils.lerp(this.leftArmGroup.rotation.z, 0.16, dt * 16);
            } else if (this.throwAnimTimer > 0) {
                this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, 0.55, dt * 22);
            }

            const targetRightArmPitch = Math.PI / 2 + aimPitchAngle + this.recoilAmount * 0.45;
            this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, targetRightArmPitch, dt * 24);
            this.rightArmGroup.rotation.z = -0.06;
        }
        if (this.meleeKind) this.animateMelee(dt, elapsedTime, false);
    }
}


// Instantiate Bearbrick Player
const player = new BearbrickCharacter('chrome');
