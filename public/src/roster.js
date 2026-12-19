const move = (kind, wind, total, reach, advance, damage, push, stun, lift = 0, power = false) => ({
  kind,
  wind,
  total,
  reach,
  advance,
  damage,
  push,
  stun,
  lift,
  power,
});
// Distances in metres, durations in ticks. Chains are based on committed inputs.
export const MOVES = {
  p: move('jab', 8, 22, 1.44, 0.37, 6, 0.17, 14),
  pp: move('cross', 8, 23, 1.58, 0.39, 7, 0.19, 16),
  ppp: move('hook', 10, 31, 1.55, 0.46, 11, 1.25, 23, 0.048, true),
  k: move('kick', 14, 32, 1.87, 0.39, 9, 0.34, 18),
  kp: move('cross', 9, 27, 1.58, 0.57, 9, 0.45, 17),
  kk: move('axe', 15, 40, 1.92, 0.53, 13, 1.55, 25, 0.072, true),
  pk: move('rise', 12, 33, 1.74, 0.47, 9, 0.28, 19, 0.127),
  pkp: move('hook', 10, 33, 1.72, 0.65, 12, 1.12, 20, 0.05, true),
  pkk: move('axe', 15, 40, 1.93, 0.68, 13, 1.73, 24, 0.06, true),
  kpk: move('axe', 14, 40, 1.97, 0.69, 12, 1.6, 21, 0.065, true),
  kpp: move('hook', 10, 32, 1.67, 0.51, 10, 1.2, 21, 0.052, true),
  ppk: move('axe', 13, 38, 1.91, 0.57, 14, 1.88, 25, 0.083, true),
  counter: move('counter', 7, 27, 2.1, 0.86, 17, 1.29, 28, 0.07, true),
  rush: move('rush', 19, 46, 1.94, 2.15, 24, 2.55, 31, 0.11, true),
};

