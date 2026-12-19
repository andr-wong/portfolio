import { clamp, make, type Stage } from './stage';

export function startReveals({ root, $, $$, on, whenSeen }: Stage) {
  $$('.rv:not(.in)').forEach((el) => whenSeen(el, .12, () => el.classList.add('in')));
  const nav = $('#nav'), solid = () => nav.classList.toggle('solid', scrollY > 40);
  on(window, 'scroll', solid, { passive: true });
  solid();
  on<PointerEvent>(root, 'pointermove', (e) => {
    const card = (e.target as Element).closest<HTMLElement>('.card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
}

const SECTIONS = [['profile', 'RECEIPTS'], ['projects', 'RETIRED'], ['stack', 'STACK'], ['shifts', 'DAY JOBS'], ['journey', 'LEDGER'], ['talk', 'CLAIM']];

// Scroll-driven: the timeline fill, and the receipt printing down the right edge.
export function startScrollProgress({ $, $$, on }: Stage) {
  const tl = $('#tl'), fill = $('#fill'), years = $$('.yr'), roll = $('#rollbar'), strip = $('#paper2');
  const line = (a: string, b: string, cls = '') => { const el = make('div', cls); el.append(make('span', '', a), make('span', '', b)); return el; };
  const items = SECTIONS.map(([, name], i) => line(`0${i + 1} ${name}`, '✓')), total = line('TOTAL', '0%', 'tot');
  strip.replaceChildren(line('AW', 'READ', 'on'), make('hr'), ...items, make('hr'), total);
  const update = () => {
    const r = tl.getBoundingClientRect(), mid = innerHeight * .55;
    fill.style.setProperty('--p', `${clamp(mid - r.top, 0, r.height)}px`);
    years.forEach((y) => y.classList.toggle('lit', y.getBoundingClientRect().top < mid));
    const k = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), 0, 1);
    roll.style.setProperty('--rp', String(Math.round(strip.offsetHeight * Math.max(.12, k))));
    SECTIONS.forEach(([id], i) => items[i].classList.toggle('on', $(`#${id}`).getBoundingClientRect().top < innerHeight * .5));
    (total.lastChild as HTMLElement).textContent = `${Math.round(k * 100)}%`;
  };
  on(window, 'scroll', update, { passive: true });
  on(window, 'resize', update);
  update();
}

// Looping CSS animations (map pin, feed roll, carets) pause while their card is off screen.
export function startPausing({ $$, watch }: Stage) {
  $$('.v7 header.hero, .v7 section, .v7 .card, .v7 .proj').forEach((el) => {
    watch(el, (visible) => { el.toggleAttribute('data-off', !visible); });
  });
}

// Phones: the section links, plus the mode switch that would otherwise float over the page.
export function startMenu({ root, $, $$, on }: Stage) {
  const button = $('#menuBtn'), behind = [$('main'), $('.foot5')];
  const isOpen = () => root.dataset.menu === 'open';
  const set = (open: boolean) => {
    root.dataset.menu = open ? 'open' : 'closed';
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Close' : 'Menu';
    behind.forEach((el) => { el.inert = open; });
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };
  on(button, 'click', () => set(!isOpen()));
  $$('#menu a, #menu button, .logo').forEach((el) => on(el, 'click', () => set(false)));
  on($('#menu'), 'click', (e) => { if (e.target === e.currentTarget) set(false); });
  on<KeyboardEvent>(window, 'keydown', (e) => { if (e.key === 'Escape' && isOpen()) { set(false); button.focus(); } });
  on(matchMedia('(min-width: 901px)'), 'change', () => set(false));
  return () => set(false);
}

// "By hand" redraws the whole page as paper and pen.
export function startModes({ root, $, $$, on, after, toast }: Stage) {
  const flash = $('#mflash');
  const setHand = (hand: boolean) => {
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    after(280, () => { root.dataset.by = hand ? 'hand' : 'app'; });
    $('#byHand').classList.toggle('on', hand);
    $('#byApp').classList.toggle('on', !hand);
    toast(hand ? 'Now doing it all by hand. Slower, isn’t it?' : 'Back to the app.');
  };
  on($('#byHand'), 'click', () => setHand(true));
  on($('#byApp'), 'click', () => setHand(false));
  $$('#sw button').forEach((swatch, _, all) => on(swatch, 'click', () => {
    root.dataset.acc = swatch.dataset.a;
    all.forEach((s) => s.classList.toggle('on', s === swatch));
  }));
  return setHand;
}

// In "by hand" mode the pen leaves ink that fades.
export function startInk({ root, $, on, reduce }: Stage) {
  if (reduce) return;
  const cv = $<HTMLCanvasElement>('#ink'), m = cv.getContext('2d'), LIFE = 700;
  if (!m) return;
  let pts: { x: number; y: number; t: number }[] = [], drawing = false;
  const size = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; m.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); };
  size();
  on(window, 'resize', size);
  const draw = (t: number) => {
    m.clearRect(0, 0, innerWidth, innerHeight);
    pts = pts.filter((p) => t - p.t < LIFE);
    m.lineCap = 'round';
    pts.slice(1).forEach((p, i) => {
      const a = clamp(1 - (t - p.t) / LIFE, 0, 1);
      m.strokeStyle = `rgba(35,32,26,${a * .8})`; m.lineWidth = 1 + a * 2.2;
      m.beginPath(); m.moveTo(pts[i].x, pts[i].y); m.lineTo(p.x, p.y); m.stroke();
    });
    drawing = pts.length > 0; // the loop ends itself once the ink has dried
    if (drawing) requestAnimationFrame(draw);
  };
  on<PointerEvent>(window, 'pointermove', (e) => {
    if (root.dataset.by !== 'hand') return;
    pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (!drawing) { drawing = true; requestAnimationFrame(draw); }
  });
}

export function startFooter({ root, $, whenSeen }: Stage) {
  whenSeen($('.foot5'), 0, () => {
    $('#fEl').textContent = String(document.getElementsByTagName('*').length);
    $('#fAn').textContent = String(document.getAnimations().length);
    $('#fCv').textContent = `${root.querySelectorAll('canvas').length} canvases`;
  });
}
