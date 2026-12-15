import { make, type Stage } from './stage';

// Straight from the stack lists in cv.md.
const STACKS: Record<string, string[]> = {
  'Reimbursement Portal': ['Next.js', 'React', 'TypeScript', 'Supabase', 'Claude API', 'Resend', 'Vercel', 'Vitest', 'zod'],
  Headcount: ['Vanilla JS', 'Supabase', 'Edge Functions', 'GitHub Actions', 'Resend', 'Turnstile', 'GitHub Pages'],
  'Setup Checklist': ['TypeScript', 'Cloudflare Workers', 'Durable Objects', 'WebSockets', 'Vitest', 'Playwright', 'GitHub Actions'],
  'Trip Planner': ['Vanilla JS', 'Cloudflare Workers', 'D1', 'Web Push', 'Service Worker'],
  Mapster: ['SvelteKit', 'TypeScript', 'Python', 'FastAPI', 'Supabase', 'Mapbox', 'OpenAI API', 'Selenium', 'Vercel', 'Railway'],
  'HCF Transport': ['Next.js', 'React', 'TypeScript', 'Supabase', 'MapLibre', 'OSRM', 'Mapbox', 'Zustand', 'Tailwind'],
  'Hope Adelaide app': ['Expo', 'React Native', 'TypeScript', 'Zustand'],
  'AI text detector': ['Python', 'PyTorch', 'Transformers', 'scikit-learn'],
  'Piano LSTM': ['Python', 'PyTorch'],
};

export function startStack({ $, on }: Stage) {
  const names = Object.keys(STACKS);
  const usedBy = (tool: string) => names.filter((n) => STACKS[n].includes(tool));
  const tools = [...new Set(Object.values(STACKS).flat())].sort((a, b) => usedBy(b).length - usedBy(a).length || a.localeCompare(b));
  const projectEls = new Map(names.map((n) => {
    const el = make('button', '', n);
    el.setAttribute('type', 'button');
    el.append(make('small', '', `${STACKS[n].length} tools`));
    return [n, el];
  }));
  const toolEls = new Map(tools.map((t) => {
    const n = usedBy(t).length, el = make('span', '', t);
    el.style.setProperty('--n', String(n - 1));
    el.title = `${n} project${n > 1 ? 's' : ''}`;
    return [t, el];
  }));
  $('#plist').replaceChildren(...projectEls.values());
  $('#cloud').replaceChildren(...toolEls.values());

  const highlight = (projects: string[] | null, picked: string[] | null) => {
    const mark = (els: Map<string, HTMLElement>, keep: string[] | null) => els.forEach((el, key) => {
      el.classList.toggle('on', !!keep?.includes(key));
      el.classList.toggle('dim', !!keep && !keep.includes(key));
    });
    mark(projectEls, projects);
    mark(toolEls, picked);
  };
  const bind = (el: HTMLElement, show: () => void) => {
    for (const type of ['pointerenter', 'focus', 'click']) on(el, type, show);
    for (const type of ['pointerleave', 'blur']) on(el, type, () => highlight(null, null));
  };
  projectEls.forEach((el, n) => bind(el, () => highlight([n], STACKS[n])));
  toolEls.forEach((el, t) => bind(el, () => highlight(usedBy(t), [t])));
}
