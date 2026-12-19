import { restoreHistory, recordMatch, displayHistory, summarize, modes } from './records.js';
import { roster, standardPair, activePair } from './roster.js';
import { makePicker, showPair, instructions, inputLabels } from './selection.js';
import { Duel, LEVELS, HZ } from './combat.js';
import { RingView } from './view.js';
import { Sound } from './sound.js';
import { venueFor } from './venues.js';
import { makeVenuePicker, showVenue } from './venue-picker.js';

const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const menu = $('#menu'),
  arena = $('#arena'),
  dialog = $('#overlay'),
  banner = $('#banner');
const sides = all('.side'),
  stats = sides.map((side) => ({
    hp: side.querySelector('.life'),
    lag: side.querySelector('.lag'),
    bar: side.querySelector('.meter i'),
    label: side.querySelector('.meter span'),
    meter: side.querySelector('.meter'),
    wins: [...side.querySelectorAll('.roundDots i')],
    previous: -1,
    energy: -1,
  }));
const record = { wins: 0, losses: 0, streak: 0, current: 0, level: 1, audio: true };
let pair = standardPair.slice();
let venue = venueFor('seoul');
let demoSpeed = 1;
let demonstration = null,
  log = restoreHistory(),
  storageOK = true;
const storeName = 'rushdown.v1';
try {
  const prev = JSON.parse(localStorage.getItem(storeName) || localStorage.getItem('rushdown.illustration.v2') || '{}');
  for (const k of Object.keys(record))
    if (Number.isSafeInteger(prev[k]) && prev[k] >= 0 && k !== 'audio') record[k] = prev[k];
  if (record.level > 2) record.level = 1;
  record.audio = prev.audio !== false;
  if (activePair(prev.pair)) pair = prev.pair;
  venue = venueFor(prev.venue);
  log = restoreHistory(prev.log, record);
} catch {}
function save() {
  try {
    localStorage.setItem(storeName, JSON.stringify({ ...record, pair, venue: venue.id, log }));
    storageOK = true;
  } catch {
    storageOK = false;
  }
  for (const k of ['wins', 'losses', 'streak']) $('#' + k).textContent = record[k];
}
const sound = new Sound(record.audio);
let view,
  game,
  frame = 0,
  last = 0,
  elapsed = 0,
  page = '',
  returnPage = '',
  announcement = '',
  goFrames = 0,
  tipTimer;
const portraitScreen = matchMedia('(orientation: portrait)');
const rotateGate = $('#rotateGate');
const buttons = new Set(),
  stick = { x: 0, z: 0, pointer: null },
  moves = [],
  callouts = all('.shout'),
  combos = all('.combo'),
  expire = [0, 0];
