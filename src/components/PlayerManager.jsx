import { useState } from 'react';
import { POSITION_KO, POSITION_COLOR } from '../utils/algorithm';
import { parsePlayerText } from '../utils/parsePlayer';

let nextId = 17;

const SCHED_OPTS = [
  { val: 'auto', label: '균등' },
  { val: 'two',  label: '2쿼터' },
  { val: 'full', label: '풀타임' },
];

function ParsePreview({ parsed, raw }) {
  if (!raw.trim()) return null;
  if (!parsed.name || parsed.positions.length === 0) {
    return (
      <div className="parse-hint">
        이름 또는 포지션을 인식하지 못했습니다 —
        예) <em>건우 공격수</em> · <em>종선 GK 2Q</em> · <em>석호 MF 풀타임</em>
      </div>
    );
  }
  const schedLabel = parsed.schedule === 'full' ? '풀타임' : parsed.schedule === 'two' ? '2쿼터' : '균등';
  return (
    <div className="parse-preview">
      <span className="pp-name-badge">{parsed.name}</span>
      {parsed.number != null && <span className="pp-num-badge">#{parsed.number}</span>}
      {parsed.positions.map(pos => (
        <span key={pos} className="pos-tag" style={{ background: POSITION_COLOR[pos] }}>
          {POSITION_KO[pos]}
        </span>
      ))}
      <span className={`pp-limit-badge sched-preview-${parsed.schedule}`}>{schedLabel}</span>
    </div>
  );
}

export default function PlayerManager({ players, setPlayers, onNext }) {
  const [text, setText] = useState('');
  const [bulk, setBulk] = useState('');
  const [showBulk, setShowBulk] = useState(false);

  const parsed = parsePlayerText(text);
  const canAdd = parsed.name.length > 0 && parsed.positions.length > 0;

  function addOne() {
    if (!canAdd) return;
    setPlayers(prev => [...prev, { id: String(nextId++), ...parsed }]);
    setText('');
  }

  function addBulk() {
    const valid = bulk
      .split('\n')
      .map(l => ({ id: String(nextId++), ...parsePlayerText(l) }))
      .filter(p => p.name && p.positions.length > 0);
    if (valid.length > 0) {
      setPlayers(prev => [...prev, ...valid]);
      setBulk('');
      setShowBulk(false);
    }
  }

  function removePlayer(id) {
    setPlayers(prev => prev.filter(p => p.id !== id));
  }

  function setSchedule(id, schedule) {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, schedule } : p));
  }

  const schedCount = { auto: 0, two: 0, full: 0 };
  players.forEach(p => { schedCount[p.schedule ?? 'auto']++; });
  const canNext = players.length >= 11;

  return (
    <div className="step-container">
      <div className="step-heading">
        <h2>선수 등록</h2>
        <p>이름 + 포지션 + 출전 방식을 텍스트로 입력하세요.</p>
      </div>

      {/* ── Single input ── */}
      <div className="card text-input-card">
        <div className="text-input-row">
          <input
            className="input input-grow"
            placeholder="예) 건우 공격수 풀타임 · 종선 GK 2Q · 석호 MF"
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && canAdd && addOne()}
          />
          <button className="btn btn-primary" onClick={addOne} disabled={!canAdd}>
            + 추가
          </button>
        </div>
        <ParsePreview parsed={parsed} raw={text} />

        <div className="bulk-toggle-row">
          <button className="btn btn-ghost btn-sm" onClick={() => setShowBulk(v => !v)}>
            {showBulk ? '▲ 일괄 입력 닫기' : '▼ 여러 명 한 번에 입력'}
          </button>
        </div>

        {showBulk && (
          <div className="bulk-area">
            <textarea
              className="bulk-textarea"
              rows={6}
              placeholder={'한 줄에 한 명씩 입력\n건우 공격수 풀타임\n종선 GK 2Q\n석호 미드필더\n세현 수비 미드필더'}
              value={bulk}
              onChange={e => setBulk(e.target.value)}
            />
            <button className="btn btn-primary btn-sm" onClick={addBulk} disabled={!bulk.trim()}>
              일괄 추가
            </button>
          </div>
        )}
      </div>

      {/* ── Count bar ── */}
      <div className="player-count-bar">
        <span>총 <strong>{players.length}명</strong></span>
        {schedCount.full > 0 && <span className="sched-badge sched-badge-full">풀타임 {schedCount.full}명</span>}
        {schedCount.two  > 0 && <span className="sched-badge sched-badge-two">2쿼터 {schedCount.two}명</span>}
        {schedCount.auto > 0 && <span className="sched-badge sched-badge-auto">균등 {schedCount.auto}명</span>}
        {players.length > 0 && players.length < 13 && <span className="warn-text">13명 이상 권장</span>}
        {players.length >= 13 && <span className="ok-text">준비 완료</span>}
      </div>

      {/* ── Player table ── */}
      {players.length > 0 && (
        <div className="card table-card">
          <table className="player-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>#</th>
                <th>이름</th>
                <th>포지션</th>
                <th style={{ width: 160 }}>출전 방식</th>
                <th style={{ width: 36 }}></th>
              </tr>
            </thead>
            <tbody>
              {players.map(p => {
                const sched = p.schedule ?? 'auto';
                return (
                  <tr key={p.id} className={`sched-row-${sched}`}>
                    <td className="td-center muted">{p.number ?? '—'}</td>
                    <td className="td-name">{p.name}</td>
                    <td>
                      <div className="pos-tags">
                        {p.positions.map(pos => (
                          <span key={pos} className="pos-tag" style={{ background: POSITION_COLOR[pos] }}>
                            {POSITION_KO[pos]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="sched-group">
                        {SCHED_OPTS.map(({ val, label }) => (
                          <button
                            key={val}
                            className={`sched-btn sched-btn-${val} ${sched === val ? 'sched-on' : ''}`}
                            onClick={() => setSchedule(p.id, val)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="td-center">
                      <button className="btn-remove" onClick={() => removePlayer(p.id)}>✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {players.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <p>선수를 추가해주세요</p>
        </div>
      )}

      <div className="step-actions">
        <span />
        <button className="btn btn-primary btn-lg" onClick={onNext} disabled={!canNext}>
          다음 단계 →
        </button>
      </div>
    </div>
  );
}
