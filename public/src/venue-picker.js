import { venueList, venueFor } from './venues.js';

const $ = (s) => document.querySelector(s);
const art = (el, v) => {
  el.style.setProperty('--scene', 'url("assets/' + v.image + '")');
  el.style.setProperty('--accent', v.color);
};
export function showVenue(v) {
  art($('#chooseVenue'), v);
  $('#venueName').textContent = v.name;
  $('#venueTag').textContent = v.tag;
  $('#stageHelp').textContent = v.name + ' · ' + v.tip;
}
export function makeVenuePicker(onSound, onConfirm) {
  const picker = $('#venues');
  let draft;
  const cards = venueList.map((v) => {
    const b = document.createElement('button');
    art(b, v);
    const image = document.createElement('span');
    image.className = 'postcard';
    const text = document.createElement('span');
    text.className = 'place';
    const n = document.createElement('em');
    n.textContent = 'STAGE ' + v.number;
    image.append(n);
    const name = document.createElement('b'),
      tag = document.createElement('strong'),
      tip = document.createElement('small');
    name.textContent = v.name;
    tag.textContent = v.tag;
    tip.textContent = v.tip;
    text.append(name, tag, tip);
    b.append(image, text);
    b.onclick = () => select(v);
    $('#venueCards').append(b);
    return b;
  });
  function select(v) {
    draft = v;
    cards.forEach((b, i) => b.setAttribute('aria-pressed', String(venueList[i] === v)));
    onSound();
  }
  $('#closeVenues').onclick = () => picker.close();
  picker.onclick = (e) => {
    if (e.target === picker) picker.close();
  };
  $('#confirmVenue').onclick = () => {
    picker.close();
    onSound();
    onConfirm(draft);
  };
  picker.onkeydown = (e) => {
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.code];
    if (offset || /^Digit[123]$/.test(e.code)) {
      e.preventDefault();
      const index = offset
        ? (venueList.indexOf(draft) + offset + cards.length) % cards.length
        : Number(e.code.at(-1)) - 1;
      select(venueList[index]);
      cards[index].focus();
    }
  };
  return (id) => {
    if (picker.open) return;
    select(venueFor(id));
    picker.showModal();
    picker.scrollTop = 0;
    cards[venueList.indexOf(draft)].focus({ preventScroll: true });
  };
}