const actionKeys = { KeyS: 'p', KeyD: 'k', Space: 'rush' };
const arrowVector = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const touchPad = $('#pad');
function note(msg) {
  const box = $('#notice');
  box.textContent = msg;
  box.hidden = false;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => (box.hidden = true), 1500);
}
function setLevel(n) {
  record.level = n;
  all('[data-level]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
  save();
}
function iconButtons(selector, icon, label, key) {
  for (const b of all(selector)) {
    b.querySelector('use').setAttribute('href', '#i-' + icon);
    b.setAttribute('aria-label', label);
    b.title = label + ' (' + key + ')';
  }
}
function refreshSound() {
  iconButtons('.audio', sound.enabled ? 'volume' : 'mute', sound.enabled ? '소리 끄기' : '소리 켜기', 'M');
}
function audio() {
  sound.toggle();
  record.audio = sound.enabled;
  refreshSound();
  save();
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    note('이 브라우저에서는 전체 화면을 지원하지 않습니다.');
  }
}
document.addEventListener('fullscreenchange', () =>
  iconButtons(
    '.fullscreen',
    document.fullscreenElement ? 'collapse' : 'expand',
    document.fullscreenElement ? '전체 화면 종료' : '전체 화면',
    'F',
  ),
);
for (const b of all('.audio')) b.onclick = audio;
for (const b of all('.fullscreen')) {
  if (!document.fullscreenEnabled) b.hidden = true;
  b.onclick = fullscreen;
}
all('[data-level]').forEach(
  (b, i) =>
    (b.onclick = () => {
      sound.open();
      sound.play('ui');
      setLevel(i);
      b.blur();
    }),
);
for (let i = 0; i < 26; i++) {
  const s = document.createElement('i');
  s.style.cssText =
    'left:' +
    (35 + Math.random() * 57) +
    '%;top:' +
    (49 + Math.random() * 61) +
    '%;width:' +
    (3 + Math.random() * 13) +
    'px;animation-delay:-' +
    Math.random() * 6 +
    's;animation-duration:' +
    (1.7 + Math.random() * 3.6) +
    's';
  $('#cinders').append(s);
}
setLevel(record.level);
refreshSound();
showPair(pair);
showVenue(venue);
const chooseVenue = makeVenuePicker(
  () => {
    sound.open();
    sound.play('ui');
  },
  (v) => {
    venue = v;
    showVenue(venue);
    $('#chooseVenue').blur();
    save();
    if (game?.practice) play(true);
    else if (game) exit();
  },
);
$('#chooseVenue').onclick = $('#swapVenue').onclick = () => chooseVenue(venue.id);
const pick = makePicker(
  () => {
    sound.open();
    sound.play('ui');
  },
  (next) => {
    pair = next;
    showPair(pair);
    save();
    if (game?.practice) play(true);
    else if (game) exit();
  },
);
$('#select').onclick = $('#swap').onclick = () => pick(pair);
$('#openRecord').onclick = () => displayHistory(log, record, storageOK);
$('#closeRecord').onclick = () => $('#history').close();
$('#history').onclick = (e) => {
  if (e.target === $('#history')) $('#history').close();
};
$('#change').onclick = () => {
  if (game && !page) game.switchPlayer();
};
function message(text = '', sub = '') {
  if (announcement === text + '|' + sub) return;
  announcement = text + '|' + sub;
  banner.hidden = !text;
  if (!text) return;
  banner.querySelector('strong').textContent = text;
  banner.querySelector('b').textContent = sub;
  banner.getAnimations().forEach((a) => {
    a.cancel();
    a.play();
  });
}
function effect(e, id, data) {
  if (e === 'reset') {
    demonstration = null;
    moves.length = 0;
    goFrames = 0;
    expire.fill(0);
    $('#keys').textContent = '입력 대기';
    $('#damage').textContent = '0 피해';
    stats.forEach((s) => {
      s.previous = -1;
      s.energy = -1;
    });
    view.reset();
    sound.play(e);
    return;
  }
  if (e === 'low') {
    if (id === game.active) note('RUSH 게이지를 가득 채우세요.');
    return;
  }
  if (e === 'go') goFrames = 29;
  if (e === 'hit' && id === game.active) {
    if (data.kind === 'vaultPlant') call(id, 'STEP!');
    $('#damage').textContent = game.player.total + ' 피해';
    if (data.technique) call(id, data.technique);
  }
  if (game.practice && e === 'whiff' && id === game.active) $('#damage').textContent = '빗나감';
  if (game.practice && (e === 'block' || e === 'perfect') && id !== game.active) $('#damage').textContent = '방어됨';
  if (e === 'hit') {
    if (data.punish) call(id, '빈틈 포착 +2');
    else if (data.tip) call(id, '발끝 적중 +2');
    else if (data.guardThrow) call(id, '가드 잡기');
  }
  if (e === 'rush') call(id, 'RUSH!');
  if (e === 'wall') call(id, 'WALL!');
  if (e === 'hit' && data.air && data.power) call(id, 'AIR COMBO!');
  if (e === 'grip') call(id, 'GRAB!');
  if (e === 'break') call(id, 'BREAK!');
  if (e === 'counter') call(id, 'COUNTER!');
  if (e === 'evade') call(id, 'DODGE!');
  if (e === 'switch') {
    call(id, 'SWITCH!');
    $('#change').blur();
  }
  if (e === 'crack') call(id, 'BREAK!');
  if (e === 'ko' && game.size > 1) call(id, data ? 'OUT!' : 'K.O.!');
  if (e === 'result') {
    recordMatch(log, game);
    if (id === 0) {
      record.wins++;
      record.current++;
      record.streak = Math.max(record.current, record.streak);
    } else {
      record.losses++;
      record.current = 0;
    }
    save();
    openDialog('result');
  }
  sound.play(e, e === 'result' ? id === 0 : data?.power, typeof data === 'string' ? data : data?.kind);
  view.event(e, id, data, game);
}
function call(id, str) {
  if (id % 2 === 0 && id !== game.active && str !== 'K.O.' && str !== 'OUT!') return;
  callouts[id % 2].textContent = str;
  expire[id % 2] = game.ticks + 38;
}
function initHud() {
  arena.classList.toggle('grouped', game.size > 1);
  $('#change').hidden = game.size === 1;
  for (const [i, s] of stats.entries()) {
    s.id = -1;
    s.reserve = [];
    if (!s.guard) {
      s.guard = document.createElement('div');
      s.guard.className = 'guardGauge';
      s.guard.innerHTML = '<b>GUARD</b><i></i>';
      s.bench = document.createElement('div');
      s.bench.className = 'bench';
      sides[i].append(s.guard, s.bench);
    }
    s.bench.replaceChildren();
    for (let k = 0; k < game.size - 1; k++) {
      const slot = document.createElement('span');
      const b = document.createElement('b'),
        bar = document.createElement('i');
      slot.append(b, bar);
      s.bench.append(slot);
      s.reserve.push({ slot, b, bar });
    }
  }
}
function ui() {
  const { fighters, ticks, practice, phase, score, clock, round, delay, cause, winner } = game;
  const time = practice ? '∞' : String(Math.ceil(clock / HZ)).padStart(2, '0');
  if ($('#time').textContent !== time) {
    $('#time').textContent = time;
    $('#time').style.color = clock <= 600 ? '#ff574b' : '';
  }
  const r = practice ? '연습' : 'ROUND ' + round;
  if ($('#round').textContent !== r) $('#round').textContent = r;
  if (game.size > 1)
    $('#change').disabled = game.switchWait > 0 || fighters.filter((f) => f.team === 0 && !f.ko).length <= 1;
  const enemy = fighters[game.player.focus];
  const opponent = enemy && !enemy.ko ? enemy : fighters.find((f) => f.team && !f.ko) || fighters[1];
  [game.player, opponent].forEach((f, i) => {
    const s = stats[i];
    if (s.id !== f.id) {
      const p = roster[f.style];
      s.id = f.id;
      s.previous = -1;
      s.energy = -1;
      sides[i].querySelector('strong').textContent = p.name;
      sides[i].querySelector('.kr').textContent = p.art;
      sides[i].querySelector('em').textContent = i ? (game.size > 1 ? 'R' + (1 + (f.id >> 1)) : 'CPU') : '1P';
      s.hp.parentElement.setAttribute('aria-label', p.name + ' 체력');
      if (!i) instructions(f.style);
    }
    const guard = Math.ceil(f.guard);
    if (guard !== s.shield) {
      s.shield = guard;
      s.guard.style.setProperty('--guard', guard + '%');
      s.guard.classList.toggle('danger', guard < 35);
    }
    if (game.size > 1) {
      const rest = fighters.filter((o) => o.team === i && o.id !== f.id);
      s.reserve.forEach(({ slot, b, bar }, j) => {
        const mate = rest[j];
        const name = (i ? 'R' : 'B') + (1 + (mate.id >> 1)) + ' ' + (mate.ko ? 'OUT' : roster[mate.style].name);
        if (name !== b.textContent) b.textContent = name;
        const hp = mate.ko ? 0 : mate.hp;
        if (slot.dataset.hp !== String(hp)) {
          slot.dataset.hp = hp;
          bar.style.transform = 'scaleX(' + hp / 100 + ')';
        }
      });
    }
    if (f.hp !== s.previous) {
      s.hp.parentElement.setAttribute('aria-valuenow', f.hp);
      s.lag.style.transition = f.hp === 100 ? 'none' : '';
      s.lag.style.transform = s.hp.style.transform = 'scaleX(' + f.hp / 100 + ')';
      s.previous = f.hp;
    }
    if (f.charge !== s.energy) {
      s.bar.style.transform = 'scaleX(' + f.charge / 100 + ')';
      s.label.textContent = f.charge + '%';
      s.meter.classList.toggle('full', f.charge === 100);
      if (i === 0) {
        $('#space').classList.toggle('ready', f.charge === 100);
        $('[data-move=rush]').classList.toggle('ready', f.charge === 100);
      }
      s.energy = f.charge;
    }
    s.wins.forEach((el, k) => el.classList.toggle('win', score[i] > k));
    if (ticks >= expire[i] && callouts[i].textContent) callouts[i].textContent = '';
    const text = f.combo >= 2 && f.comboTime > 0 ? f.combo + ' HITS' : '';
    if (combos[i].textContent !== text) combos[i].textContent = text;
  });
  if (phase === 'intro')
    message(
      delay > 34 ? 'ROUND ' + round : 'READY',
      delay > 34 ? modes[game.size - 1] + '  ·  ' + game.venue.name + '  /  ' + LEVELS[record.level] : '',
    );
  else if (phase === 'end') message(cause, winner < 0 ? '무승부' : winner === 0 ? '라운드 승리' : '라운드 패배');
  else if (goFrames > 0 && phase === 'fight') message('FIGHT!');
  else message();
}
function keyLabel(code) {
  return {
    KeyW: 'W',
    KeyQ: 'Q',
    KeyS: 'S',
    KeyD: 'D',
    Space: 'SPACE',
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
  }[code];
}
function markKey(code, on) {
  const n = keyLabel(code);
  if (!n) return;
  for (const k of all('.legend kbd')) if (k.textContent === n) k.classList.toggle('pressed', on);
}
function releasePad() {
  stick.x = stick.z = 0;
  stick.pointer = null;
  touchPad.firstElementChild.style.transform = '';
}
function clear() {
  buttons.clear();
  if (game) game.lastTap = null;
  releasePad();
  all('.pressed').forEach((e) => e.classList.remove('pressed'));
}
let starting = false;
async function play(practice) {
  if (starting || portraitScreen.matches) return;
  if (!view) view = new RingView($('#ring'), $('#fx'), $('#sky'));
  if (!view.illustration.ready) {
    starting = true;
    note('일러스트 캐릭터 불러오는 중…');
    const ready = await view.illustration.loading;
    starting = false;
    if (!ready) { note('캐릭터 그림을 불러오지 못했습니다. 새로고침해 주세요.'); return; }
  }
  if (portraitScreen.matches) return;
  if (dialog.open) dialog.close();
  page = '';
  returnPage = '';
  clear();
  sound.open();
  sound.play('ui');
  menu.hidden = true;
  arena.hidden = false;
  $('#trainingBox').hidden = !practice;
  $('#dummy b').textContent = '대기';
  $('#notice').hidden = true;
  view.resize();
  view.setPair(practice ? pair.slice(0, 2) : pair);
  game = new Duel({ practice, pair, venue: venue.id, level: record.level, emit: effect });
  initHud();
  ui();
  view.draw(game, 0);
  resumeClock();
}
function resumeClock() {
  cancelAnimationFrame(frame);
  elapsed = 0;
  last = performance.now();
  frame = requestAnimationFrame(loop);
}
function loop(now) {
  if (page || !game || portraitScreen.matches) return;
  const dt = Math.max(0, Math.min((now - last) / 1000, 0.11));
  last = now;
  const slowFinish = game.phase === 'end' && game.delay > 115 && game.cause !== 'TIME UP';
  elapsed += dt * (demonstration ? demonstration.speed : slowFinish ? 0.63 : 1);
  const x = Number(buttons.has('ArrowRight')) - Number(buttons.has('ArrowLeft')) + stick.x;
  const z = Number(buttons.has('ArrowDown')) - Number(buttons.has('ArrowUp')) + stick.z;
  while (elapsed >= 1 / HZ && !page) {
    if (goFrames) goFrames--;
    view.motion.capture(game);
    if (demonstration) {
      const progress = game.ticks - demonstration.start;
      if (demonstration.queue.length && progress >= demonstration.next) {
        command(demonstration.queue.shift(), true);
        demonstration.next += 10;
      }
      game.tick();
      if (
        progress > 10 &&
        !game.grapple &&
        !demonstration?.queue.length &&
        game.fighters.every((f) => f.state === 'free')
      )
        demonstration = null;
    } else game.tick(x, z, buttons.has('KeyW') || buttons.has('guard'));
    elapsed -= 1 / HZ;
    if (game.phase === 'fight' && !game.practice) sound.beat(game.ticks, game.venue.id);
  }
  ui();
  view.draw(game, dt, elapsed * HZ);
  if (!page) frame = requestAnimationFrame(loop);
}
function command(c, auto = false) {
  if (!game || page || portraitScreen.matches || game.phase !== 'fight') return;
  if (demonstration && !auto) trainingReset();
  game.command(c);
  if (game.practice) {
    if (game.ticks - (moves.at(-1)?.t ?? 0) > 45) moves.length = 0;
    moves.push({ key: { p: '손', k: '발', rush: '필살기' }[c], t: game.ticks });
    if (moves.length > 4) moves.shift();
    $('#keys').textContent = moves.map((m) => m.key).join(' ');
  }
}
function trainingReset() {
  if (game?.practice && !page) {
    game.reset();
    clear();
  }
}
function dummy() {
  if (!game?.practice || page) return;
  trainingReset();
  const modes = ['idle', 'attack', 'guard'];
  game.dummy = modes[(modes.indexOf(game.dummy) + 1) % modes.length];
  $('#dummy b').textContent = { idle: '대기', attack: '공격', guard: '방어' }[game.dummy];
}
function showMoves() {
  if (!game?.practice || page) return;
  const c = roster[pair[0]];
  const examples = [['p', c.light], ['k', c.heavy], ...c.combos, ['rush', c.special]];
  const buttons = examples.map(([seq, name]) => {
    const b = document.createElement('button');
    const label = document.createElement('b');
    label.textContent = seq === 'rush' ? 'RUSH' : inputLabels(seq);
    b.append(label, name);
    b.onclick = () => {
      back();
      trainingReset();
      game.dummy = 'idle';
      $('#dummy b').textContent = '대기';
      demonstration = { start: game.ticks, queue: seq === 'rush' ? ['rush'] : [...seq], next: 6, speed: demoSpeed };
    };
    return b;
  });
  $('#examples').replaceChildren(...buttons);
  openDialog('demo');
}
function exit() {
  cancelAnimationFrame(frame);
  game = null;
  showPair(pair);
  clear();
  page = returnPage = '';
  dialog.close();
  menu.hidden = false;
  arena.hidden = true;
  $('#notice').hidden = true;
}
function openDialog(kind) {
  clear();
  cancelAnimationFrame(frame);
  if (kind === 'help') returnPage = page;
  page = kind;
  dialog.dataset.page = page;
  const demo = page === 'demo',
    help = page === 'help',
    pause = page === 'pause',
    result = page === 'result';
  $('#heading').textContent = demo
    ? '기술 시범'
    : help
      ? '조작법'
      : pause
        ? '일시 정지'
        : game.winner === 0
          ? '최종 승리'
          : '최종 패배';
  $('#detail').textContent = demo
    ? roster[pair[0]].name + ' · 기술을 고르면 처음 위치에서 시범을 보여 드립니다.'
    : help
      ? ''
      : pause
        ? game.practice
          ? '연습 모드 · ' + game.venue.name + ' · ' + game.venue.tag
          : game.venue.name + '  ·  ' + LEVELS[record.level] + '  ·  ' + game.round + '라운드'
        : 'BLUE  ' +
          game.score[0] +
          '  :  ' +
          game.score[1] +
          '  RED　·　' +
          modes[game.size - 1] +
          ' · ' +
          game.venue.name;
  $('#resultStats').hidden = !result;
  if (result) {
    const total = summarize(game);
    $('#resultStats').textContent =
      '내 기록　' +
      total.ko +
      ' KO · ' +
      total.damage +
      ' 피해 · 막기 ' +
      total.blocks +
      '회 · 최고 ' +
      total.best +
      '타';
  }
  $('#help').hidden = !help;
  $('#pauseTools').hidden = !pause;
  $('#close').hidden = result;
  $('#again').hidden = !pause;
  $('#home').hidden = help || demo;
  $('#examples').hidden = !demo;
  $('#swap').hidden = !(result || (pause && game.practice));
  $('#swapVenue').hidden = $('#swap').hidden;
  $('#primary').textContent = demo ? '연습 계속하기' : help ? '확인' : pause ? '계속하기' : '다시 대전';
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $('#primary').focus({ preventScroll: true });
}
function back() {
  if (page === 'help' && returnPage === 'pause') {
    openDialog('pause');
    return;
  }
  if (page === 'result') {
    exit();
    return;
  }
  page = returnPage = '';
  dialog.close();
  clear();
  if (game) resumeClock();
}
function pause() {
  if (game && !page && !portraitScreen.matches) openDialog('pause');
}
$('#fight').onclick = () => play(false);
$('#training').onclick = () => play(true);
$('#pause').onclick = pause;
$('#guide').onclick = $('#how').onclick = () => openDialog('help');
$('#close').onclick = back;
$('#home').onclick = exit;
$('#primary').onclick = () => (page === 'result' ? play(false) : back());
$('#again').onclick = () => play(game.practice);
$('#reset').onclick = trainingReset;
$('#dummy').onclick = dummy;
$('#demo').onclick = showMoves;
$('#demoSpeed').onclick = () => {
  demoSpeed = demoSpeed === 1 ? 0.5 : 1;
  $('#demoSpeed').textContent = demoSpeed === 1 ? '1× 정상' : '0.5× 느리게';
  if (demonstration) demonstration.speed = demoSpeed;
};
dialog.oncancel = (e) => {
  e.preventDefault();
  back();
};
dialog.onclick = (e) => {
  if (e.target === dialog && page !== 'result') back();
};

