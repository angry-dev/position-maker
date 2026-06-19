const POS_MAP = {
  'GK': 'GK', '골키퍼': 'GK',
  'DEF': 'DEF', 'DF': 'DEF', '수비': 'DEF', '수비수': 'DEF', 'CB': 'DEF', 'FB': 'DEF', 'LB': 'DEF', 'RB': 'DEF', 'WB': 'DEF',
  'MID': 'MID', 'MF': 'MID', '미드': 'MID', '미드필더': 'MID', 'CM': 'MID', 'DM': 'MID', 'CAM': 'MID', 'CDM': 'MID',
  'FWD': 'FWD', 'FW': 'FWD', 'F': 'FWD', '공격': 'FWD', '공격수': 'FWD', 'ST': 'FWD', 'CF': 'FWD', 'LW': 'FWD', 'RW': 'FWD', 'ATT': 'FWD',
};

const TWO_KEYWORDS  = new Set(['2Q', '2쿼터', '2쿼', '제한', 'PART']);
const FULL_KEYWORDS = new Set(['풀타임', '풀', 'FULL', 'FULLTIME']);

export function parsePlayerText(raw) {
  if (!raw.trim()) return { name: '', number: null, positions: [], schedule: 'auto' };

  const tokens = raw.trim().split(/[\s,/·]+/).filter(Boolean);
  const nameParts = [];
  let number   = null;
  const positions = new Set();
  let schedule = 'auto';

  for (const token of tokens) {
    const up = token.toUpperCase();
    if (POS_MAP[token] !== undefined) {
      positions.add(POS_MAP[token]);
    } else if (POS_MAP[up] !== undefined) {
      positions.add(POS_MAP[up]);
    } else if (TWO_KEYWORDS.has(token) || TWO_KEYWORDS.has(up)) {
      schedule = 'two';
    } else if (FULL_KEYWORDS.has(token) || FULL_KEYWORDS.has(up)) {
      schedule = 'full';
    } else if (/^\d{1,2}$/.test(token) && nameParts.length === 0) {
      number = parseInt(token);
    } else {
      nameParts.push(token);
    }
  }

  return { name: nameParts.join(''), number, positions: [...positions], schedule };
}
