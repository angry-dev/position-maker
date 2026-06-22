import { useState, useEffect, useRef } from 'react';
import { generateSquads, POSITION_KO, POSITION_COLOR, getFormationLabel, FORMATION_ROWS } from '../utils/algorithm';

const QUARTER_LABELS = ['1쿼터', '2쿼터', '3쿼터', '4쿼터'];

const SCHED_BADGE = {
  full: { label: '풀', cls: 'stats-sched-full' },
  two:  { label: '2Q', cls: 'stats-sched-two' },
  auto: null,
};

function Jersey({ slot, isDragOver, onDragStart, onDragOver, onDrop, onDragEnd }) {
  const { pos, player, outOfPosition } = slot;
  const color = player ? POSITION_COLOR[pos] : 'transparent';

  return (
    <div
      className={`jersey-wrap${isDragOver ? ' drop-target' : ''}${!player ? ' jersey-empty-wrap' : ''}`}
      draggable={!!player}
      onDragStart={player ? onDragStart : undefined}
      onDragOver={e => { e.preventDefault(); onDragOver(); }}
      onDragEnter={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); onDrop(); }}
      onDragEnd={onDragEnd}
    >
      <div className="jersey" style={{ '--jc': color }}>
        <div className="jersey-collar" />
        <div className="jersey-stripe" />
      </div>
      <span className="jersey-name">
        {player ? player.name : '—'}
      </span>
    </div>
  );
}

function BenchChip({ player, isDragOver, onDragStart, onDragOver, onDrop, onDragEnd }) {
  const sched = player.schedule ?? 'auto';
  return (
    <div
      className={`bench-chip bench-sched-${sched}${isDragOver ? ' drop-target' : ''}`}
      draggable
      onDragStart={onDragStart}
      onDragOver={e => { e.preventDefault(); onDragOver(); }}
      onDragEnter={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); onDrop(); }}
      onDragEnd={onDragEnd}
      style={{ cursor: 'grab' }}
    >
      {player.number != null && <span className="chip-num">{player.number}</span>}
      <span>{player.name}</span>
      {sched === 'two'  && <span className="bench-2q">2Q</span>}
      {sched === 'full' && <span className="bench-full">풀</span>}
    </div>
  );
}

