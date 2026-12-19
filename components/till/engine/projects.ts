import { clamp, fitCanvas, make, type Stage } from './stage';

type XY = [number, number];

// Mapster: pins bobbing on a street grid.
export function startMap({ $, frames, accent }: Stage) {
  const cv = $<HTMLCanvasElement>('#pmap');
  const pins = Array.from({ length: 14 }, () => [Math.random(), .15 + Math.random() * .75, Math.random() * 4000]);
  frames(cv, (t) => {
    const fit = fitCanvas(cv);
    if (!fit) return;
    const [m, W, H] = fit, acc = accent();
    m.fillStyle = '#e9e4d8'; m.fillRect(0, 0, W, H);
    m.strokeStyle = '#d6cfbf'; m.lineWidth = 2;
    for (let i = -20; i < 50; i++) { m.beginPath(); m.moveTo(i * 44, 0); m.lineTo(i * 44 + H * .5, H); m.stroke(); }
    for (let i = 0; i < 30; i++) { m.beginPath(); m.moveTo(0, i * 50); m.lineTo(W, i * 50 - 60); m.stroke(); }
    m.strokeStyle = '#1c1b19'; m.lineWidth = 7;
    m.beginPath(); m.moveTo(-10, H * .7); m.bezierCurveTo(W * .3, H * .5, W * .6, H * .95, W + 10, H * .55); m.stroke();
    for (const [px, py, phase] of pins) {
      const x = px * W, y = py * H, bob = Math.max(0, Math.sin(((t + phase) % 4000) / 4000 * Math.PI * 2)) * 6;
      m.fillStyle = 'rgba(0,0,0,.18)'; m.beginPath(); m.ellipse(x, y, 9, 3, 0, 0, 7); m.fill();
      m.fillStyle = acc; m.beginPath(); m.arc(x, y - 20 - bob, 10, 0, 7); m.fill();
      m.fillStyle = '#1c1b19'; m.fillRect(x - 2, y - 12 - bob, 4, 12);
    }
  });
}

const CHURCH: XY = [.84, .5];
const DRIVERS: XY[] = [[.12, .2], [.1, .78], [.42, .12]];
const RIDERS: { p: XY; priority: boolean; driver: number }[] = [ // in pick-up order
  { p: [.3, .42], priority: true, driver: 0 }, { p: [.55, .8], priority: true, driver: 1 }, { p: [.2, .3], priority: false, driver: 0 },
  { p: [.25, .62], priority: false, driver: 1 }, { p: [.6, .3], priority: false, driver: 2 }, { p: [.45, .55], priority: false, driver: 2 },
];

// HCF: priority passengers get a driver first, then the rest by total distance.
export function startRouter({ $, root, frames, accent, reduce }: Stage) {
  const cv = $<HTMLCanvasElement>('#proute'), STEP = 1700, font = getComputedStyle(root).fontFamily;
  const lerp = (a: XY, b: XY, k: number): XY => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  let start = -1;
  frames(cv, (t) => {
    const fit = fitCanvas(cv);
    if (!fit) return;
    if (start < 0) start = t;
    const [m, W, H] = fit, colours = [accent(), '#e8c547', '#dcd7ce'];
    const at = (q: XY): XY => [q[0] * W, q[1] * H];
    const now = reduce ? RIDERS.length * STEP : (t - start) % (RIDERS.length * STEP + 2500);
    const step = Math.floor(now / STEP), k = (now % STEP) / STEP;
    const dot = (p: XY, r: number, stroke = false) => { m.beginPath(); m.arc(...at(p), Math.max(0, r), 0, 7); if (stroke) m.stroke(); else m.fill(); };

    m.fillStyle = '#181715'; m.fillRect(0, 0, W, H);
    m.fillStyle = '#2a2824';
    for (let x = 30; x < W; x += 44) for (let y = 30; y < H; y += 44) m.fillRect(x, y, 3, 3);

    RIDERS.slice(0, step + 1).forEach(({ p, driver }, n) => {
      const d = DRIVERS[driver], kk = n < step ? 1 : k;
      m.strokeStyle = colours[driver];
      if (n === step && kk < .45) { // the driver searching outwards
        m.globalAlpha = .5 * (1 - kk / .45); m.lineWidth = 2;
        dot(d, Math.hypot((p[0] - d[0]) * W, (p[1] - d[1]) * H) * Math.min(1, kk / .4), true);
        m.globalAlpha = 1;
      }
      const drive = clamp((kk - .4) / .6, 0, 1);
      if (!drive) return;
      m.lineWidth = 4; m.setLineDash([14, 9]); m.lineDashOffset = -t / 30;
      m.beginPath(); m.moveTo(...at(d)); m.lineTo(...at(lerp(d, p, Math.min(1, drive * 2))));
      if (drive > .5) m.lineTo(...at(lerp(p, CHURCH, (drive - .5) * 2)));
      m.stroke(); m.setLineDash([]);
    });
    RIDERS.forEach(({ p, priority, driver }, n) => {
      m.fillStyle = n < step || (n === step && k > .4) ? colours[driver] : '#57524a';
      dot(p, 9);
      if (priority) { m.strokeStyle = '#ff5a5a'; m.lineWidth = 3; dot(p, 16, true); }
    });
    DRIVERS.forEach((d, i) => { const [x, y] = at(d); m.fillStyle = colours[i]; m.fillRect(x - 11, y - 11, 22, 22); });
    const [x, y] = at(CHURCH);
    m.fillStyle = '#efebe4'; m.beginPath(); m.moveTo(x, y - 18);
    for (const [dx, dy] of [[16, 0], [12, 0], [12, 16], [-12, 16], [-12, 0], [-16, 0]]) m.lineTo(x + dx, y + dy);
    m.closePath(); m.fill();
    m.font = `700 22px ${font}`;
    m.fillText(step < 2 ? '1 · priority passengers first' : step < RIDERS.length ? '2 · the rest, by total distance' : '✓ everyone has a lift', 24, H - 26);
  });
}

