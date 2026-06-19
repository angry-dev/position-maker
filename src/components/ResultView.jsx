import { useState, useMemo } from 'react';
import { generateSquads, POSITIONS, POSITION_KO, POSITION_COLOR, getFormationLabel } from '../utils/algorithm';

const QUARTER_LABELS = ['1쿼터', '2쿼터', '3쿼터', '4쿼터'];

const SCHED_BADGE = {
  full: { label: '풀', cls: 'stats-sched-full' },
  two:  { label: '2Q', cls: 'stats-sched-two' },
  auto: null,
};

function PlayerBadge({ slot }) {
  if (!slot.player) return <div className="pitch-player pp-empty">—</div>;
  const color = POSITION_COLOR[slot.pos];
  return (
    <div
      className={`pitch-player${slot.outOfPosition ? ' pp-oop' : ''}`}
      style={{ '--pc': color }}
      title={slot.outOfPosition ? `${POSITION_KO[slot.pos]} 포지션 외 출전` : undefined}
    >
      {slot.player.number != null && <span className="pp-num">{slot.player.number}</span>}
      <span className="pp-name">{slot.player.name}</span>
      {slot.outOfPosition && <span className="pp-oop-mark">*</span>}
    </div>
  );
}

function PitchView({ slots }) {
  const byPos = {};
  for (const pos of POSITIONS) byPos[pos] = slots.filter(s => s.pos === pos);

  return (
    <div className="pitch">
      <div className="pitch-inner">
        <div className="pitch-row">{byPos.FWD.map((s, i) => <PlayerBadge key={i} slot={s} />)}</div>
        <div className="pitch-line" />
        <div className="pitch-row">{byPos.MID.map((s, i) => <PlayerBadge key={i} slot={s} />)}</div>
        <div className="pitch-line" />
        <div className="pitch-row">{byPos.DEF.map((s, i) => <PlayerBadge key={i} slot={s} />)}</div>
        <div className="pitch-line pitch-line-penalty" />
        <div className="pitch-row">{byPos.GK.map((s, i) => <PlayerBadge key={i} slot={s} />)}</div>
      </div>
    </div>
  );
}

export default function ResultView({ players, quarters, onBack }) {
  const [seed, setSeed] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { results, playCount, targets } = useMemo(
    () => generateSquads(players, quarters),
    [players, quarters, seed]
  );

  return (
    <div className="step-container wide">
      <div className="step-heading">
        <h2>스쿼드 배정 결과</h2>
        <p>
          풀타임·2쿼터는 고정 배정, 균등 선수는 남은 슬롯을 나눠 가집니다.
          <span className="oop-legend"> * 포지션 외 출전</span>
        </p>
      </div>

      <div className="results-grid">
        {results.map(({ quarterIndex, slots, bench }) => (
          <div key={quarterIndex} className="result-card card">
            <div className="result-header">
              <span className="q-label">{QUARTER_LABELS[quarterIndex]}</span>
              <span className="f-label">{getFormationLabel(quarters[quarterIndex])}</span>
            </div>

            <PitchView slots={slots} />

            {bench.length > 0 && (
              <div className="bench-section">
                <div className="bench-label">벤치 ({bench.length}명)</div>
                <div className="bench-players">
                  {bench.map(p => {
                    const sched = p.schedule ?? 'auto';
                    return (
                      <div key={p.id} className={`bench-chip bench-sched-${sched}`}>
                        {p.number != null && <span className="chip-num">{p.number}</span>}
                        <span>{p.name}</span>
                        {sched === 'two'  && <span className="bench-2q">2Q</span>}
                        {sched === 'full' && <span className="bench-full">풀</span>}
                      </div>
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
