import { lineup, roster, notation, activeFighters, selectActiveFighter } from './roster.js';

const $ = (selector) => document.querySelector(selector);
const list = (selector) => [...document.querySelectorAll(selector)];
function portrait(node, id) {
  const index = lineup.indexOf(id);
  node.style.backgroundPosition = (index % 3) * 50 + '% ' + (index < 3 ? 0 : 100) + '%';
}
export function inputLabels(combo) {
  const keys = notation(combo);
  return matchMedia('(any-pointer: coarse)').matches ? keys.replaceAll('S','손').replaceAll('D','발') : keys;
}
function keyStrip(combo) {
  const keys = document.createElement('span');
  for (const letter of inputLabels(combo).split(' ')) {
    const key = document.createElement('kbd');
    key.textContent = letter;
    keys.append(key);
  }
  return keys;
}
export function showPair(pair) {
  list('[data-size]').forEach((b, i) => b.setAttribute('aria-pressed', String(pair.length === 2 * (i + 1))));
  $('#select .edit').firstChild.textContent = pair.length > 2 ? '팀 편성 ' : '선수 선택 ';
  list('.matchup').forEach((card, i) => {
    const id = pair[i],
      fighter = roster[id],
      side = list('.side')[i];
    portrait(card.querySelector('.portrait'), id);
    card.querySelector('b').textContent = fighter.name + (pair.length > 2 ? ' +' + (pair.length / 2 - 1) : '');
    card.querySelector('em').textContent = i ? 'RED' : 'BLUE';
    card.title = pair
      .filter((_, j) => j % 2 === i)
      .map((key) => roster[key].name)
      .join(' · ');
    side.querySelector('.info strong').textContent = fighter.name;
    side.querySelector('.info .kr').textContent = fighter.art;
    side.querySelector('.hp').setAttribute('aria-label', fighter.name + ' 체력');
  });
  instructions(pair[0]);
}
export function instructions(id) {
  const player = roster[id];
  for (const el of list('[data-light]')) el.textContent = player.light;
  for (const el of list('[data-heavy]')) el.textContent = player.heavy;
  $('#comboTitle').textContent = player.name + ' · ' + player.art + ' 연속기';
  $('#finishMove').textContent = player.special;
  $('#advice').textContent = player.tip;
  $('.combos').replaceChildren(
    ...player.combos.map(([key, name]) => {
      const p = document.createElement('p');
      p.append(keyStrip(key), name);
      return p;
    }),
  );
}
export function makePicker(onSound, onConfirm) {
  const picker = $('#picker');
  let draft, team, selectors;
  const cards = activeFighters.map((id, i) => {
    const card = document.createElement('button');
    const image = document.createElement('i');
    image.className = 'portrait';
    portrait(image, id);
    const label = document.createElement('span');
    const name = document.createElement('b'),
      art = document.createElement('small');
    name.textContent = roster[id].name;
    art.textContent = roster[id].art;
    label.append(name, art);
    card.append(image, label);
    card.onclick = () => choose(i);
    $('#roster').append(card);
    return card;
  });
  function update() {
    picker.dataset.side = team % 2 ? 'cpu' : 'player';
    selectors.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === team));
      button.querySelector('b').textContent = roster[draft[i]].name;
    });
    cards.forEach((card, i) => {
      const sides = draft.map((id, n) => (id === activeFighters[i] ? (n ? 'CPU' : '1P') : '')).filter(Boolean);
      const slot = draft.indexOf(activeFighters[i]);
      card.dataset.badge =
        draft.length === 2
          ? sides.join(' · ')
          : slot < 0
            ? ''
            : (slot % 2 ? 'RED ' : 'BLUE ') + (1 + (slot >> 1));
      card.dataset.team = slot % 2 ? 'red' : 'blue';
      card.setAttribute('aria-pressed', String(draft[team] === activeFighters[i]));
    });
    const c = roster[draft[team]];
    $('.profile h3').textContent = c.name + ' · ' + c.art;
    $('.profile p').textContent = c.tip;
    const [combo, name] = c.combos[0];
    const finisher = document.createElement('strong');
    finisher.textContent = 'RUSH';
    $('#signature').replaceChildren(keyStrip(combo), name, finisher, c.special);
  }
  function choose(i) {
    onSound();
    draft = selectActiveFighter(team, activeFighters[i]);
    update();
  }
  picker.onkeydown = (e) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 1, ArrowUp: -1 }[e.code];
    if (delta || /^Digit[1-2]$/.test(e.code)) {
      e.preventDefault();
      const i = delta
        ? (activeFighters.indexOf(draft[team]) + delta + activeFighters.length) % activeFighters.length
        : Number(e.code.slice(-1)) - 1;
      choose(i);
      cards[i].focus();
    }
  };
  $('#cancelPick').onclick = () => picker.close();
  picker.onclick = (e) => {
    if (e.target === picker) picker.close();
  };
  $('#confirmPick').onclick = () => {
    picker.close();
    onSound();
    onConfirm(draft);
  };
  return (pair) => {
    draft = pair.slice();
    team = 0;
    $('#pickHeading').textContent =
      draft.length === 2 ? '선수 선택' : '팀 편성 · ' + draft.length / 2 + ':' + draft.length / 2;
    picker.classList.toggle('grouped', draft.length > 2);
    selectors = draft.map((_, i) => {
      const b = document.createElement('button'),
        tag = document.createElement('em');
      b.dataset.team = i % 2 ? 'red' : 'blue';
      b.style.order = i % 2 ? 5 + (i >> 1) : i >> 1;
      tag.textContent =
        draft.length === 2 ? (i ? 'RED · CPU' : 'BLUE · 1P') : (i % 2 ? 'RED ' : 'BLUE ') + (1 + (i >> 1));
      b.append(tag, document.createElement('b'));
      b.onclick = () => {
        team = i;
        onSound();
        update();
      };
      return b;
    });
    $('.teams').replaceChildren(...selectors);
    onSound();
    update();
    picker.showModal();
    picker.scrollTop = 0;
    selectors[0].focus({ preventScroll: true });
  };
}
