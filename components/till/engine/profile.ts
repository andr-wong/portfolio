import type { Stage } from './stage';

const ADELAIDE = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Adelaide', hour: '2-digit', minute: '2-digit', hour12: false, timeZoneName: 'short' });
const TYPE_MS = 22;
const originals = new WeakMap<Element, string>(); // the server-rendered code, so a restart never begins from a half-typed block

export type Sky = 'day' | 'dusk' | 'night';

export function skyFor(hour: number): Sky {
  if (hour >= 6 && hour <= 17) return 'day';
  return hour === 18 || hour === 19 ? 'dusk' : 'night';
}

// Adelaide's time, with a sun or moon to match.
export function startLocalTime({ $, every }: Stage) {
  const tick = () => {
    const parts = Object.fromEntries(ADELAIDE.formatToParts(new Date()).map((p) => [p.type, p.value]));
    const hour = Number(parts.hour) % 24; // some engines print midnight as 24
    $('#clock').textContent = `${String(hour).padStart(2, '0')}:${parts.minute}`;
    $('#sky').dataset.sky = skyFor(hour);
    $('#tz').textContent = parts.timeZoneName; // ACDT in summer, ACST in winter
  };
  tick();
  every(20000, tick);
}

// Types the code block out once, the first time it is seen.
export function startTyping({ $, wait, whenSeen, reduce }: Stage) {
  const pre = $('#pcode');
  const original = originals.get(pre) ?? pre.innerHTML;
  originals.set(pre, original);
  pre.innerHTML = original;
  pre.style.minHeight = '';
  if (reduce) return;
  whenSeen(pre, .4, async () => {
    const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT), nodes: [Text, string][] = [];
    while (walker.nextNode()) nodes.push([walker.currentNode as Text, walker.currentNode.textContent ?? '']);
    pre.style.minHeight = `${pre.offsetHeight}px`; // hold the block's height so nothing below jumps
    nodes.forEach(([node]) => { node.textContent = ''; });
    for (const [node, text] of nodes) {
      for (const char of text) {
        node.textContent += char;
        if (char.trim()) await wait(TYPE_MS);
      }
    }
  });
}

// Hover fans the name badges out; this gives touch and keyboard the same.
export function startBadges({ $, on }: Stage) {
  const badges = $('#badges');
  on(badges, 'click', () => badges.classList.toggle('fan'));
  on<KeyboardEvent>(badges, 'keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    badges.classList.toggle('fan');
  });
}