window.addEventListener('keydown', (e) => {
  if (portraitScreen.matches || e.metaKey || e.altKey || e.ctrlKey || $('#picker').open || $('#history').open || $('#venues').open) return;
  const code = e.code;
  if (code === 'KeyM' || code === 'KeyF') {
    if (!e.repeat) code === 'KeyM' ? audio() : fullscreen();
    return;
  }
  if (page) return;
  if (!game) {
    if (e.repeat) return;
    if (code === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) {
      e.preventDefault();
      play(false);
    }
    if (code === 'KeyC') pick(pair);
    if (code === 'KeyG') chooseVenue(venue.id);
    if (code === 'KeyP') play(true);
    if (code === 'KeyH') openDialog('help');
    if (code === 'ArrowLeft') setLevel((record.level + 2) % 3);
    if (code === 'ArrowRight') setLevel((record.level + 1) % 3);
    return;
  }
  if (code === 'Escape' && !e.repeat) {
    e.preventDefault();
    pause();
    return;
  }
  if (code === 'KeyR' && !e.repeat) trainingReset();
  if (code === 'KeyT' && !e.repeat) dummy();
  if (code === 'KeyV' && !e.repeat) showMoves();
  if (code === 'KeyQ' && !e.repeat) game.switchPlayer();
  if (code.startsWith('Arrow') || actionKeys[code] || code === 'KeyW') {
    e.preventDefault();
    if (e.repeat) return;
    if (demonstration && code === 'KeyW') trainingReset();
    buttons.add(code);
    if (arrowVector[code]) game.tap(...arrowVector[code]);
    markKey(code, true);
    if (actionKeys[code]) command(actionKeys[code]);
  }
});
window.addEventListener('keyup', (e) => {
  buttons.delete(e.code);
  markKey(e.code, false);
});
window.addEventListener('blur', () => {
  clear();
  pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else if (!portraitScreen.matches && game && !page) resumeClock();
});
function syncOrientation() {
  if (portraitScreen.matches) {
    cancelAnimationFrame(frame);
    clear();
    if (!rotateGate.open) rotateGate.showModal();
  } else {
    rotateGate.close();
    if (game && !page && !document.hidden) resumeClock();
  }
}
rotateGate.oncancel = (event) => event.preventDefault();
portraitScreen.addEventListener('change', syncOrientation);
syncOrientation();
window.addEventListener('resize', () => {
  if (!view || !game) return;
  view.resize();
  view.draw(game, 0);
});
for (const b of all('#touch button')) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    b.classList.add('pressed');
    if (b.dataset.move === 'guard') {
      if (demonstration) trainingReset();
      buttons.add('guard');
    } else command(b.dataset.move);
  };
  b.onlostpointercapture =
    b.onpointercancel =
    b.onpointerup =
      () => {
        b.classList.remove('pressed');
        if (b.dataset.move === 'guard') buttons.delete('guard');
      };
}
function drag(e) {
  if (e.pointerId !== stick.pointer) return;
  const rect = touchPad.getBoundingClientRect(),
    range = rect.width * 0.34;
  const u = e.clientX - rect.left - rect.width / 2,
    v = e.clientY - rect.top - rect.height / 2;
  const norm = Math.max(range, Math.hypot(u, v));
  stick.x = u / norm;
  stick.z = v / norm;
  if (!stick.tapped && Math.hypot(stick.x, stick.z) > 0.53) {
    stick.tapped = true;
    if (game && !page) game.tap(stick.x, stick.z);
  }
  touchPad.firstElementChild.style.transform = 'translate(' + stick.x * range + 'px,' + stick.z * range + 'px)';
}
touchPad.onpointerdown = (e) => {
  e.preventDefault();
  if (stick.pointer !== null) return;
  stick.pointer = e.pointerId;
  stick.tapped = false;
  touchPad.setPointerCapture(e.pointerId);
  drag(e);
};
touchPad.onpointermove = drag;
touchPad.onpointerup =
  touchPad.onpointercancel =
  touchPad.onlostpointercapture =
    (e) => {
      if (stick.pointer === e.pointerId) releasePad();
    };
arena.oncontextmenu = (e) => e.preventDefault();
