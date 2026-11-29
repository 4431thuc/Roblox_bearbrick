'use strict';
// Danh mục skin SKINS (màu từng bộ phận, giá, VIP). Thêm skin: thêm entry ở đây + phụ kiện trong bearbrick.js + icon trong game/shop.js.

// ==========================================
// 4. BEARBRICK CHARACTER BUILDER & 12-SKIN SHOP CATALOG (7 STANDARD + 5 VIP 3D)
// ==========================================
const SKINS = {
    chrome: {
        name: 'Classic Chrome',
        shortName: 'CHROME',
        vip: false,
        gradient: 'from-slate-200 via-zinc-500 to-zinc-900',
        gemCost: 0,
        targetCost: 0,
        body: 0x27272a, head: 0x3f3f46, ears: 0xe4e4e7, snout: 0xf4f4f5, nose: 0x09090b, belly: 0xd4d4d8, limbs: 0x18181b, paws: 0xe4e4e7, eyes: 0x38bdf8
    },
    cyber: {
        name: 'Neon Cyber',
        shortName: 'CYBER',
        vip: false,
        gradient: 'from-cyan-400 to-indigo-700',
        gemCost: 0,
        targetCost: 0,
        body: 0x1e1b4b, head: 0x312e81, ears: 0x22d3ee, snout: 0x67e8f9, nose: 0x083344, belly: 0x22d3ee, limbs: 0x1e1b4b, paws: 0x22d3ee, eyes: 0x22d3ee
    },
    gold: {
        name: 'Gold Edition',
        shortName: 'GOLD',
        vip: false,
        gradient: 'from-yellow-200 via-amber-400 to-amber-700',
        gemCost: 10,
        targetCost: 15,
        body: 0xb45309, head: 0xd97706, ears: 0xfde047, snout: 0xfef3c7, nose: 0x451a03, belly: 0xfacc15, limbs: 0x92400e, paws: 0xfde047, eyes: 0xffffff
    },
    pastel: {
        name: 'Pastel Panda',
        shortName: 'PANDA',
        vip: false,
        gradient: 'from-white via-pink-200 to-zinc-900',
        gemCost: 15,
        targetCost: 20,
        body: 0xf8fafc, head: 0xfce7f3, ears: 0xf472b6, snout: 0xffffff, nose: 0x1e293b, belly: 0xf9a8d4, limbs: 0x1e293b, paws: 0xf9a8d4, eyes: 0xf43f5e
    },
    lava: {
        name: 'Crimson Lava',
        shortName: 'LAVA',
        vip: false,
        gradient: 'from-orange-400 via-red-600 to-zinc-950',
        gemCost: 20,
        targetCost: 30,
        body: 0x7f1d1d, head: 0x991b1b, ears: 0xf97316, snout: 0xfdba74, nose: 0x1c1917, belly: 0xfacc15, limbs: 0x1c1917, paws: 0xf97316, eyes: 0xfef08a
    },
    samurai: {
        name: 'Emerald Samurai',
        shortName: 'JADE',
        vip: false,
        gradient: 'from-emerald-300 via-teal-600 to-slate-900',
        gemCost: 28,
        targetCost: 40,
        body: 0x064e3b, head: 0x047857, ears: 0x34d399, snout: 0xa7f3d0, nose: 0x022c22, belly: 0xfbbf24, limbs: 0x0f172a, paws: 0x34d399, eyes: 0x6ee7b7
    },
    galaxy: {
        name: 'Galaxy Void',
        shortName: 'GALAXY',
        vip: false,
        gradient: 'from-fuchsia-400 via-purple-700 to-indigo-950',
        gemCost: 36,
        targetCost: 50,
        body: 0x2e1065, head: 0x4c1d95, ears: 0xe879f9, snout: 0xf5d0fe, nose: 0x09090b, belly: 0x38bdf8, limbs: 0x1e1b4b, paws: 0xe879f9, eyes: 0x22d3ee
    },
    // === 5 VIP CUSTOM 3D CHARACTER SKINS ===
    batman: {
        name: 'VIP Batman',
        shortName: 'BATMAN',
        vip: true,
        gradient: 'from-zinc-700 via-neutral-900 to-amber-500',
        gemCost: 36,
        targetCost: 50,
        body: 0x18181b, head: 0x09090b, ears: 0x09090b, snout: 0xfed7aa, nose: 0x7c2d12, belly: 0x27272a, limbs: 0x18181b, paws: 0x09090b, eyes: 0xffffff
    },
    thor: {
        name: 'VIP Thor',
        shortName: 'THOR',
        vip: true,
        gradient: 'from-slate-300 via-blue-900 to-red-600',
        gemCost: 36,
        targetCost: 50,
        body: 0x1e293b, head: 0xfde68a, ears: 0xd97706, snout: 0xfed7aa, nose: 0x92400e, belly: 0x334155, limbs: 0x1e3a8a, paws: 0x78350f, eyes: 0x38bdf8
    },
    captain: {
        name: 'VIP Captain',
        shortName: 'CAPTAIN',
        vip: true,
        gradient: 'from-blue-600 via-white to-red-600',
        gemCost: 36,
        targetCost: 50,
        body: 0x1d4ed8, head: 0x1e40af, ears: 0xf8fafc, snout: 0xfed7aa, nose: 0x7c2d12, belly: 0xf8fafc, limbs: 0x1e3a8a, paws: 0xb91c1c, eyes: 0x38bdf8
    },
    spiderman: {
        name: 'VIP Spider-Man',
        shortName: 'SPIDER',
        vip: true,
        gradient: 'from-red-600 via-rose-500 to-blue-700',
        gemCost: 36,
        targetCost: 50,
        body: 0xdc2626, head: 0xdc2626, ears: 0xb91c1c, snout: 0xdc2626, nose: 0x991b1b, belly: 0xdc2626, limbs: 0x1d4ed8, paws: 0xdc2626, eyes: 0xffffff
    },
    maczt: {
        name: 'VIP Nhân Viên Maczt',
        shortName: 'MACZT',
        vip: true,
        gradient: 'from-orange-500 via-sky-600 to-slate-900',
        gemCost: 0,
        targetCost: 0,
        body: 0x0f172a, head: 0xfed7aa, ears: 0x38bdf8, snout: 0xffedd5, nose: 0x9a3412, belly: 0x1e3a8a, limbs: 0x1e293b, paws: 0xf97316, eyes: 0x0ea5e9
    },
    hiepkhach: {
        name: 'VIP Hiệp Khách',
        shortName: 'HIỆP KHÁCH',
        vip: true,
        gradient: 'from-cyan-300 via-violet-500 to-indigo-900',
        gemCost: 0,
        targetCost: 0,
        body: 0xf1f5f9, head: 0xfef3c7, ears: 0x111827, snout: 0xfffbeb, nose: 0x7c2d12, belly: 0xc4b5fd, limbs: 0x4338ca, paws: 0x22d3ee, eyes: 0x0ea5e9
    }
};
i18nData(SKINS.maczt, { name: 'VIP Maczt Staff' });
i18nData(SKINS.hiepkhach, { name: 'VIP Swordsman', shortName: 'SWORDSMAN' });
