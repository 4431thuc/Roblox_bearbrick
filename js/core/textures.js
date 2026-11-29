'use strict';
// Texture thủ tục bằng canvas: stud Roblox, cỏ, nhãn dầu gội, logo VIP; mesh chai dầu gội.

// ==========================================
// 3. PROCEDURAL ROBLOX STUD, GRASS, SHAMPOO & VIP LOGO TEXTURES
// ==========================================
function createRobloxStudTexture(baseColorHex, studColorHex, repeatX = 10, repeatY = 10) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = baseColorHex;
    ctx.fillRect(0, 0, 128, 128);

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 128, 128);

    ctx.beginPath();
    ctx.arc(64, 64, 28, 0, Math.PI * 2);
    ctx.fillStyle = studColorHex;
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 8;
    return texture;
}

function createGrassStudTexture(repeatX = 50, repeatY = 50) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#2e8b3c';
    ctx.fillRect(0, 0, 128, 128);

    const grassShades = ['#257632', '#389e47', '#44b254'];
    for (let i = 0; i < 28; i++) {
        ctx.fillStyle = grassShades[i % grassShades.length];
        ctx.fillRect((i * 37) % 120, (i * 53) % 120, 8, 8);
    }

    ctx.strokeStyle = 'rgba(10, 45, 18, 0.26)';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 128, 128);

    ctx.beginPath();
    ctx.arc(64, 64, 27, 0, Math.PI * 2);
    ctx.fillStyle = '#3ba64b';
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(187, 247, 208, 0.35)';
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 8;
    return texture;
}

function createShampooLabelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 0, 128, 26);
    ctx.fillRect(0, 102, 128, 26);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BEAR', 64, 58);
    ctx.fillStyle = '#059669';
    ctx.font = '900 18px Inter, sans-serif';
    ctx.fillText('WASH', 64, 83);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
}

// Custom Canvas Textures for VIP Character Emblems & Signs
function createVipLogoTexture(type) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    if (type === 'batman') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(128, 128, 118, 72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#09090b';
        ctx.stroke();

        // Bat Silhouette
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.moveTo(128, 86);
        ctx.lineTo(138, 105);
        ctx.quadraticCurveTo(175, 88, 224, 112);
        ctx.quadraticCurveTo(192, 130, 198, 152);
        ctx.quadraticCurveTo(165, 138, 148, 162);
        ctx.lineTo(128, 178);
        ctx.lineTo(108, 162);
        ctx.quadraticCurveTo(91, 138, 58, 152);
        ctx.quadraticCurveTo(64, 130, 32, 112);
        ctx.quadraticCurveTo(81, 88, 118, 105);
        ctx.closePath();
        ctx.fill();
    } else if (type === 'captain_shield') {
        const rings = [
            { r: 122, c: '#dc2626' },
            { r: 96, c: '#f8fafc' },
            { r: 70, c: '#dc2626' },
            { r: 44, c: '#1d4ed8' }
        ];
        rings.forEach(rg => {
            ctx.fillStyle = rg.c;
            ctx.beginPath();
            ctx.arc(128, 128, rg.r, 0, Math.PI * 2);
            ctx.fill();
        });
        // White Star
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
            const a2 = a1 + Math.PI / 5;
            const x1 = 128 + Math.cos(a1) * 38;
            const y1 = 128 + Math.sin(a1) * 38;
            const x2 = 128 + Math.cos(a2) * 16;
            const y2 = 128 + Math.sin(a2) * 16;
            if (i === 0) ctx.moveTo(x1, y1);
            else ctx.lineTo(x1, y1);
            ctx.lineTo(x2, y2);
        }
        ctx.closePath();
        ctx.fill();
    } else if (type === 'spiderman') {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 4;
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
            ctx.beginPath();
            ctx.moveTo(128, 128);
            ctx.lineTo(128 + Math.cos(a) * 180, 128 + Math.sin(a) * 180);
            ctx.stroke();
        }
        [42, 84, 126].forEach(rad => {
            ctx.beginPath();
            ctx.arc(128, 128, rad, 0, Math.PI * 2);
            ctx.stroke();
        });
        // Spider Icon
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.ellipse(128, 134, 18, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(128, 102, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 6;
        [-1, 1].forEach(side => {
            for (let l = 0; l < 4; l++) {
                ctx.beginPath();
                ctx.moveTo(128 + side * 12, 116 + l * 10);
                ctx.lineTo(128 + side * 46, 92 + l * 22);
                ctx.lineTo(128 + side * 56, 118 + l * 22);
                ctx.stroke();
            }
        });
    } else if (type === 'maczt') {
        const grad = ctx.createLinearGradient(0, 0, 256, 256);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 10;
        ctx.strokeRect(12, 12, 232, 232);

        ctx.fillStyle = '#f97316';
        ctx.font = '900 58px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MACZT', 128, 126);

        ctx.fillStyle = '#38bdf8';
        ctx.font = '800 26px Inter, sans-serif';
        ctx.fillText('VIP STAFF', 128, 168);

        ctx.fillStyle = '#22c55e';
        ctx.fillRect(48, 188, 160, 12);
    } else if (type === 'pool_sign') {
        ctx.fillStyle = '#042f2e';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 10;
        ctx.strokeRect(10, 10, 236, 236);
        ctx.fillStyle = '#5eead4';
        ctx.font = '900 36px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(L('💧 HỒ NƯỚC', '💧 POOL'), 128, 106);
        ctx.fillStyle = '#fde047';
        ctx.font = '900 42px Inter, sans-serif';
        ctx.fillText('+5 HP / S', 128, 168);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
}

const shampooLabelTex = createShampooLabelTexture();
const batmanLogoTex = createVipLogoTexture('batman');
const captainShieldTex = createVipLogoTexture('captain_shield');
const spidermanWebTex = createVipLogoTexture('spiderman');
const macztLogoTex = createVipLogoTexture('maczt');
const poolSignTex = createVipLogoTexture('pool_sign');

function createShampooBottleMesh(scale = 1.0) {
    const bottle = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.22,
        roughness: 0.2,
        metalness: 0.1
    });
    const bodyMesh = new THREE.Mesh(
        new RoundedBoxGeometry(0.32 * scale, 0.52 * scale, 0.20 * scale, 4, 0.06 * scale),
        bodyMat
    );
    bodyMesh.castShadow = true;
    bottle.add(bodyMesh);

    const labelMat = new THREE.MeshStandardMaterial({ map: shampooLabelTex, roughness: 0.35 });
    const labelGeo = new THREE.PlaneGeometry(0.25 * scale, 0.34 * scale);
    const frontLabel = new THREE.Mesh(labelGeo, labelMat);
    frontLabel.position.set(0, -0.02 * scale, 0.103 * scale);
    bottle.add(frontLabel);

    const backLabel = new THREE.Mesh(labelGeo, labelMat);
    backLabel.rotation.y = Math.PI;
    backLabel.position.set(0, -0.02 * scale, -0.103 * scale);
    bottle.add(backLabel);

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 });
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * scale, 0.09 * scale, 0.09 * scale, 16), whiteMat);
    collar.position.y = 0.29 * scale;
    bottle.add(collar);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028 * scale, 0.028 * scale, 0.10 * scale, 12), whiteMat);
    stem.position.y = 0.37 * scale;
    bottle.add(stem);

    const nozzle = new THREE.Mesh(new RoundedBoxGeometry(0.068 * scale, 0.05 * scale, 0.18 * scale, 2, 0.015 * scale), whiteMat);
    nozzle.position.set(0, 0.42 * scale, 0.045 * scale);
    bottle.add(nozzle);

    return bottle;
}
