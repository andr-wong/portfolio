import type { Stage } from './stage';

const STIFFNESS = 120;
const DAMPING = 16; // a little under critical, so the devices settle with a slight give
const MAX_STEP = 1 / 30; // a long pause between frames must not fling the spring
const MAX_TILT_DEG = 5;
const SETTLED = .0005;
const FINE_POINTER = '(hover: hover) and (pointer: fine)';

export interface Spring { value: number; velocity: number }
export interface Offset { x: number; y: number }
interface Box { left: number; top: number; width: number; height: number }

const REST: Offset = { x: 0, y: 0 };
const STILL: Spring = { value: 0, velocity: 0 };
const clamp = (n: number) => Math.max(-1, Math.min(n, 1));

// Where the pointer is over a box: 0 at the centre, -1 and 1 at the edges.
export function pointerOffset(box: Box, clientX: number, clientY: number): Offset {
  if (!box.width || !box.height) return REST;
  return { x: clamp(((clientX - box.left) / box.width) * 2 - 1), y: clamp(((clientY - box.top) / box.height) * 2 - 1) };
}

export function springStep(spring: Spring, target: number, seconds: number, stiffness = STIFFNESS, damping = DAMPING): Spring {
  const step = Math.min(seconds, MAX_STEP);
  const velocity = spring.velocity + (stiffness * (target - spring.value) - damping * spring.velocity) * step;
  return { value: spring.value + velocity * step, velocity };
}

const atRest = (spring: Spring, target: number) => Math.abs(target - spring.value) < SETTLED && Math.abs(spring.velocity) < SETTLED;

// The devices in the profile card turn a few degrees to face the pointer.
export function startTilt({ root, $, on, frames, reduce }: Stage) {
  if (reduce || !matchMedia(FINE_POINTER).matches) return;
  const card = $('.p-hero');
  let pointer = REST, x = STILL, y = STILL, last = 0, idle = true;

  on<PointerEvent>(card, 'pointermove', (e) => { pointer = pointerOffset(card.getBoundingClientRect(), e.clientX, e.clientY); });
  on(card, 'pointerleave', () => { pointer = REST; });

  frames(card, (t) => {
    const seconds = last ? (t - last) / 1000 : 0;
    last = t;
    const goal = root.dataset.by === 'hand' ? REST : pointer; // paper sketches lie flat
    if (idle && atRest(x, goal.x) && atRest(y, goal.y)) return;
    x = springStep(x, goal.x, seconds);
    y = springStep(y, goal.y, seconds);
    idle = atRest(x, goal.x) && atRest(y, goal.y);
    card.style.setProperty('--tx', `${(x.value * MAX_TILT_DEG).toFixed(2)}deg`);
    card.style.setProperty('--ty', `${(-y.value * MAX_TILT_DEG).toFixed(2)}deg`);
    card.style.setProperty('--sx', x.value.toFixed(3));
    card.style.setProperty('--sy', y.value.toFixed(3));
  });
}
