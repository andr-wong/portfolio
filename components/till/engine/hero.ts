import { make, type Stage } from './stage';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const FORMULAS: Record<string, string> = {
  A: '=SUM(jobs_by_hand)', B: '=COUNT(apps_deployed)  → 3', C: '=AVERAGE(sunday_headcount)',
  D: '=VLOOKUP("GST", receipt, 4)', E: '=IF(by_hand, "automate", "ship")', F: '=TRIP_DAYS()  → 53',
  G: '=ROUND(total / 11, 2)', H: '=HIRED("Andrew")  → TRUE', I: '#REF!  (that was the old sheet)',
};
const COL = 120, ROW = 34, GUTTER = 46, HEADER = 26; // must match .sheet in till.css

export function startSheet({ $, on }: Stage) {
  const sheet = $('#sheet'), sel = $('#sel'), cell = $('#cell'), fx = $('#fx');
  const cols = Array.from({ length: Math.ceil(innerWidth / COL) + 1 }, (_, i) => make('span', '', LETTERS[i % 26]));
  const rows = Array.from({ length: Math.ceil(innerHeight / ROW) + 1 }, (_, i) => make('span', '', String(i + 1)));
  $('#cols').replaceChildren(...cols);
  $('#rows').replaceChildren(...rows);
  let last = '';
  on<PointerEvent>($('.hero'), 'pointermove', (e) => {
    const r = sheet.getBoundingClientRect(), x = e.clientX - r.left - GUTTER, y = e.clientY - r.top - HEADER;
    if (x < 0 || y < 0) return;
    const c = Math.floor(x / COL), n = Math.floor(y / ROW), letter = LETTERS[c % 26], id = letter + (n + 1);
    if (id === last) return;
    last = id;
    sel.style.transform = `translate(${GUTTER + c * COL}px, ${HEADER + n * ROW}px)`;
    cell.textContent = id;
    fx.textContent = FORMULAS[letter] ?? `=AUTOMATE(${id})`;
    cols.forEach((s, i) => s.classList.toggle('on', i === c));
    rows.forEach((s, i) => s.classList.toggle('on', i === n));
  });
}

const TZ = 'Australia/Adelaide';
const CLOCK = new Intl.DateTimeFormat('en-AU', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' });
const PARTS = new Intl.DateTimeFormat('en-AU', { timeZone: TZ, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });

// Minutes until the checklist's next reset: Monday 00:00, Adelaide time.
export function minutesToReset(now: Date): number {
  const p = Object.fromEntries(PARTS.formatToParts(now).map((x) => [x.type, x.value]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday.slice(0, 3));
  return (((8 - day) % 7) || 7) * 1440 - (Number(p.hour) * 60 + Number(p.minute));
}

export function startClock({ $, every }: Stage) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const tick = () => {
    const now = new Date(), mins = minutesToReset(now), reset = $('#reset');
    $('#clock').textContent = CLOCK.format(now);
    reset.textContent = `RESETS IN ${Math.floor(mins / 1440)}D ${pad(Math.floor(mins % 1440 / 60))}H ${pad(mins % 60)}M`;
  };
  tick();
  every(20000, tick);
}
