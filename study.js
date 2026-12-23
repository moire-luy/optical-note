'use strict';
const $ = (id) => document.getElementById(id);
const all = (s) => Array.from(document.querySelectorAll(s));
const context = (c) => c.getContext('2d');
const scale = 3,
  diameter = 256,
  side = diameter * scale,
  ratio = 32 / diameter;
const layer = document.createElement('canvas');
layer.width = layer.height = side;
const ctx = layer.getContext('2d', { willReadFrequently: true });
const records = [];
let lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ko';
let glyph = 'F',
  x = 0,
  y = 0,
  stage = 0,
  drag = null,
  layout,
  order = [],
  chosen,
  saved = false;
const labels = {
  box: ['외곽 기준', 'Box'],
  ink: ['무게중심', 'Ink'],
  eye: ['직접 맞춤', 'By eye'],
  tie: ['구분 안 됨', 'No preference'],
};
const tr = (ko, en) => (lang === 'ko' ? ko : en);
const label = (key) => tr(...labels[key]);
const fmt = (n) => (n > 0.005 ? '+' : '') + (Math.abs(n) < 0.005 ? 0 : n).toFixed(2);
const coords = (p) => 'x ' + fmt(p.x * ratio) + '  y ' + fmt(p.y * ratio) + ' px';
function translate() {
  document.documentElement.lang = lang;
  all('[data-en]').forEach((el) => {
    el.dataset.ko ||= el.textContent;
    el.textContent = tr(el.dataset.ko, el.dataset.en);
  });
  all('[data-aria]').forEach((el) => {
    el.dataset.ko ||= el.getAttribute('aria-label');
    el.setAttribute('aria-label', tr(el.dataset.ko, el.dataset.aria));
  });
  $('lang').textContent = tr('English', '한국어');
  $('lang').lang = tr('en', 'ko');
  $('home').href = 'https://moire-luy.github.io/' + tr('', '?lang=en');
  $('reason').placeholder = tr(
    '예) 오른쪽 아래가 비어 보임',
    'e.g. Too much space at bottom right',
  );
  render(false);
  showNotes();
}
function rasterize() {
  ctx.clearRect(0, 0, side, side);
  ctx.font = '670 ' + scale * 156 + 'px "Moire Sans","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#81d8d0';
  const m = ctx.measureText(glyph);
  const left = (side + m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  const base = (side + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  ctx.fillText(glyph, left, base);
}
function paint(target, position) {
  const c = context(target);
  c.clearRect(0, 0, target.width, target.height);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(
    layer,
    (position.x * target.width) / diameter,
    (position.y * target.height) / diameter,
    target.width,
    target.height,
  );
}
function sample(pos, large) {
  const view = document.createElement('canvas');
  view.width = view.height = large ? 360 : 96;
  view.setAttribute('aria-hidden', 'true');
  if (large) view.className = 'large';
  paint(view, pos);
  return view;
}
function move(px, py) {
  const clamp = (a) => Math.min(32, Math.max(-32, Math.round(a)));
  x = clamp(px);
  y = clamp(py);
  paint($('letter'), { x, y });
  $('response').textContent =
    x !== Math.round(px) || y !== Math.round(py) ? tr('더 옮길 수 없습니다', 'Limit reached') : '';
}
function restart() {
  drag = null;
  stage = 0;
  $('reason').value = '';
  saved = false;
  chosen = null;
  $('notes').hidden = true;
  rasterize();
  // Starting away from the geometric center avoids giving away that reference.
  const sign = () => (Math.random() < 0.5 ? -1 : 1);
  move(sign() * (12 + Math.random() * 9), sign() * (8 + Math.random() * 12));
  render(false);
}
function compare() {
  layout = Ink.compare(ctx.getImageData(0, 0, side, side), x, y, scale);
  if (!layout) {
    $('response').textContent = tr('글꼴을 불러오지 못했습니다.', 'Could not render the letter.');
    return;
  }
  order = ['box', 'eye', 'ink'];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  stage = 1;
  render(true);
}
function reveal(key) {
  chosen = key;
  stage = 2;
  render(true);
}
function render(focus) {
  $('step').textContent = stage + 1 + ' / 3';
  $('size').textContent =
    stage === 0 ? '256 px' : stage === 1 ? '32 px' : tr('확대 · 32 px', 'Zoom · 32 px');
  $('response').textContent = '';
  ['move', 'blind', 'result'].forEach((id, i) => ($(id).hidden = i !== stage));
  $('pad').hidden = stage !== 0;
  $('choices').hidden = stage === 0;
  $('notes').hidden = !records.length || stage === 1;
  $('choices').replaceChildren();
  if (stage > 0) {
    order.forEach((key, i) => {
      const btn = document.createElement('button');
      btn.className = 'choice';
      const code = 'ABC'[i];
      if (stage === 1) {
        btn.append(sample(layout[key], false), code);
        btn.onclick = () => reveal(key);
      } else {
        btn.disabled = true;
        btn.setAttribute('aria-pressed', key === chosen);
        btn.append(
          sample(layout[key], true),
          sample(layout[key], false),
          code + ' · ' + label(key),
        );
      }
      $('choices').append(btn);
    });
  }
  if (stage === 2) {
    $('summary').textContent =
      chosen === 'tie'
        ? tr('세 배지 비교', 'Too close to call')
        : chosen === 'eye'
          ? tr('직접 맞춘 배지를 골랐습니다', 'You picked your own placement')
          : chosen === 'ink'
            ? tr('무게중심으로 맞춘 배지를 골랐습니다', 'You chose the ink center')
            : tr('외곽 기준으로 맞춘 배지를 골랐습니다', 'You chose the box center');
    $('values').replaceChildren();
    for (const [i, key] of order.entries()) {
      const row = document.createElement('div'),
        title = document.createElement('span'),
        value = document.createElement('span');
      if (key === chosen) row.className = 'picked';
      title.textContent = 'ABC'[i] + ' · ' + label(key);
      value.textContent = coords(layout[key]);
      row.append(title, value);
      $('values').append(row);
    }
    const near = Object.keys(layout).filter(
      (k) =>
        chosen !== 'tie' &&
        k !== chosen &&
        Math.hypot(layout[k].x - layout[chosen].x, layout[k].y - layout[chosen].y) < 0.01,
    );
    if (near.length)
      $('summary').textContent = tr('위치가 같은 배지가 있습니다', 'Some badges have the same alignment');
    $('save').disabled = saved;
    $('reason').disabled = saved;
    $('save').textContent = saved ? tr('저장됨', 'Saved') : tr('기록 저장', 'Save note');
  }
  if (focus) {
    const target =
      stage === 0 ? $('letter') : stage === 1 ? $('choices').firstElementChild : $('summary');
    target.focus({ preventScroll: true });
    if (matchMedia('(max-width:790px)').matches) $('field').scrollIntoView({ block: 'start' });
  }
}
function showNotes() {
  $('log').replaceChildren();
  records.forEach((note) => {
    const li = document.createElement('li');
    li.textContent = [
      note.glyph,
      label(note.chosen),
      tr('직접 맞춘 위치 ', 'My offset ') + coords(note.referenceOffsets.eye),
      note.reason,
    ]
      .filter(Boolean)
      .join(' · ');
    $('log').append(li);
  });
}
function save() {
  if (saved || stage !== 2) return;
  records.push({
    time: new Date().toISOString(),
    glyph,
    canvasFont: ctx.font,
    referencePx: diameter,
    reviewPx: 32,
    referenceOffsets: layout,
    order,
    chosen,
    reason: $('reason').value.trim(),
  });
  saved = true;
  showNotes();
  render(false);
  $('notes').scrollIntoView({ block: 'nearest' });
}
$('download').onclick = () => {
  const blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'optical-notes.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
const directions = { Left: [-1, 0], Right: [1, 0], Up: [0, -1], Down: [0, 1] };
function nudge(dir) {
  const [dx, dy] = directions[dir];
  move(x + dx, y + dy);
}
$('letter').onkeydown = (e) => {
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    nudge(e.key.slice(5));
  }
};
$('letter').onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  $('letter').setPointerCapture(e.pointerId);
  drag = {
    id: e.pointerId,
    dx: e.clientX,
    dy: e.clientY,
    x,
    y,
    unit: diameter / $('letter').clientWidth,
  };
};
$('letter').onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  move(drag.x + (e.clientX - drag.dx) * drag.unit, drag.y + (e.clientY - drag.dy) * drag.unit);
};
$('letter').onlostpointercapture = () => (drag = null);
all('[data-dir]').forEach((b) => (b.onclick = () => nudge(b.dataset.dir)));
all('#chars button').forEach(
  (b) =>
    (b.onclick = () => {
      glyph = b.textContent;
      all('#chars button').forEach((btn) => btn.setAttribute('aria-pressed', btn === b));
      restart();
    }),
);
$('pick').onclick = compare;
$('tie').onclick = () => reveal('tie');
$('save').onclick = save;
$('again').onclick = () => {
  stage = 0;
  render(true);
};
$('retry').onclick = () => {
  restart();
  render(true);
};
$('lang').onclick = () => {
  lang = tr('en', 'ko');
  translate();
};
translate();
restart();
document.fonts.ready.then(() => {
  if (stage === 0) {
    rasterize();
    paint($('letter'), { x, y });
  }
});