// A move table is shared by the simulation, CPU, training demonstrations and rig.
const tkd = {
  ...MOVES,
  p: move('jab', 8, 22, 1.37, 0.38, 5, 0.15, 15),
  pp: move('cross', 9, 24, 1.49, 0.41, 6, 0.22, 19),
  k: move('front', 10, 27, 1.93, 0.35, 7, 0.29, 20),
  z: move('spin', 17, 43, 2.13, 0.58, 15, 1.35, 25, 0.055, true),
  x: { ...move('jumpSide', 19, 46, 2.15, 1.12, 13, 1.26, 24, 0.05, true), jumpAt: 5, jumpSpeed: 0.125 },
  c: { ...move('vault', 33, 60, 2.12, 0.99, 16, 1.6, 26, 0.075, true), jumpAt: 4, jumpSpeed: 0.11, plantAt: 14 },
  kk: move('round', 13, 34, 2.01, 0.49, 8, 0.31, 24),
  kkk: move('spin', 18, 45, 2.05, 0.61, 13, 1.82, 26, 0.066, true),
  pk: move('round', 11, 29, 1.88, 0.47, 9, 0.32, 19, 0.075),
  pkk: move('spin', 15, 41, 2.04, 0.6, 13, 1.72, 24, 0.089, true),
  ppk: move('side', 12, 35, 1.95, 0.52, 13, 1.92, 23, 0.058, true),
  kpk: move('side', 14, 36, 1.99, 0.62, 12, 1.8, 24, 0.06, true),
  counter: move('side', 8, 29, 2.14, 0.86, 16, 1.42, 28, 0.083, true),
  rush: move('spin', 20, 47, 2.1, 2.06, 24, 2.65, 32, 0.132, true),
};
const throwMove = (wind, total, reach, advance, damage, push, length) => ({
  ...move('grip', wind, total, reach, advance, damage, push, 36, 0, true),
  throwTicks: length,
});
const judo = {
  p: move('palm', 8, 24, 1.22, 0.47, 5, 0.064, 17),
  pp: move('pull', 9, 25, 1.26, 0.41, 5, 0.04, 20),
  ppp: move('shove', 12, 32, 1.32, 0.51, 12, 1.91, 26, 0.066, true),
  k: throwMove(13, 38, 1.1, 0.55, 19, 0.37, 42),
  pk: throwMove(11, 34, 1.15, 0.53, 18, 0.5, 40),
  ppk: throwMove(12, 37, 1.16, 0.58, 18, 0.66, 45),
  counter: move('shove', 8, 27, 1.77, 1.21, 17, 1.48, 28, 0.07, true),
  rush: throwMove(17, 45, 1.31, 2.44, 26, 0.97, 47),
};
const boxing = {
  p: move('jab', 6, 19, 1.35, 0.38, 5, 0.13, 13),
  pp: move('cross', 7, 20, 1.42, 0.36, 6, 0.16, 16),
  ppp: move('hook', 8, 26, 1.39, 0.39, 10, 0.91, 20, 0.034, true),
  k: move('hook', 10, 25, 1.29, 0.41, 8, 0.18, 16),
  kk: move('uppercut', 11, 34, 1.34, 0.5, 13, 1.29, 26, 0.105, true),
  pk: move('body', 8, 22, 1.35, 0.41, 8, 0.14, 17),
  kp: move('cross', 7, 23, 1.41, 0.43, 7, 0.2, 16),
  pkp: move('hook', 9, 27, 1.39, 0.51, 11, 1.25, 19, 0.04, true),
  kpp: move('hook', 8, 27, 1.38, 0.46, 10, 1.21, 19, 0.04, true),
  ppk: move('uppercut', 10, 31, 1.36, 0.47, 14, 1.32, 24, 0.133, true),
  pkk: move('uppercut', 11, 32, 1.37, 0.44, 12, 1.32, 24, 0.112, true),
  kpk: move('uppercut', 11, 32, 1.4, 0.51, 12, 1.33, 24, 0.123, true),
  counter: move('cross', 6, 24, 1.82, 1.13, 16, 1.1, 27, 0.05, true),
  rush: move('uppercut', 15, 39, 1.53, 2.32, 23, 1.93, 33, 0.162, true),
};
const thai = {
  p: move('jab', 8, 23, 1.41, 0.38, 6, 0.14, 16),
  pp: move('elbow', 9, 26, 1.25, 0.54, 8, 0.12, 20),
  ppp: move('slash', 11, 31, 1.3, 0.55, 11, 1.2, 24, 0.042, true),
  k: move('teep', 13, 33, 1.84, 0.37, 9, 0.65, 19),
  kk: move('round', 15, 39, 1.9, 0.7, 14, 1.68, 25, 0.063, true),
  kp: move('cross', 10, 27, 1.52, 0.77, 8, 0.21, 19),
  pk: move('knee', 10, 28, 1.33, 0.5, 9, 0.25, 19),
  pkp: move('slash', 11, 31, 1.35, 0.52, 12, 1.25, 23, 0.04, true),
  pkk: move('round', 14, 38, 1.89, 0.57, 14, 1.66, 27, 0.075, true),
  ppk: move('knee', 13, 36, 1.38, 0.61, 14, 1.34, 26, 0.097, true),
  kpk: move('knee', 12, 36, 1.41, 0.56, 12, 1.33, 26, 0.097, true),
  kpp: move('elbow', 11, 32, 1.31, 0.56, 11, 1.26, 24, 0.05, true),
  counter: move('teep', 8, 28, 2.08, 0.89, 17, 1.53, 29, 0.08, true),
  rush: move('flying', 18, 44, 1.69, 2.41, 25, 2.24, 31, 0.116, true),
};
const classic = {
  art: '스트라이커',
  light: '주먹',
  heavy: '발차기',
  special: '러시 펀치',
  moves: MOVES,
  pace: 0.078,
  range: 1.76,
  plans: ['pp', 'pk', 'ppk', 'kk', 'k', 'ppp'],
};
export const roster = {
  seoyun: {
    name: '한서윤',
    art: '태권도',
    light: '지르기',
    heavy: '발차기',
    special: '뛰어 뒤후려차기',
    tip: '앞차기 후 뒤로 빠지세요. Z 뒤돌려차기 · X 공중 옆차기 · C 반동 회전차기.',
    techniques: [['z', '뒤돌려차기'], ['x', '공중 옆차기'], ['c', '가슴 밟고 회전차기']],
    combos: [
      ['kkk', '삼단 돌려차기'],
      ['ppk', '뒤로 밀어차기'],
    ],
    moves: tkd,
    pace: 0.093,
    range: 1.95,
    plans: ['kkk', 'kk', 'ppk', 'k', 'pkk', 'kp', 'z', 'x', 'c'],
  },
  kangho: {
    name: '오강호',
    art: '유도',
    light: '견제',
    heavy: '잡기',
    special: '돌진 업어치기',
    tip: '바짝 붙어서 잡으면 내 뒤로 상대를 넘깁니다.',
    combos: [
      ['ppk', '당겨 업어치기'],
      ['pk', '견제 후 업어치기'],
    ],
    moves: judo,
    pace: 0.073,
    range: 1.48,
    plans: ['pk', 'ppk', 'k', 'ppp', 'pk', 'k'],
  },
  rio: {
    name: '리오',
    art: '복싱',
    light: '잽',
    heavy: '훅',
    special: '돌진 어퍼컷',
    tip: '파고들어 잽을 두 번 넣고 턱을 노리세요.',
    combos: [
      ['ppk', '원투 어퍼컷'],
      ['pkp', '보디 후 훅'],
    ],
    moves: boxing,
    pace: 0.084,
    range: 1.54,
    plans: ['ppk', 'pkp', 'kk', 'ppp', 'kpp', 'pp'],
  },
  narin: {
    name: '나린',
    art: '무에타이',
    light: '펀치',
    heavy: '앞차기',
    special: '점프 니킥',
    tip: '앞차기로 밀어내고 가까이선 무릎을 쓰세요.',
    combos: [
      ['ppk', '팔꿈치와 무릎'],
      ['kk', '밀고 돌려차기'],
    ],
    moves: thai,
    pace: 0.076,
    range: 1.72,
    plans: ['kk', 'ppk', 'pkp', 'kpk', 'k', 'pkk'],
  },
  volt: {
    ...classic,
    name: '볼트',
    tip: '상대를 띄운 뒤 공중에서 내려차세요.',
    combos: [
      ['pkk', '공중 차기'],
      ['ppk', '밀어내기'],
    ],
  },
  raze: {
    ...classic,
    name: '레이즈',
    tip: '주먹과 발을 섞어 경계선까지 밀어내세요.',
    combos: [
      ['ppk', '밀어내기'],
      ['pkp', '띄우고 훅'],
    ],
  },
};
// Launch, intercept and finish. The second and third attacks require
// contact with the same opponent and cannot be used on a blocked launch.
const airStyles = {
  seoyun: ['rise', 'round', 'axe', '올려차기 · 찍기'],
  kangho: ['scoop', 'palm', 'shove', '들어올리기 · 밀치기'],
  rio: ['uppercut', 'cross', 'hook', '어퍼컷 · 훅'],
  narin: ['knee', 'elbow', 'flying', '무릎 올리기 · 점프 니킥'],
  volt: ['rise', 'cross', 'axe', '상승 킥 · 내려차기'],
  raze: ['uppercut', 'hook', 'rush', '어퍼컷 · 돌진 펀치'],
};
for (const [id, [start, mid, end, name]] of Object.entries(airStyles)) {
  const c = roster[id];
  c.airName = name;
  c.air = {
    e: { ...move(start, 16, 43, id === 'seoyun' ? 1.71 : 1.47, 0.49, 7, 0.32, 31, 0.158, true), launch: true },
    ep: { ...move(mid, 8, 27, 1.69, 0.42, 5, 0.32, 21, 0.044), air: true },
    epk: { ...move(end, 12, 41, 1.84, 0.61, 11, 1.64, 28, -0.083, true), air: true },
  };
}
export const lineup = Object.keys(roster);
export const standardPair = ['seoyun', 'kangho'];
// Only completed illustration fighters are selectable in the live build.
export const activeFighters = Object.freeze([...standardPair]);
export function activePair(ids) {
  return Array.isArray(ids) && ids.length === 2 && ids.every(id => activeFighters.includes(id)) && ids[0] !== ids[1];
}
export function selectActiveFighter(index, style) {
  if (![0,1].includes(index) || !activeFighters.includes(style)) throw new RangeError('Unavailable fighter');
  const other = activeFighters.find(id => id !== style);
  return index === 0 ? [style,other] : [other,style];
}
export function validPair(ids) {
  return (
    Array.isArray(ids) &&
    [2, 4, 6].includes(ids.length) &&
    ids.every((id) => lineup.includes(id)) &&
    (ids.length === 2 || new Set(ids).size === ids.length)
  );
}
export const notation = (key) => [...key].map((c) => ({p:'S',e:'E',k:'D',z:'Z',x:'X',c:'C'}[c] || c.toUpperCase())).join(' ');

// Slots alternate Blue, Red. Preserve an existing order when resizing,
// automatically resolving a mirror match if the player starts a team game.
export function resizeTeam(ids, size) {
  if (![1, 2, 3].includes(size)) throw new RangeError('Invalid team size');
  const next = ids.slice(0, 2 * size);
  if (size === 1) return next;
  const seen = new Set();
  for (let i = 0; i < 2 * size; i++) {
    if (!next[i] || seen.has(next[i])) next[i] = lineup.find((id) => !seen.has(id) && !next.includes(id));
    seen.add(next[i]);
  }
  return next;
}
export function assignSlot(ids, index, style) {
  const next = ids.slice();
  const source = next.indexOf(style);
  if (next.length > 2 && source >= 0) next[source] = next[index];
  next[index] = style;
  return next;
}
