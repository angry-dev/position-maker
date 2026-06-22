export const POSITIONS = ['GK', 'DEF', 'MID', 'FWD'];

export const POSITION_KO = {
  GK: '골키퍼',
  DEF: '수비수',
  MID: '미드필더',
  FWD: '공격수',
};

export const POSITION_COLOR = {
  GK: '#f59e0b',
  DEF: '#3b82f6',
  MID: '#10b981',
  FWD: '#ef4444',
};

export const PRESET_FORMATIONS = {
  '4-3-3':   { GK: 1, DEF: 4, MID: 3, FWD: 3 },
  '4-4-2':   { GK: 1, DEF: 4, MID: 4, FWD: 2 },
  '4-2-3-1': { GK: 1, DEF: 4, MID: 5, FWD: 1 },
  '3-5-2':   { GK: 1, DEF: 3, MID: 5, FWD: 2 },
  '3-4-3':   { GK: 1, DEF: 3, MID: 4, FWD: 3 },
};

// 포메이션별 피치 행 레이아웃 (위 → 아래 순서)
export const FORMATION_ROWS = {
  '4-3-3':   [{ pos: 'FWD', n: 3 }, { pos: 'MID', n: 3 }, { pos: 'DEF', n: 4 }, { pos: 'GK', n: 1 }],
  '4-4-2':   [{ pos: 'FWD', n: 2 }, { pos: 'MID', n: 4 }, { pos: 'DEF', n: 4 }, { pos: 'GK', n: 1 }],
  '4-2-3-1': [{ pos: 'FWD', n: 1 }, { pos: 'MID', n: 3 }, { pos: 'MID', n: 2 }, { pos: 'DEF', n: 4 }, { pos: 'GK', n: 1 }],
  '3-5-2':   [{ pos: 'FWD', n: 2 }, { pos: 'MID', n: 3 }, { pos: 'MID', n: 2 }, { pos: 'DEF', n: 3 }, { pos: 'GK', n: 1 }],
  '3-4-3':   [{ pos: 'FWD', n: 3 }, { pos: 'MID', n: 4 }, { pos: 'DEF', n: 3 }, { pos: 'GK', n: 1 }],
};

export function getFormationLabel(f) {
  for (const [name, preset] of Object.entries(PRESET_FORMATIONS)) {
    if (preset.DEF === f.DEF && preset.MID === f.MID && preset.FWD === f.FWD) return name;
  }
  return `${f.DEF}-${f.MID}-${f.FWD}`;
}

// ── Target Computation ─────────────────────────────────────
// 풀타임 → numQuarters 쿼터 (고정)
// 2쿼터  → 2 쿼터 (고정)
// auto   → 남은 슬롯을 균등 분배 (base or base+1)
export function computeTargets(players, quarterFormations) {
  const numQ = quarterFormations.length;
  const totalSlots = quarterFormations.reduce(
    (sum, f) => sum + Object.values(f).reduce((a, b) => a + b, 0),
    0
  );

  const full = players.filter(p => p.schedule === 'full');
  const two  = players.filter(p => p.schedule === 'two');
  const auto = players.filter(p => !p.schedule || p.schedule === 'auto');

  const slotsForFull = full.length * numQ;
  const slotsForTwo  = two.length  * 2;
  const slotsForAuto = Math.max(0, totalSlots - slotsForFull - slotsForTwo);

  const targets = {};
  full.forEach(p => { targets[p.id] = numQ; });
  two.forEach(p  => { targets[p.id] = 2; });

  if (auto.length > 0) {
    const base  = Math.floor(slotsForAuto / auto.length);
    const extra = slotsForAuto % auto.length;
    // 첫 extra명이 base+1 쿼터, 나머지는 base 쿼터
    auto.forEach((p, i) => { targets[p.id] = base + (i < extra ? 1 : 0); });
  }

  return targets;
}

// ── Helpers ────────────────────────────────────────────────
const isGKOnly = p => p.positions.length > 0 && p.positions.every(pos => pos === 'GK');

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Main Generator ─────────────────────────────────────────
// 원칙:
//  1. GK 슬롯 → GK 포지션 선수만 (폴백 없음)
//  2. 필드 슬롯 → 해당 포지션 가능 선수 우선 (균등 분배)
//  3. 포지션 가능 선수가 없으면 → 남은 선수 중 GK 전용 제외하고 균등 분배
export function generateSquads(players, quarterFormations) {
  const targets   = computeTargets(players, quarterFormations);
  const playCount = Object.fromEntries(players.map(p => [p.id, 0]));

  const pool    = shuffle([...players]);
  const poolPos = Object.fromEntries(pool.map((p, i) => [p.id, i / pool.length * 1e-4]));

  // 출전 비율이 낮을수록 우선순위 높음
  const priority = p => {
    const t = targets[p.id] ?? 0;
    return t === 0 ? Infinity : playCount[p.id] / t + poolPos[p.id];
  };

  const sorted = (candidates) =>
    [...candidates].sort((a, b) => priority(a) - priority(b));

  const results = [];

  for (let qi = 0; qi < quarterFormations.length; qi++) {
    const formation = quarterFormations[qi];
    const usedIds   = new Set();
    const slots     = [];

    const available = (extraFilter = () => true) =>
      pool.filter(p =>
        !usedIds.has(p.id) &&
        playCount[p.id] < (targets[p.id] ?? 0) &&
        extraFilter(p)
      );

    // 1. GK 슬롯: GK 포지션 선수만
    const gkCount = formation['GK'] || 0;
    for (let i = 0; i < gkCount; i++) {
      const chosen = sorted(available(p => p.positions.includes('GK')))[0] ?? null;
      if (chosen) { usedIds.add(chosen.id); playCount[chosen.id]++; }
      slots.push({ pos: 'GK', player: chosen, outOfPosition: false });
    }

    // 2. 필드 포지션: 포지션 일치 우선 → 없으면 GK 전용 제외 나머지
    for (const pos of ['DEF', 'MID', 'FWD']) {
      const needed = formation[pos] || 0;
      for (let i = 0; i < needed; i++) {
        let chosen = sorted(available(p => p.positions.includes(pos)))[0] ?? null;
        let outOfPosition = false;

        if (!chosen) {
          chosen = sorted(available(p => !isGKOnly(p)))[0] ?? null;
          outOfPosition = !!chosen;
        }

        if (chosen) { usedIds.add(chosen.id); playCount[chosen.id]++; }
        slots.push({ pos, player: chosen, outOfPosition });
      }
    }

    results.push({
      quarterIndex: qi,
      slots,
      bench: players.filter(p => !usedIds.has(p.id)),
    });
  }

  return { results, playCount, targets };
}
