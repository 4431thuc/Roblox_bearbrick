'use strict';
// Sinh tồn — thẻ nâng cấp khi lên cấp: pool thẻ (ưu tiên chiêu tầm gần cho vũ khí cận chiến), chọn 3 thẻ, áp dụng thẻ.

// ---------- thẻ nâng cấp ----------
// Tầm của chiêu: nhân vật cận chiến (thương, kiếm) ưu tiên chiêu tầm gần và nâng cấp đánh thường.
const SURV_SKILL_REACH = { water: 'near', wind: 'near', ice: 'near', earth: 'mid', fire: 'far', thunder: 'far' };
const SURV_MELEE_REACH_WEIGHT = { near: 1.8, mid: 1, far: 0.4 };
const SURV_MELEE_ATK_WEIGHT = 1.6;

function survBuildCardPool() {
    const pool = [];
    const owned = Object.keys(surv.skills);
    const melee = state.survivorWeapon !== 'bow';
    const reachWeight = key => (melee ? SURV_MELEE_REACH_WEIGHT[SURV_SKILL_REACH[key]] || 1 : 1);
    Object.entries(SURV_SKILLS).forEach(([key, def]) => {
        const lv = surv.skills[key] || 0;
        if (!lv && owned.length < SURV_MAX_SKILLS) {
            pool.push({ kind: 'skill', key, weight: (owned.length < 3 ? 1.6 : 0.9) * reachWeight(key), isNew: true, icon: def.icon, title: def.name, level: 1, desc: def.desc(1), color: def.color });
        } else if (lv && lv < SURV_SKILL_MAX) {
            pool.push({ kind: 'skill', key, weight: 1.4 * reachWeight(key), isNew: false, icon: def.icon, title: def.name, level: lv + 1, desc: def.desc(lv + 1), color: def.color });
        }
    });
    Object.entries(SURV_STATS).forEach(([key, def]) => {
        const lv = surv.stats[key] || 0;
        if (lv >= def.max) return;
        const isAtk = key.startsWith('atk_');
        pool.push({ kind: 'stat', key, weight: isAtk ? (melee ? SURV_MELEE_ATK_WEIGHT : 1.0) : 0.75, isNew: lv === 0, icon: def.icon, title: def.name, level: lv + 1, desc: def.desc(lv + 1), color: def.color || (isAtk ? '#fda4af' : '#a5b4fc') });
    });
    return pool;
}

function survPickCards() {
    const pool = survBuildCardPool();
    const picks = [];
    if (!Object.keys(surv.skills).length) {
        const skillCards = pool.filter(c => c.kind === 'skill');
        if (skillCards.length) {
            let r = Math.random() * skillCards.reduce((sum, card) => sum + card.weight, 0);
            const c = skillCards.find(card => (r -= card.weight) <= 0) || skillCards[skillCards.length - 1];
            picks.push(c);
            pool.splice(pool.indexOf(c), 1);
        }
    }
    while (picks.length < 3 && pool.length) {
        const total = pool.reduce((s, c) => s + c.weight, 0);
        let r = Math.random() * total;
        let idx = 0;
        for (; idx < pool.length; idx++) {
            r -= pool[idx].weight;
            if (r <= 0) break;
        }
        idx = Math.min(idx, pool.length - 1);
        picks.push(pool.splice(idx, 1)[0]);
    }
    if (!picks.length) picks.push({ kind: 'heal', key: 'heal', icon: '🍖', title: L('Hồi phục', 'Recovery'), level: 0, desc: L('Hồi 30% máu tối đa', 'Heal 30% max HP'), color: '#86efac' });
    return picks;
}

function openSurvivorLevelUp() {
    if (state.matchEnded) return;
    surv.choosing = true;
    surv.cards = survPickCards();
    state.joyVec = { x: 0, y: 0 };
    const wrap = document.getElementById('survivor-cards');
    wrap.innerHTML = '';
    surv.cards.forEach((card, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'survivor-card group relative text-left rounded-2xl border-2 p-3 sm:p-4 flex sm:flex-col items-center sm:items-start gap-3 transition active:scale-95';
        btn.style.borderColor = card.color;
        const badge = card.kind === 'heal' ? '' : card.isNew ? L('MỚI', 'NEW') : `Lv ${card.level - 1} → ${card.level}`;
        const kindLabel = card.kind === 'skill' ? L('Chiêu thức', 'Skill') : card.kind === 'heal' ? L('Vật phẩm', 'Item') : card.key.startsWith('atk_') ? L('Đánh thường', 'Basic attack') : L('Chỉ số', 'Stat');
        btn.innerHTML = `
            <span class="absolute top-2 right-2 text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-950/70" style="color:${card.color}">${badge}</span>
            <span class="survivor-card-icon shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center text-3xl sm:text-4xl" style="background:${card.color}33">${card.icon}</span>
            <span class="min-w-0">
                <span class="block text-[10px] uppercase tracking-wider font-bold text-slate-400">${kindLabel} • ${L('phím', 'key')} ${idx + 1}</span>
                <span class="block text-sm sm:text-base font-black text-white leading-tight mt-0.5">${card.title}</span>
                <span class="block text-[11px] sm:text-xs text-slate-300 mt-1 leading-snug">${card.desc}</span>
            </span>`;
        btn.addEventListener('click', () => chooseSurvivorCard(idx));
        wrap.appendChild(btn);
    });
    document.getElementById('survivor-levelup-level').textContent = `${L('Cấp', 'Lv')} ${surv.level - surv.pendingLevelUps + 1}`;
    document.getElementById('survivor-levelup').classList.remove('hidden');
    sound.playStarCollect();
}

function chooseSurvivorCard(idx) {
    if (!surv.choosing) return;
    const card = surv.cards[idx];
    if (!card) return;
    if (card.kind === 'skill') {
        surv.skills[card.key] = (surv.skills[card.key] || 0) + 1;
        if (card.key === 'water') syncSurvivorWaterOrbs();
        if (surv.skillTimers[card.key] === undefined) surv.skillTimers[card.key] = 0.3;
    } else if (card.kind === 'stat') {
        surv.stats[card.key] = (surv.stats[card.key] || 0) + 1;
        if (card.key === 'hp') {
            state.maxHp += 20;
            state.hp = Math.min(state.maxHp, state.hp + 20);
            updateHealthHUD();
        }
        if (card.key === 'proj') syncSurvivorWaterOrbs();
    } else {
        state.hp = Math.min(state.maxHp, state.hp + state.maxHp * 0.3);
        updateHealthHUD();
    }
    surv.pendingLevelUps = Math.max(0, surv.pendingLevelUps - 1);
    surv.choosing = false;
    document.getElementById('survivor-levelup').classList.add('hidden');
    survSpawnRing(state.pos.x, state.pos.z, 4, 0xa78bfa, 0.5);
    showToast(`${card.icon} ${card.title}${card.kind === 'heal' ? '' : ` • Lv ${card.kind === 'skill' ? surv.skills[card.key] : surv.stats[card.key]}`}`);
    updateSurvivorHUD(true);
    if (surv.pendingLevelUps > 0) setTimeout(() => { if (surv.active && !state.matchEnded) openSurvivorLevelUp(); }, 160);
}
