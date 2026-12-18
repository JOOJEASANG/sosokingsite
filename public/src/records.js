import { roster, lineup } from './roster.js';
import { venues, venueList, venueFor } from './venues.js';

const metrics = ['wins', 'losses', 'damage', 'ko', 'hits', 'blocks', 'perfect', 'best'];
const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
const row = (data) => Object.fromEntries(metrics.map((k) => [k, count(data?.[k])]));
const fields = (keys, data) => Object.fromEntries(keys.map((k) => [k, row(data?.[k])]));
export const modes = ['1:1', '2:2', '3:3'];
export function restoreHistory(data, legacy) {
  const history = {
    modes: fields(modes, data?.modes),
    fighters: fields(lineup, data?.fighters),
    venues: fields(Object.keys(venues), data?.venues),
    recent: Array.isArray(data?.recent)
      ? data.recent
          .filter(
            (m) =>
              m &&
              modes.includes(m.mode) &&
              lineup.includes(m.lead) &&
              typeof m.win === 'boolean' &&
              Number.isSafeInteger(m.at) &&
              m.at > 0 &&
              m.at <= 8640000000000000,
          )
          .slice(0, 10)
      : [],
  };
  // Before teams, all completed matches were singles.
  if (!data?.modes) history.modes['1:1'] = row({ wins: legacy?.wins, losses: legacy?.losses });
  // Earlier versions only had the Seoul rooftop.
  if (!data?.venues) for (const mode of modes) merge(history.venues.seoul, history.modes[mode]);
  return history;
}
function merge(into, extra) {
  for (const name of metrics)
    into[name] = name === 'best' ? Math.max(into[name], extra[name]) : into[name] + extra[name];
}
export function summarize(game) {
  const total = row();
  for (const f of game.totals) if (f.controlled) merge(total, row(f));
  return total;
}
export function recordMatch(history, game, at = Date.now()) {
  if (game.practice || game.phase !== 'result' || game.recorded) return;
  const mode = modes[game.size - 1],
    win = game.winner === 0;
  const outcome = win ? 'wins' : 'losses';
  const total = summarize(game);
  total[outcome]++;
  merge(history.modes[mode], total);
  merge(history.venues[game.venue.id], total);
  game.totals.forEach((stats, id) => {
    if (!stats.controlled) return;
    const f = history.fighters[game.pair[id]];
    f[outcome]++;
    merge(f, row(stats));
  });
  history.recent.unshift({
    mode,
    win,
    at,
    lead: game.pair[0],
    venue: game.venue.id,
    ko: total.ko,
    damage: total.damage,
    blocks: total.blocks,
  });
  history.recent.length = Math.min(10, history.recent.length);
  game.recorded = true;
}
export function displayHistory(history, record, storageOK) {
  const dialog = document.querySelector('#history');
  const total = row();
  Object.values(history.modes).forEach((item) => merge(total, item));
  const games = record.wins + record.losses;
  function text(tag, s) {
    const el = document.createElement(tag);
    el.textContent = s;
    return el;
  }
  function grid(id, rows) {
    const parent = dialog.querySelector(id);
    parent.replaceChildren(
      ...rows.map(([label, s]) => {
        const tr = document.createElement('tr');
        const played = s.wins + s.losses;
        tr.append(
          text('th', label),
          ...[played, s.wins, s.losses, s.ko, s.blocks, s.best].map((n) => text('td', n)),
        );
        return tr;
      }),
    );
  }
  const highlights = [
    ['승률', games ? Math.round((100 * record.wins) / games) + '%' : '–'],
    ['최다 연승', record.streak],
    ['누적 피해', total.damage],
    ['정확한 막기', total.perfect],
  ];
  dialog.querySelector('#summary').replaceChildren(
    ...highlights.map(([label, value]) => {
      const el = document.createElement('div');
      el.append(text('b', value), text('span', label));
      return el;
    }),
  );
  grid(
    '#modeStats',
    modes.map((m) => [m, history.modes[m]]),
  );
  grid(
    '#fighterStats',
    lineup.map((id) => [roster[id].name, history.fighters[id]]),
  );
  grid(
    '#venueStats',
    venueList.map((v) => [v.name, history.venues[v.id]]),
  );
  const items = history.recent.map((m) => {
    const item = document.createElement('li');
    const date = new Date(m.at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
    item.dataset.win = m.win;
    item.append(
      text('b', m.win ? '승' : '패'),
      text('span', date + '　' + m.mode + '　' + roster[m.lead].name + ' · ' + venueFor(m.venue).name),
      text('span', count(m.ko) + ' KO　' + count(m.damage) + ' 피해'),
    );
    return item;
  });
  dialog
    .querySelector('#recent')
    .replaceChildren(...(items.length ? items : [text('li', '첫 대전을 끝내면 여기에 표시됩니다.')]));
  dialog.querySelector('#storageNote').textContent = storageOK
    ? '이 브라우저에 저장된 대전만 집계합니다.'
    : '저장 공간에 접근할 수 없어 이 창에서만 기록됩니다.';
  dialog.showModal();
  dialog.scrollTop = 0;
}
