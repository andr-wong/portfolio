import { clamp, make, type Stage } from './stage';

// Once printed, the receipt becomes simulated paper: a Verlet strip hanging
// from the slot. Paper is stiff in its own plane, so sideways it only swings as
// a whole; out of plane (towards and away from you) it bends, curls and billows.
const TAP_MS = 250, TAP_PX = 8;
const DT = 1 / 180; // fixed step, so 60Hz and 120Hz screens feel identical
const GRAVITY = 2200;
const MAX_FEED = 120;

interface Point { y: number; z: number; py: number; pz: number }
interface Drag { gi: number; x0: number; y0: number; x: number; y: number; vx: number; vy: number; at: number; baseY: number; t0: number }

export function startPaper({ $, on, after, frames, toast, reduce }: Stage) {
  if (reduce) return () => {};
  const SLICES = matchMedia('(pointer: coarse)').matches ? 16 : 26; // fewer layers for phones to composite
  const hang = $('.hang'), tilt = $('#tilt'), feed = $('#feed'), paper = $('#paper'), stamp = $('#stamp'), meter = $('#gust'), till = $('#till');
  let cloth: HTMLElement | null = null;
  let slices: HTMLElement[] = [], shades: HTMLElement[] = [], pts: Point[] = [];
  let h = 0, torn = false, fade = 1, angle = 0, spin = 0, feedY = 0, clock = 0, gust = 0;
  let drag: Drag | null = null, lastFrame = 0, owed = 0, lastScroll = scrollY, pending = 0;

  function teardown() {
    cloth?.remove();
    cloth = null;
    drag = null;
    hang.classList.remove('grabbing');
    feed.style.opacity = '';
  }

  function build() {
    teardown();
    const height = paper.offsetHeight;
    h = height / SLICES;
    cloth = make('div', 'cloth');
    cloth.setAttribute('aria-hidden', 'true'); // the printed receipt underneath stays readable
    cloth.style.cssText = `left:${tilt.offsetLeft + feed.offsetLeft}px;top:${tilt.offsetTop + feed.offsetTop}px;width:${feed.offsetWidth}px;height:${height}px`;
    slices = []; shades = [];
    for (let i = 0; i < SLICES; i++) {
      const slice = make('div', 'slice'), copy = paper.cloneNode(true) as HTMLElement, shade = make('i');
      copy.removeAttribute('id');
      copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      copy.style.cssText = `position:absolute;left:0;right:0;top:${-i * h}px;bottom:auto;transform:none;height:${height}px`;
      slice.style.height = `${h + 2}px`;
      slice.append(copy, shade);
      cloth.append(slice);
      slices.push(slice); shades.push(shade);
    }
    hang.append(cloth);
    pts = Array.from({ length: SLICES + 1 }, (_, i) => ({ y: i * h, z: 0, py: i * h, pz: 0 }));
    angle = -1.2; spin = 0; feedY = 0; torn = false; fade = 1;
    feed.style.opacity = '0';
    render();
  }

  // Hand over from the printed DOM to the simulation once the stamp has landed.
  const watcher = new MutationObserver(() => {
    window.clearTimeout(pending);
    if (stamp.classList.contains('on')) pending = after(950, build);
  });
  watcher.observe(stamp, { attributes: true, attributeFilter: ['class'] });

  on($('#reprint'), 'click', () => { window.clearTimeout(pending); teardown(); });
  let width = innerWidth;
  on(window, 'resize', () => {
    if (innerWidth === width) return; // phones fire this when the URL bar hides
    width = innerWidth;
    if (!cloth || torn) return;
    feed.style.height = `${paper.offsetHeight}px`;
    paper.style.setProperty('--fed', `${paper.offsetHeight}px`);
    build();
  });

  on<PointerEvent>(hang, 'pointerdown', (e) => {
    if (!cloth || torn || !(e.target as Element).closest('.cloth')) return;
    const gi = clamp(Math.round((e.clientY - cloth.getBoundingClientRect().top) / h), 2, SLICES);
    drag = { gi, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, vx: 0, vy: 0, at: performance.now(), baseY: pts[gi].y, t0: performance.now() };
    if (e.isTrusted) hang.setPointerCapture(e.pointerId);
    hang.classList.add('grabbing');
  });
  on<PointerEvent>(hang, 'pointermove', (e) => {
    if (!drag) return;
    const now = performance.now(), dt = Math.max(8, now - drag.at) / 1000;
    drag = { ...drag, x: e.clientX, y: e.clientY, at: now, vx: drag.vx * .5 + (e.clientX - drag.x) / dt * .5, vy: drag.vy * .5 + (e.clientY - drag.y) / dt * .5 };
    if (feedY >= MAX_FEED - 2) letGo(true);
  });
  on(hang, 'pointerup', () => { if (drag) poke(drag); letGo(false); });
  on($('#tear'), 'click', () => { if (cloth && !torn) tear(); });
  on(hang, 'pointercancel', () => letGo(false));

  function letGo(ripped: boolean) {
    if (!drag) return;
    const d = drag;
    drag = null;
    hang.classList.remove('grabbing');
    spin -= clamp(d.vx, -3000, 3000) * .012; // clockwise is negative x at the bottom edge
    const p = pts[d.gi];
    p.py = p.y - clamp(d.vy, -4000, 4000) * DT;
    if (ripped || (feedY > 70 && d.vy > 900)) tear();
  }

  // A tap knocks the paper back where you touched it and off to the far side.
  function poke(d: Drag) {
    if (performance.now() - d.t0 > TAP_MS || Math.hypot(d.x - d.x0, d.y - d.y0) > TAP_PX) return;
    pts.forEach((p, i) => { if (i) p.pz += 9 * Math.exp(-(((i - d.gi) / (SLICES / 5)) ** 2)); });
    const r = till.getBoundingClientRect();
    spin += (d.x - (r.left + r.width / 2)) / r.width * 70;
  }

  function tear() {
    torn = true;
    navigator.vibrate?.(25);
    spin += (Math.random() - .5) * 20;
    toast('1 × RECEIPT ...... TORN OFF');
    after(1300, () => $('#reprint').click());
  }

  function link(i: number, j: number, rest: number, stiffness: number) {
    const a = pts[i], b = pts[j], dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dy, dz) || 1;
    const diff = (d - rest) / d * stiffness;
    const aFixed = i === 0 && !torn, bFixed = drag?.gi === j;
    const wa = aFixed ? 0 : bFixed ? 1 : .5, wb = bFixed ? 0 : aFixed ? 1 : .5;
    a.y += dy * diff * wa; a.z += dz * diff * wa;
    b.y -= dy * diff * wb; b.z -= dz * diff * wb;
  }

  function substep(wind: number) {
    clock += DT;
    for (let i = 0; i <= SLICES; i++) {
      const p = pts[i], k = i / SLICES, vy = (p.y - p.py) * .985, vz = (p.z - p.pz) * .94; // lots of air drag face-on
      const push = 60 * k * k + wind * 170 * k + Math.sin(clock * 11 - i * .55) * Math.abs(wind) * 55 * k;
      p.py = p.y; p.pz = p.z;
      p.y += vy + GRAVITY * DT * DT;
      p.z += vz + push * DT * DT;
    }
    if (drag) {
      const p = pts[drag.gi], taut = drag.gi * h;
      const want = Math.max(taut * .25, drag.baseY + drag.y - drag.y0); // can push it up, not through the till
      feedY = clamp(want - taut, 0, MAX_FEED);                          // pulled past taut, the till feeds paper
      p.y = p.py = Math.min(want, taut + feedY);
      if (want < taut - 2) p.z += 1.2;                                  // pushed up, it buckles towards you
    } else if (!torn) feedY *= .9;
    if (!torn) pts[0] = { y: feedY, z: 0, py: feedY, pz: 0 };

    for (let pass = 0; pass < 10; pass++) {
      for (let i = 0; i < SLICES; i++) link(i, i + 1, h, 1);
      for (let i = 0; i < SLICES - 1; i++) { // paper resists folding sharply
        const a = pts[i], b = pts[i + 2], rest = 2 * h * .985;
        if (Math.hypot(b.y - a.y, b.z - a.z) < rest) link(i, i + 2, rest, .35);
      }
    }
    for (let i = 1; i <= SLICES; i++) {
      const p = pts[i], reach = i * h * .6;
      if (!torn) p.y = Math.max(p.y, pts[0].y + 2);
      p.z = clamp(p.z, -reach, reach);
    }

    const target = drag ? clamp(Math.atan2(drag.x - drag.x0, drag.gi * h + 80) * -57.3, -22, 22) : -1.2;
    spin += (-(drag ? 90 : 34) * (angle - target) - (drag ? 12 : 2.4) * spin) * DT;
    angle += spin * DT;
  }

  function render() {
    if (!cloth) return;
    const lean = slices.map((_, i) => Math.atan2(pts[i + 1].z - pts[i].z, pts[i + 1].y - pts[i].y));
    // Light from above: tipped towards you catches it, tipped away falls into shade.
    const light = (g: number) => g > 0 ? `rgba(255,255,255,${clamp(g * .45, 0, .22).toFixed(3)})` : `rgba(30,20,5,${clamp(-g * .6, 0, .38).toFixed(3)})`;
    slices.forEach((slice, i) => {
      const top = (lean[Math.max(0, i - 1)] + lean[i]) / 2, bottom = (lean[i] + lean[Math.min(SLICES - 1, i + 1)]) / 2;
      slice.style.transform = `translate3d(0,${pts[i].y.toFixed(2)}px,${pts[i].z.toFixed(2)}px) rotateX(${lean[i].toFixed(4)}rad)`;
      shades[i].style.background = `linear-gradient(${light(top)},${light(bottom)})`;
    });
    cloth.style.transform = `rotateZ(${angle.toFixed(3)}deg)`;
    cloth.style.opacity = String(fade);
  }

  frames(till, (t) => {
    const dt = clamp((t - lastFrame) / 1000, 0, .05);
    lastFrame = t;
    // Scroll speed as px per 60Hz frame, whatever the real refresh rate is.
    const speed = dt ? clamp((scrollY - lastScroll) / dt / 60, -120, 120) : 0;
    lastScroll = scrollY;
    gust += (Math.abs(speed) - gust) * Math.min(1, dt * 6);
    meter.style.setProperty('--g', String(clamp(gust / 40, 0, 1)));
    meter.classList.toggle('on', gust > 4);
    if (!cloth) return;
    for (owed += dt; owed >= DT; owed -= DT) substep(clamp(speed, -80, 80) / 3);
    if (torn) fade = Math.max(0, fade - dt * 1.2);
    render();
  });

  return () => { watcher.disconnect(); teardown(); };
}
