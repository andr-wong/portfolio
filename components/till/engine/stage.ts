// Everything the page's animations share: scoped lookups, plus timers,
// listeners, observers and frame loops that all stop together on dispose().
// The engine writes to the DOM directly rather than through React state
// because most of it changes every frame.
export interface Stage {
  root: HTMLElement;
  reduce: boolean;
  $: <T extends Element = HTMLElement>(selector: string) => T;
  $$: <T extends Element = HTMLElement>(selector: string) => T[];
  on: <E extends Event = Event>(target: EventTarget, type: string, fn: (e: E) => void, opts?: AddEventListenerOptions) => void;
  after: (ms: number, fn: () => void) => number;
  every: (ms: number, fn: () => void) => void;
  wait: (ms: number) => Promise<void>;
  whenSeen: (el: Element, threshold: number, fn: () => void) => void;
  watch: (el: Element, fn: (visible: boolean) => void) => void;
  frames: (el: Element | null, draw: (t: number) => void) => void;
  tween: (ms: number, fn: (k: number) => void) => void;
  toast: (text: string) => void;
  accent: () => string;
  dispose: () => void;
}

export function createStage(root: HTMLElement): Stage {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const abort = new AbortController();
  const observers: IntersectionObserver[] = [];
  const timers = new Set<number>();
  const loops = new Set<{ raf: number }>();
  let alive = true;
  let toastTimer = 0;

  const $: Stage['$'] = <T extends Element>(selector: string) => {
    const el = root.querySelector<T>(selector);
    if (!el) throw new Error(`Homepage engine: missing ${selector}`);
    return el;
  };
  const after: Stage['after'] = (ms, fn) => {
    const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
    return id;
  };
  const observe = (el: Element, threshold: number, fn: (visible: boolean, o: IntersectionObserver) => void) => {
    const o = new IntersectionObserver((entries) => fn(entries[entries.length - 1].isIntersecting, o), { threshold });
    o.observe(el);
    observers.push(o);
  };
  const on: Stage['on'] = (target, type, fn, opts) =>
    target.addEventListener(type, fn as EventListener, { ...opts, signal: abort.signal });

  const frames: Stage['frames'] = (el, draw) => {
    if (reduce) {
      // One settled frame, far enough in that looping scenes show their end state.
      if (el) observe(el, 0, (visible) => { if (visible) draw(0); });
      return;
    }
    const loop = { raf: 0 };
    loops.add(loop);
    const step = (t: number) => { loop.raf = requestAnimationFrame(step); draw(t); };
    const toggle = (visible: boolean) => {
      cancelAnimationFrame(loop.raf);
      if (visible && alive) loop.raf = requestAnimationFrame(step);
    };
    if (el) observe(el, 0, toggle);
    else toggle(true);
  };

  return {
    root, reduce, $, on, after, frames,
    $$: (selector) => [...root.querySelectorAll(selector)] as never,
    every: (ms, fn) => { const tick = () => { fn(); after(ms, tick); }; after(ms, tick); },
    // Never resolves once disposed, so `while (true)` scenes simply stop.
    wait: (ms) => new Promise((resolve) => { if (alive) after(ms, resolve); }),
    watch: (el, fn) => observe(el, 0, (visible) => fn(visible)),
    whenSeen: (el, threshold, fn) => observe(el, threshold, (visible, o) => { if (visible) { o.disconnect(); fn(); } }),
    tween: (ms, fn) => {
      const loop = { raf: 0 };
      const t0 = performance.now();
      loops.add(loop);
      const step = (t: number) => {
        const k = Math.max(0, Math.min((t - t0) / ms, 1));
        fn(k);
        if (k < 1) loop.raf = requestAnimationFrame(step); else loops.delete(loop);
      };
      loop.raf = requestAnimationFrame(step);
    },
    toast: (text) => {
      const el = $('#toast');
      window.clearTimeout(toastTimer);
      el.textContent = text;
      el.classList.add('on');
      toastTimer = after(1900, () => el.classList.remove('on'));
    },
    accent: () => getComputedStyle(root).getPropertyValue('--acc').trim(),
    dispose: () => {
      alive = false;
      abort.abort();
      observers.forEach((o) => o.disconnect());
      timers.forEach((id) => window.clearTimeout(id));
      loops.forEach((l) => cancelAnimationFrame(l.raf));
    },
  };
}

// Match a canvas's backing store to its laid-out size, at 2x.
export function fitCanvas(cv: HTMLCanvasElement): [CanvasRenderingContext2D, number, number] | null {
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  const w = Math.round(cv.clientWidth * 2), h = Math.round(cv.clientHeight * 2);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return [ctx, w, h];
}

export function make(tag: string, className = '', text = ''): HTMLElement {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