// Mapster reading a (made-up) poster into an event.
const EVENT: [string, string][] = [['title', '"Jazz on the Lawn"'], ['when', '"Sat 19:00"'], ['where', '"Elder Park"'], ['price', '0']];
export function startVision({ $, wait, whenSeen, reduce }: Stage) {
  const box = $('#vision');
  const runs: [string, string][] = [['', '{\n'], ...EVENT.flatMap(([key, value], i): [string, string][] => [['k2', `  "${key}"`], ['', ': '], ['s2', value], ['', i < EVENT.length - 1 ? ',\n' : '\n']]), ['', '}']];
  const length = runs.reduce((n, [, text]) => n + text.length, 0);
  const render = (chars: number) => {
    let left = chars;
    const out = runs.map(([cls, text]) => { const el = make('span', cls, text.slice(0, Math.max(0, left))); left -= text.length; return el; });
    box.replaceChildren(make('span', 'dimmed', '// vision → event\n'), ...out);
  };
  render(length);
  if (!reduce) whenSeen(box, .2, async () => {
    while (true) {
      render(0);
      await wait(1200);
      for (let i = 1; i <= length; i++) { render(i); await wait(28); }
      await wait(3200);
    }
  });
}

const SCAN = ['SCAN COUNT', 'most lines ..... variance   low', 'coffee mach. ... variance  HIGH', '  → scanned under the wrong code', '  → stock found, variance cleared ✓'];
export function startScan({ $, wait, whenSeen, reduce }: Stage) {
  const box = $('#scan');
  const render = (n: number) => box.replaceChildren(...SCAN.slice(0, n).map((line, i) => make('span', i === 2 || i === 3 ? 'bad' : '', `${line}\n`)), n < SCAN.length ? '▌' : '');
  render(SCAN.length);
  if (!reduce) whenSeen(box, .4, async () => {
    while (true) {
      for (let n = 0; n <= SCAN.length; n++) { render(n); await wait(650); }
      await wait(4000);
    }
  });
}

const TASKS = ['Chairs out', 'Projector + slides', 'Bins out', 'Welcome table', 'Sound check'];
const TICKED = [0, 1, 3];

// Sunday Setup Checklist: two phones showing the same ticks.
export function startChecklist({ $ }: Stage) {
  const phones = [0, 1].map(() => {
    const phone = make('div', 'ph'), top = make('div', 'top');
    top.append(make('span', '', 'SUNDAY SETUP'), make('b', '', '● LIVE'));
    const items = TASKS.map((task, i) => {
      const item = make('div', TICKED.includes(i) ? 'it on' : 'it');
      item.append(make('i', 'bx'), make('span', '', task));
      return item;
    });
    phone.append(top, ...items);
    return phone;
  });
  $('#miniSst').replaceChildren(...phones);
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