export default function ResultView({ players, quarters, onBack }) {
  const [seed, setSeed] = useState(0);
  const [results, setResults] = useState(null);
  const [targets, setTargets] = useState({});
  const dragSrc = useRef(null);
  const [overKey, setOverKey] = useState(null);

  useEffect(() => {
    const gen = generateSquads(players, quarters);
    setResults(gen.results.map(r => ({
      ...r,
      slots: r.slots.map(s => ({ ...s })),
      bench: [...r.bench],
    })));
    setTargets(gen.targets);
  }, [players, quarters, seed]);

  if (!results) return null;

  const playCount = {};
  players.forEach(p => { playCount[p.id] = 0; });
  results.forEach(r => {
    r.slots.forEach(s => {
      if (s.player) playCount[s.player.id] = (playCount[s.player.id] || 0) + 1;
    });
  });

  function keyStr(key) { return JSON.stringify(key); }

  // 포메이션 레이아웃에 따라 슬롯을 행 배열로 분리
  function buildRows(slots, label) {
    const config = FORMATION_ROWS[label];
    const indexed = slots.map((s, si) => ({ ...s, si }));
    if (!config) {
      return ['FWD', 'MID', 'DEF', 'GK']
        .map(pos => indexed.filter(s => s.pos === pos))
        .filter(row => row.length > 0);
    }
    const rem = {};
    indexed.forEach(s => { (rem[s.pos] ??= []).push(s); });
    return config
      .map(({ pos, n }) => (rem[pos] ?? []).splice(0, n))
      .filter(row => row.length > 0);
  }

  function swap(srcKey, dstKey) {
    if (keyStr(srcKey) === keyStr(dstKey)) return;
    if (srcKey.qi !== dstKey.qi) return;

    setResults(prev => {
      const next = prev.map(r => ({
        ...r,
        slots: r.slots.map(s => ({ ...s })),
        bench: [...r.bench],
      }));
      const q = next[srcKey.qi];

      function get(key) {
        return key.type === 'slot' ? q.slots[key.si].player : q.bench[key.bi];
      }
      function set(key, player) {
        if (key.type === 'slot') {
          q.slots[key.si].player = player;
          q.slots[key.si].outOfPosition = player
            ? !player.positions.includes(q.slots[key.si].pos)
            : false;
        } else {
          q.bench[key.bi] = player;
        }
      }

      const srcPlayer = get(srcKey);
      const dstPlayer = get(dstKey);
      set(srcKey, dstPlayer ?? null);
      set(dstKey, srcPlayer ?? null);
      q.bench = q.bench.filter(Boolean);
      return next;
    });
  }

  function handleDrop(target) {
    if (dragSrc.current) swap(dragSrc.current, target);
    dragSrc.current = null;
    setOverKey(null);
  }

  function handleDragEnd() {
    dragSrc.current = null;
    setOverKey(null);
  }

  return (
    <div className="step-container wide">
      <div className="step-heading">
        <h2>스쿼드 배정 결과</h2>
        <p>
          유니폼을 드래그해서 선수를 교체할 수 있습니다.
          <span className="oop-legend"> ! 포지션 외 출전</span>
        </p>
      </div>

      <div className="results-grid">
        {results.map(({ quarterIndex, slots, bench }) => (
          <div key={quarterIndex} className="result-card card">
            <div className="result-header">
              <span className="q-label">{QUARTER_LABELS[quarterIndex]}</span>
              <span className="f-label">{getFormationLabel(quarters[quarterIndex])}</span>
            </div>

            <div className="pitch">
              <div className="pitch-inner">
                {buildRows(slots, getFormationLabel(quarters[quarterIndex])).map((rowSlots, rowIdx, all) => {
                  const isLast = rowIdx === all.length - 1;
                  const nextRow = all[rowIdx + 1];
                  const lineClass = nextRow?.[0]?.pos === 'GK'
                    ? 'pitch-line pitch-line-penalty'
                    : 'pitch-line';
                  return (
                    <div key={rowIdx}>
                      <div className="pitch-row">
                        {rowSlots.map(({ si, ...slot }) => {
                          const key = { type: 'slot', qi: quarterIndex, si };
                          const ks = keyStr(key);
                          return (
                            <Jersey
                              key={si}
                              slot={slot}
                              isDragOver={overKey === ks}
                              onDragStart={() => { dragSrc.current = key; }}
                              onDragOver={() => setOverKey(ks)}
                              onDrop={() => handleDrop(key)}
                              onDragEnd={handleDragEnd}
                            />
                          );
                        })}
                      </div>
                      {!isLast && <div className={lineClass} />}
                    </div>
                  );
                })}
              </div>
            </div>

            {bench.length > 0 && (
              <div className="bench-section">
                <div className="bench-label">벤치 ({bench.length}명)</div>
                <div className="bench-players">
                  {bench.map((p, bi) => {
                    const key = { type: 'bench', qi: quarterIndex, bi };
                    const ks = keyStr(key);
                    return (
                      <BenchChip
                        key={p.id}
                        player={p}
                        isDragOver={overKey === ks}
                        onDragStart={() => { dragSrc.current = key; }}
                        onDragOver={() => setOverKey(ks)}
                        onDrop={() => handleDrop(key)}
                        onDragEnd={handleDragEnd}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="stats-section card">
        <h3>출전 현황</h3>
        <div className="table-scroll">
          <table className="stats-table">
            <thead>
              <tr>
                <th>선수</th>
                <th>포지션</th>
                {QUARTER_LABELS.map(l => <th key={l}>{l}</th>)}
                <th>실제 / 목표</th>
              </tr>
            </thead>
            <tbody>
              {players
                .slice()
                .sort((a, b) => (targets[b.id] ?? 0) - (targets[a.id] ?? 0) || playCount[b.id] - playCount[a.id])
                .map(p => {
                  const sched = p.schedule ?? 'auto';
                  const badge = SCHED_BADGE[sched];
                  const quarterMarks = results.map(({ slots }) =>
                    slots.some(s => s.player?.id === p.id)
                  );
                  return (
                    <tr key={p.id} className={`sched-row-${sched}`}>
                      <td className="td-name">
                        {p.number != null && <span className="muted">#{p.number} </span>}
                        {p.name}
                        {badge && <span className={`stats-sched-badge ${badge.cls}`}>{badge.label}</span>}
                      </td>
                      <td>
                        <div className="pos-tags">
                          {p.positions.map(pos => (
                            <span key={pos} className="pos-tag" style={{ background: POSITION_COLOR[pos] }}>
                              {POSITION_KO[pos]}
                            </span>
                          ))}
                        </div>
                      </td>
                      {quarterMarks.map((played, i) => (
                        <td key={i} className={played ? 'td-played' : 'td-bench-cell'}>
                          {played ? '출전' : '벤치'}
                        </td>
                      ))}
                      <td className="td-total">
                        {playCount[p.id]}
                        <span className="td-target">/{targets[p.id] ?? 0}</span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="step-actions">
        <button className="btn btn-secondary" onClick={onBack}>← 설정 변경</button>
        <div className="action-right-group">
          <button className="btn btn-ghost" onClick={() => setSeed(s => s + 1)}>다시 생성 ↺</button>
          <button className="btn btn-primary" onClick={() => window.print()}>인쇄 🖨</button>
        </div>
      </div>
    </div>
  );
}
