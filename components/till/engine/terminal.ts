import { make, type Stage } from './stage';

const REPLIES: Record<string, string> = {
  help: 'whoami · projects · tests · stack · jobs · trip · detector · hackathon · contact · byhand · byapp · clear · exit',
  whoami: 'Andrew Wong. Computer Science (AI), Adelaide University, all coursework done in 2026.\nI build software for the jobs people still do by hand.',
  projects: 'Reimbursement Portal   deployed   ~560 tests\nHeadcount              live       ~10 people a week, 29 PRs in 2 weeks\nSetup Checklist        live       ~1s sync across phones, 49 tests\nTrip Planner           used       53 days, 268 commits\nMapster                2nd        100+ events, 6 sources\nHCF Transport          building   Dijkstra, priority passengers first\nHope Adelaide app      building   Expo + React Native',
  tests: 'Reimbursement Portal  ~560 (Vitest)\nSetup Checklist       49 (unit, integration, multi-device Playwright), run on every push',
  stack: 'Most used: TypeScript, Supabase, Python, Next.js, React.\nScroll to "What I reach for" for the full map.',
  jobs: "Myer           sales & customer service   Oct 2024 – now\nJB Hi-Fi       retail team member         May 2024 – now\nMyer           fulfilment & operations    summer 22/23\nMcDonald's     crew → crew trainer        2019 – 2022",
  trip: '53 days solo across Asia, Oct–Nov 2026, run on an offline-first app I wrote.\n268 commits, 65 of them made during the trip. Family had an invite-only "I\'m safe" view.',
  detector: 'Public Kaggle AUROC 0.877 → 0.9101 after a "defang" step for invisible Unicode and look-alike letters.\nBinned: 0.988 (leaked labels), 0.61 (bigger model on unseen domains). High Distinction.',
  hackathon: 'Mapster · 2nd place, CSC × UPC Hackathon 2025, with the HackerCodex team.',
  contact: 'Form:      "Lodge a claim", at the bottom of this page\nGitHub:    github.com/andr-wong\nLinkedIn:  linkedin.com/in/andrwong',
};

export function reply(command: string): string | null {
  if (command.startsWith('sudo')) return 'Nice try. Run contact instead.';
  return Object.hasOwn(REPLIES, command) ? REPLIES[command] : null;
}

export function startTerminal({ $, on, after }: Stage, setHand: (hand: boolean) => void) {
  const term = $('#term'), out = $('#tout'), input = $<HTMLInputElement>('#tin');
  let opener: HTMLElement | null = null;
  const print = (text: string, cls = '') => { out.append(make('span', cls, `${text}\n`)); out.scrollTop = out.scrollHeight; };
  out.replaceChildren();
  print('Last login: today. Type help.', 'd');

  const isOpen = () => term.classList.contains('open');
  const open = () => { opener = document.activeElement as HTMLElement | null; term.classList.add('open'); after(50, () => input.focus()); };
  const close = () => { if (!isOpen()) return; term.classList.remove('open'); opener?.focus({ preventScroll: true }); };

  on($('#kbd'), 'click', open);
  on($('#menuTerm'), 'click', open);
  on(term, 'click', (e) => { if (e.target === term) close(); });
  on<KeyboardEvent>(window, 'keydown', (e) => {
    const typing = !!(e.target as Element | null)?.closest?.('input, textarea, select');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (isOpen()) close(); else open(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); open(); }
    else if (e.key === 'Escape') close();
    else if (e.key === 'Tab' && isOpen()) e.preventDefault(); // the input is the dialog's only control
  });
  on($('#tform'), 'submit', (e) => {
    e.preventDefault();
    const raw = input.value.trim(), command = raw.toLowerCase();
    input.value = '';
    if (!raw) return;
    if (command === 'clear') { out.replaceChildren(); return; }
    if (command === 'exit') { close(); return; }
    print(`› ${raw}`, 'u');
    if (command === 'byhand' || command === 'byapp') { setHand(command === 'byhand'); print('done.', 'd'); return; }
    const answer = reply(command);
    print(answer ?? `command not found: ${raw}. Try help.`, answer ? '' : 'd');
  });
}
