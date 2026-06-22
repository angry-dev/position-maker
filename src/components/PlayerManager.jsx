import { useState } from 'react';
import { POSITIONS, POSITION_KO, POSITION_COLOR } from '../utils/algorithm';
import { parsePlayerText } from '../utils/parsePlayer';

let nextId = 23;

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
    setPlayers(prev => [...prev, { id: String(nextId++), selected: false, ...parsed }]);
    setText('');
  }

  function addBulk() {
    const valid = bulk
      .split('\n')
      .map(l => ({ id: String(nextId++), selected: false, ...parsePlayerText(l) }))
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

  function togglePosition(id, pos) {
    setPlayers(prev => prev.map(p => {
      if (p.id !== id) return p;
      const has = p.positions.includes(pos);
      return { ...p, positions: has ? p.positions.filter(x => x !== pos) : [...p.positions, pos] };
    }));
  }

  function toggleSelected(id) {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, selected: !p.selected } : p));
  }

  const selectedPlayers = players.filter(p => p.selected);
  const allSelected = selectedPlayers.length === players.length;

  function toggleAll() {
    setPlayers(prev => prev.map(p => ({ ...p, selected: !allSelected })));
  }
  const schedCount = { auto: 0, two: 0, full: 0 };
  selectedPlayers.forEach(p => { schedCount[p.schedule ?? 'auto']++; });
  const canNext = selectedPlayers.length >= 11;

  return (
    <div className="step-container">
      <div className="step-heading">
        <h2>선수 등록</h2>
        <p>우리팀 멤버는 고정 등록되어 있습니다. 용병만 추가하세요.</p>
      </div>

      {/* ── Single input ── */}
      <div className="card text-input-card">
        <div className="mercenary-label">⚡ 용병 추가</div>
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
        <span>총 <strong>{players.length}명</strong> 중 <strong>{selectedPlayers.length}명 선택</strong></span>
        <button className="btn btn-ghost btn-sm" onClick={toggleAll}>
          {allSelected ? '전체 해제' : '전체 선택'}
        </button>
        {schedCount.full > 0 && <span className="sched-badge sched-badge-full">풀타임 {schedCount.full}명</span>}
        {schedCount.two  > 0 && <span className="sched-badge sched-badge-two">2쿼터 {schedCount.two}명</span>}
        {schedCount.auto > 0 && <span className="sched-badge sched-badge-auto">균등 {schedCount.auto}명</span>}
        {selectedPlayers.length > 0 && selectedPlayers.length < 13 && <span className="warn-text">13명 이상 권장</span>}
        {selectedPlayers.length >= 13 && <span className="ok-text">준비 완료</span>}
      </div>

      {/* ── Player table ── */}
      {players.length > 0 && (
        <div className="card table-card">
          <table className="player-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>출전</th>
                <th style={{ width: 36 }}>#</th>
                <th>이름</th>
                <th>포지션</th>
                <th style={{ width: 160 }}>출전 방식</th>
                <th style={{ width: 36 }}></th>
              </tr>
            </thead>
            <tbody>
              {/* 고정 팀원 */}
              {players.filter(p => p.fixed).length > 0 && (
                <tr className="section-row">
                  <td colSpan={5} className="section-label">🏅 우리팀</td>
                </tr>
              )}
              {players.filter(p => p.fixed).map(p => {
                const sched = p.schedule ?? 'auto';
                const sel = p.selected === true;
                return (
                  <tr key={p.id} className={`sched-row-${sched}${sel ? '' : ' row-unselected'}`}>
                    <td className="td-center">
                      <input type="checkbox" className="player-checkbox" checked={sel} onChange={() => toggleSelected(p.id)} />
                    </td>
                    <td className="td-center muted">{p.number ?? '—'}</td>
                    <td className="td-name">{p.name}</td>
                    <td>
                      <div className="pos-edit-group">
                        {POSITIONS.map(pos => {
                          const active = p.positions.includes(pos);
                          return (
                            <button
                              key={pos}
                              className={`pos-edit-btn${active ? ' pos-edit-on' : ''}`}
                              style={active ? { background: POSITION_COLOR[pos] } : {}}
                              onClick={() => togglePosition(p.id, pos)}
                              disabled={!sel}
                            >
                              {POSITION_KO[pos].slice(0, 2)}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td>
                      <div className="sched-group">
                        {SCHED_OPTS.map(({ val, label }) => (
                          <button
                            key={val}
                            className={`sched-btn sched-btn-${val} ${sched === val ? 'sched-on' : ''}`}
                            onClick={() => setSchedule(p.id, val)}
                            disabled={!sel}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="td-center" />
                  </tr>
                );
              })}
              {/* 용병 */}
              {players.filter(p => !p.fixed).length > 0 && (
                <tr className="section-row">
                  <td colSpan={5} className="section-label">⚡ 용병</td>
                </tr>
              )}
              {players.filter(p => !p.fixed).map(p => {
                const sched = p.schedule ?? 'auto';
                const sel = p.selected === true;
                return (
                  <tr key={p.id} className={`sched-row-${sched}${sel ? '' : ' row-unselected'}`}>
                    <td className="td-center">
                      <input type="checkbox" className="player-checkbox" checked={sel} onChange={() => toggleSelected(p.id)} />
                    </td>
                    <td className="td-center muted">{p.number ?? '—'}</td>
                    <td className="td-name">{p.name}</td>
                    <td>
                      <div className="pos-edit-group">
                        {POSITIONS.map(pos => {
                          const active = p.positions.includes(pos);
                          return (
                            <button
                              key={pos}
                              className={`pos-edit-btn${active ? ' pos-edit-on' : ''}`}
                              style={active ? { background: POSITION_COLOR[pos] } : {}}
                              onClick={() => togglePosition(p.id, pos)}
                              disabled={!sel}
                            >
                              {POSITION_KO[pos].slice(0, 2)}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td>
                      <div className="sched-group">
                        {SCHED_OPTS.map(({ val, label }) => (
                          <button
                            key={val}
                            className={`sched-btn sched-btn-${val} ${sched === val ? 'sched-on' : ''}`}
                            onClick={() => setSchedule(p.id, val)}
                            disabled={!sel}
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
