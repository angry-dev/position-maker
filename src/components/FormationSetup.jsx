import { PRESET_FORMATIONS, POSITION_KO, getFormationLabel } from '../utils/algorithm';

const QUARTER_LABELS = ['1쿼터', '2쿼터', '3쿼터', '4쿼터'];

function QuarterCard({ label, formation, onChange, onApplyAll }) {
  const total = Object.values(formation).reduce((a, b) => a + b, 0);
  const valid = total === 11;

  function adjust(pos, delta) {
    const newVal = Math.max(pos === 'GK' ? 1 : 0, (formation[pos] || 0) + delta);
    const newTotal = Object.entries(formation).reduce(
      (sum, [k, v]) => sum + (k === pos ? newVal : v),
      0
    );
    if (newTotal <= 11) {
      onChange({ ...formation, [pos]: newVal });
    }
  }

  return (
    <div className={`quarter-card card ${valid ? '' : 'card-invalid'}`}>
      <div className="quarter-card-header">
        <span className="q-label">{label}</span>
        <span className="f-label">{getFormationLabel(formation)}</span>
      </div>

      <div className="preset-row">
        {Object.entries(PRESET_FORMATIONS).map(([name, preset]) => (
          <button
            key={name}
            className={`preset-btn ${getFormationLabel(formation) === name ? 'active' : ''}`}
            onClick={() => onChange({ ...preset })}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="slot-rows">
        {['GK', 'DEF', 'MID', 'FWD'].map(pos => (
          <div key={pos} className="slot-row">
            <span className="slot-pos">{POSITION_KO[pos]}</span>
            <div className="slot-controls">
              <button
                className="slot-btn"
                onClick={() => adjust(pos, -1)}
                disabled={formation[pos] <= (pos === 'GK' ? 1 : 0)}
              >
                −
              </button>
              <span className="slot-val">{formation[pos] || 0}</span>
              <button
                className="slot-btn"
                onClick={() => adjust(pos, 1)}
                disabled={total >= 11}
              >
                +
              </button>
            </div>
          </div>
        ))}
        <div className={`total-row ${valid ? 'total-ok' : 'total-err'}`}>
          합계: {total} / 11
        </div>
      </div>

      <button className="btn btn-ghost btn-sm" onClick={onApplyAll}>
        전체 쿼터에 적용
      </button>
    </div>
  );
}

export default function FormationSetup({ quarters, setQuarters, onBack, onGenerate }) {
  function setQuarter(qi, formation) {
    setQuarters(prev => prev.map((q, i) => (i === qi ? formation : q)));
  }

  function applyToAll(qi) {
    const base = quarters[qi];
    setQuarters(prev => prev.map(() => ({ ...base })));
  }

  const allValid = quarters.every(
    q => Object.values(q).reduce((a, b) => a + b, 0) === 11
  );

  return (
    <div className="step-container">
      <div className="step-heading">
        <h2>포메이션 설정</h2>
        <p>쿼터별 포메이션을 선택하거나 직접 조정하세요. 각 쿼터 합계는 11명이어야 합니다.</p>
      </div>

      <div className="quarters-grid">
        {quarters.map((q, qi) => (
          <QuarterCard
            key={qi}
            label={QUARTER_LABELS[qi]}
            formation={q}
            onChange={f => setQuarter(qi, f)}
            onApplyAll={() => applyToAll(qi)}
          />
        ))}
      </div>

      <div className="step-actions">
        <button className="btn btn-secondary" onClick={onBack}>
          ← 이전
        </button>
        <button className="btn btn-primary btn-lg" onClick={onGenerate} disabled={!allValid}>
          스쿼드 생성 ⚽
        </button>
      </div>
    </div>
  );
}
