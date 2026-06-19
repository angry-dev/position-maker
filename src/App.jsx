import { useState } from 'react';
import PlayerManager from './components/PlayerManager';
import FormationSetup from './components/FormationSetup';
import ResultView from './components/ResultView';
import './App.css';

const DEFAULT_FORMATION = { GK: 1, DEF: 4, MID: 3, FWD: 3 };

const INITIAL_PLAYERS = [
  { id: 'p1',  name: '종선', number: null, positions: ['GK'],         schedule: 'auto' },
  { id: 'p2',  name: '학림', number: null, positions: ['GK'],         schedule: 'auto' },
  { id: 'p3',  name: '건우', number: null, positions: ['FWD'],        schedule: 'auto' },
  { id: 'p4',  name: '혜성', number: null, positions: ['DEF'],        schedule: 'auto' },
  { id: 'p5',  name: '석호', number: null, positions: ['MID'],        schedule: 'auto' },
  { id: 'p6',  name: '세현', number: null, positions: ['DEF', 'MID'], schedule: 'auto' },
  { id: 'p7',  name: '호원', number: null, positions: ['DEF', 'FWD'], schedule: 'auto' },
  { id: 'p8',  name: '희석', number: null, positions: ['DEF'],        schedule: 'auto' },
  { id: 'p9',  name: '상현', number: null, positions: ['DEF'],        schedule: 'auto' },
  { id: 'p10', name: '의준', number: null, positions: ['DEF'],        schedule: 'auto' },
  { id: 'p11', name: '영찬', number: null, positions: ['FWD', 'DEF'], schedule: 'auto' },
  { id: 'p12', name: '승탁', number: null, positions: ['DEF'],        schedule: 'auto' },
  { id: 'p13', name: '정재', number: null, positions: ['FWD', 'MID'], schedule: 'auto' },
  { id: 'p14', name: '봉석', number: null, positions: ['DEF', 'MID'], schedule: 'auto' },
  { id: 'p15', name: '성준', number: null, positions: ['DEF', 'FWD'], schedule: 'auto' },
  { id: 'p16', name: '창근', number: null, positions: ['MID'],        schedule: 'auto' },
];

export default function App() {
  const [step, setStep] = useState(1);
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [quarters, setQuarters] = useState([
    { ...DEFAULT_FORMATION },
    { ...DEFAULT_FORMATION },
    { ...DEFAULT_FORMATION },
    { ...DEFAULT_FORMATION },
  ]);

  return (
    <div className="app">
      <header className="app-header">
        <span className="header-ball">⚽</span>
        <div className="header-text">
          <h1>포지션 메이커</h1>
          <p>자동 스쿼드 배정 시스템</p>
        </div>
      </header>

      <nav className="step-bar">
        {['선수 등록', '포메이션 설정', '결과 확인'].map((label, i) => (
          <div
            key={i}
            className={`step-item ${step === i + 1 ? 'active' : ''} ${step > i + 1 ? 'done' : ''}`}
          >
            <div className="step-circle">{step > i + 1 ? '✓' : i + 1}</div>
            <span className="step-label">{label}</span>
          </div>
        ))}
      </nav>

      <main className="app-main">
        {step === 1 && (
          <PlayerManager
            players={players}
            setPlayers={setPlayers}
            onNext={() => setStep(2)}
          />
        )}
        {step === 2 && (
          <FormationSetup
            quarters={quarters}
            setQuarters={setQuarters}
            onBack={() => setStep(1)}
            onGenerate={() => setStep(3)}
          />
        )}
        {step === 3 && (
          <ResultView
            players={players}
            quarters={quarters}
            onBack={() => setStep(2)}
          />
        )}
      </main>
    </div>
  );
}
