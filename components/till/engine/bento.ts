import { clamp, fitCanvas, make, type Stage } from './stage';

// Before/after: drag it, and it sweeps once on its own to show that you can.
export function startSlider({ $, on, wait, whenSeen, tween, reduce }: Stage) {
  const ba = $('#ba');
  let dragging = false, touched = false;
  const set = (pct: number) => ba.style.setProperty('--cut', `${clamp(pct, 0, 100)}%`);
  const follow = (e: PointerEvent) => { const r = ba.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
  on<PointerEvent>(ba, 'pointerdown', (e) => { dragging = touched = true; if (e.isTrusted) ba.setPointerCapture(e.pointerId); follow(e); });
  on<PointerEvent>(ba, 'pointermove', (e) => { if (dragging) follow(e); });
  for (const type of ['pointerup', 'pointercancel']) on(ba, type, () => { dragging = false; });
  set(62);
  if (!reduce) whenSeen(ba, .5, async () => {
    await wait(700);
    tween(2600, (k) => { if (!touched) set(62 - Math.sin(k * Math.PI) * 52 - Math.max(0, k - .5) * 28); });
  });
}

export function startWords({ $, every, reduce }: Stage) {
  const words: [string, number, number, number][] = [
    ['WhatsApp head count', 8, 6, 19], ['a fixed Excel form', 54, 24, 15], ['laminated checklist', 10, 46, 17], ['weekly driver matching', 36, 66, 19],
    ['receipts emailed around', 16, 84, 15], ['six event websites', 58, 90, 13], ['a $150/month app', 8, 26, 15],
  ];
  const els = words.map(([text, x, y, size]) => {
    const el = make('span', '', text);
    el.style.cssText = `left:${x}%;top:${y}%;font-size:${size}px`;
    return el;
  });
  $('#floaty').replaceChildren(...els);
  let i = 0;
  const cycle = () => { els.forEach((e) => e.classList.remove('on')); [0, 2, 4].forEach((o) => els[(i + o) % els.length].classList.add('on')); i++; };
  cycle();
  if (!reduce) every(2600, cycle);
}

// 29 tally strokes scribble in, then collapse into the number.
export function startTally({ $, wait, whenSeen, tween, reduce }: Stage) {
  const marks = $('#marks'), num = $('#tnum'), TOTAL = 29;
  const strokes = Array.from({ length: TOTAL }, (_, i) => {
    const x0 = Math.floor(i / 5) * 44, k = i % 5, x = x0 + k * 8 + Math.random() * 2 - 1;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', k < 4 ? `M${x} ${6 + Math.random() * 3} L${x + Math.random() * 3 - 1.5} ${38 + Math.random() * 3}` : `M${x0 - 5} 32 L${x0 + 30} 12`);
    return p;
  });
  $<SVGElement>('#marksvg').replaceChildren(...strokes);
  num.textContent = String(TOTAL);
  if (reduce) { strokes.forEach((p) => p.classList.add('on')); marks.classList.add('done'); return; }
  whenSeen($('#tally'), .5, async () => {
    while (true) {
      marks.classList.remove('done');
      strokes.forEach((p) => p.classList.remove('on'));
      for (const p of strokes) { p.classList.add('on'); await wait(80); }
      await wait(400);
      marks.classList.add('done');
      tween(900, (k) => { num.textContent = String(Math.round(TOTAL * (1 - (1 - k) ** 4))); });
      await wait(5200);
    }
  });
}

// [css class, text] runs per line. k keyword, f function, s string, o operator, c comment.
const CODE: [string, string][][] = [
  [['c', '// a receipt photo becomes a claim']],
  [['k', 'let'], ['', ' r = '], ['k', 'await'], ['', ' '], ['f', 'read'], ['', '(photo, '], ['s', '"cheap"'], ['', ')']],
  [['k', 'if'], ['', ' (!r.confident) r = '], ['k', 'await'], ['', ' '], ['f', 'read'], ['', '(photo, '], ['s', '"strong"'], ['', ')']],
  [['k', 'if'], ['', ' ('], ['f', 'round'], ['', '(r.total '], ['o', '/ 11'], ['', ') '], ['o', '!=='], ['', ' r.gst) '], ['f', 'flag'], ['', '('], ['s', '"GST"'], ['', ')']],
  [['k', 'await'], ['', ' '], ['f', 'fillExcelForm'], ['', '(r, dept)']],
  [['c', '// ~20 minutes by hand → one photo']],
];

export function startCode({ $, wait, whenSeen, reduce }: Stage) {
  const box = $('#code');
  const render = (line: number, chars: number) => {
    const out: Node[] = [];
    CODE.slice(0, line + 1).forEach((runs, i) => {
      let left = i < line ? Infinity : chars;
      out.push(make('span', 'n', String(i + 1)));
      for (const [cls, text] of runs) { if (left <= 0) break; out.push(make('span', cls, text.slice(0, left))); left -= text.length; }
      if (i === line) out.push(make('span', 'caret'));
      out.push(document.createTextNode('\n'));
    });
    box.replaceChildren(...out);
  };
  render(CODE.length - 1, Infinity);
  if (!reduce) whenSeen(box, .2, async () => {
    while (true) {
      for (let line = 0; line < CODE.length; line++) {
        const length = CODE[line].reduce((n, [, text]) => n + text.length, 0);
        for (let c = 1; c <= length; c++) { render(line, c); await wait(32 + Math.random() * 40); }
        await wait(260);
      }
      await wait(3500);
    }
  });
}

const TASKS = ['Chairs out', 'Projector + slides', 'Bins out', 'Welcome table', 'Sound check'];
function buildPhone(el: HTMLElement): HTMLElement[] {
  const top = make('div', 'top'), items = TASKS.map((task) => { const it = make('div', 'it'); it.append(make('i', 'bx'), make('span', '', task)); return it; });
  top.append(make('span', '', 'SUNDAY SETUP'), make('b', '', '● LIVE'));
  el.replaceChildren(top, ...items);
  return items;
}

// A tick on one phone lands on the other about a second later.
export function startPhones({ $, wait, after, whenSeen, reduce }: Stage) {
  const a = buildPhone($('#phA')), b = buildPhone($('#phB')), zip = $('#zip'), reset = $('#reset');
  const minis = [make('div', 'ph'), make('div', 'ph')];
  $('#miniSst').replaceChildren(...minis);
  minis.map(buildPhone).forEach((items) => [0, 1, 3].forEach((i) => items[i].classList.add('on')));
  if (reduce) { [...a, ...b].forEach((x) => x.classList.add('on')); return; }
  const tick = (el: HTMLElement) => { el.classList.add('on', 'tap'); after(400, () => el.classList.remove('tap')); };
  whenSeen($('#sync'), .4, async () => {
    while (true) {
      for (let i = 0; i < TASKS.length; i++) {
        const [from, to] = i % 2 ? [b, a] : [a, b];
        tick(from[i]);
        zip.style.animationDirection = i % 2 ? 'reverse' : 'normal';
        zip.classList.remove('go'); void zip.offsetWidth; zip.classList.add('go');
        await wait(850);
        tick(to[i]);
        await wait(900);
      }
      await wait(1600);
      reset.classList.add('flash');
      [...a, ...b].forEach((x) => x.classList.remove('on'));
      await wait(900);
      reset.classList.remove('flash');
      await wait(700);
    }
  });
}

export function startTrip({ $, wait, whenSeen, reduce }: Stage) {
  const DAYS = 53, count = $('#dayn'), cells = Array.from({ length: DAYS }, () => make('i', 'on'));
  $('#days').replaceChildren(...cells);
  count.textContent = String(DAYS);
  if (!reduce) whenSeen($('#trip'), .4, async () => {
    while (true) {
      cells.forEach((c) => { c.className = ''; });
      for (let d = 0; d < DAYS; d++) {
        if (d) cells[d - 1].className = 'on';
        cells[d].className = 'now';
        count.textContent = String(d + 1);
        await wait(75);
      }
      await wait(3000);
    }
  });
}

// Decorative: random pentatonic notes, not the model's output.
export function startPiano({ $, frames, root, accent }: Stage) {
  const cv = $<HTMLCanvasElement>('#roll'), ROWS = 24;
  let notes = Array.from({ length: 14 }, (_, i) => ({ x: i * 60, row: [0, 3, 5, 7, 10][i * 3 % 5] + (i % 2) * 12, len: 40 + i * 37 % 90 })), spawned = 0, last = 0;
  frames(cv, (t) => {
    const fit = fitCanvas(cv);
    if (!fit) return;
    const [m, W, H] = fit, rowH = H / ROWS, acc = accent(), rgb = getComputedStyle(root).getPropertyValue('--acc-rgb');
    const dt = Math.min(50, t - last); last = t;
    m.fillStyle = '#1b1a18'; m.fillRect(0, 0, W, H);
    m.fillStyle = '#151413';
    for (let r = 0; r < ROWS; r++) if ([1, 3, 6, 8, 10].includes(r % 12)) m.fillRect(0, r * rowH, W, rowH);
    if (t - spawned > 140) {
      spawned = t;
      const row = [0, 3, 5, 7, 10][Math.floor(Math.random() * 5)] + (Math.random() < .5 ? 0 : 12);
      notes.push({ x: W, row, len: 30 + Math.random() * 120 });
      if (Math.random() < .4) notes.push({ x: W, row: (row + 7) % ROWS, len: 40 + Math.random() * 90 });
    }
    notes = notes.map((n) => ({ ...n, x: n.x - dt * .12 })).filter((n) => n.x + n.len > 0);
    for (const n of notes) {
      m.fillStyle = n.x < W * .25 && n.x + n.len > W * .25 ? acc : `rgba(${rgb},.45)`;
      m.fillRect(n.x, H - (n.row + 1) * rowH + 2, n.len, rowH - 4);
    }
    m.fillStyle = 'rgba(239,235,228,.35)'; m.fillRect(W * .25, 0, 2, H);
  });
}

const CHANGES = [
  ['NEW', 'Up to 6 people can count the same service together'], ['NEW', "Visitors you're not sure about go on a pending list"], ['NEW', 'Search past attendance to spot returning visitors'],
  ['NEW', 'Pastors see average headcount by week, month and year'], ['NEW', 'Events can be scheduled apart from Sunday services'], ['FIX', 'A check now flags typos and unusual numbers'],
  ['NEW', 'Admins can preview the app as a Receptionist or Viewer'], ['NEW', 'Seasonal and event themes, church-wide'], ['FIX', "Last week's reports lock themselves every week"],
];
export function startChangelog({ $ }: Stage) {
  const list = (copy: boolean) => CHANGES.map(([kind, text]) => {
    const li = make('li'); li.append(make('span', '', kind), text);
    if (copy) li.setAttribute('aria-hidden', 'true'); // second copy only exists to loop the scroll
    return li;
  });
  $('#log').replaceChildren(...list(false), ...list(true));
}

const DIFF: [string, string][] = [
  ['', '  -- members can edit their own claims'], ['m', '- create policy edit_own on claims for update'], ['m', '-   using (owner = auth.uid());'],
  ['p', '+ create policy edit_own_unsent on claims for update'], ['p', '+   using (owner = auth.uid()'], ['p', "+     and status in ('unfinished', 'downloaded'));"],
];
export function startDiff({ $, $$, wait, whenSeen, reduce }: Stage) {
  $$('#diff .l').forEach((n) => n.remove());
  const els = DIFF.map(([cls, text]) => make('div', `l ${cls}`, text));
  $('#diff').append(...els);
  whenSeen($('#sec'), .4, async () => {
    if (reduce) { els.forEach((e) => e.classList.add('on')); return; }
    while (true) {
      els.forEach((e) => e.classList.remove('on'));
      await wait(300);
      for (const e of els) { e.classList.add('on'); await wait(420); }
      await wait(5000);
    }
  });
}
