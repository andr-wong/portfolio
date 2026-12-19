# Short Profile Grid Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the homepage "Receipts" project grid with an eight-card grid about Andrew, move the two projects that only lived there into the projects section, and make the page's wording plainer.

**Architecture:** The homepage is static server-rendered sections in `components/till/sections/`, animated by one disposable engine in `components/till/engine/` that finds elements by id. A new `Profile.tsx` section replaces `Receipts.tsx`, a new `engine/profile.ts` replaces `engine/bento.ts`, and CSS lives in `till.css` (desktop) and `mobile.css` (under 900px).

**Tech Stack:** Next.js 16.2.2 (read `node_modules/next/dist/docs/` before using a Next API), React 19, Bun, Vitest with jsdom, plain CSS scoped under `.v7`.

**Spec:** `docs/superpowers/specs/2026-12-19-short-profile-grid-design.md`. The visual reference is `.superpowers/brainstorm/69154-1797654731/content/profile-grid.html` (wording v2); its CSS is the starting point for every card.

## Global Constraints

- Every sentence on a card is copied verbatim from the spec's card table. No new facts about Andrew.
- No em dashes in visible copy. No email address, phone number or suburb on the page.
- All CSS selectors start with `.v7`; keyframes are prefixed `v7-`. Colours come from the existing variables (`--acc`, `--bg`, `--text`, `--paper`, `--ink`).
- Animate `transform` and `opacity` only. Looping animations must stop under `prefers-reduced-motion` and while off screen (the existing `[data-off]` rule in `till.css` does the second for CSS animations).
- Tap targets are at least 44px on phones. Text contrast meets WCAG AA in both modes.
- Section ids `#profile`, `#projects`, `#stack`, `#shifts`, `#journey`, `#talk` do not change.
- Checks after every task: `bunx tsc --noEmit`, `bun run lint`, `bun run test`. Local builds need `NODE_EXTRA_CA_CERTS=/private/tmp/claude-501/s/442405078398/scratchpad/ca.pem bun run build`.
- Work on branch `feat/short-profile-grid`. Commit per task; end messages with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`. Never commit `cv.md`. Do not push or merge to `main` (it deploys to production) until Andrew says so.

## Review Focus

1. **JavaScript fails or is slow:** every card must show its sentence and a sensible still picture from the server HTML alone (clock shows `--:--`, strikes and code are complete). Pinned by the Task 1 markup test.
2. **Reduced motion:** nothing floats, flies, orbits or types; finished frames show. Pinned in Task 2.
3. **Phone widths 320 to 390px:** no horizontal scroll, no sentence hidden behind its picture. Pinned by the Task 5 browser check.
4. **"By hand" mode:** cards readable on paper, contrast holds. Pinned by the Task 5 axe run.
5. **Engine started twice (React strict mode, navigation back):** no duplicated DOM. Pinned by the existing "twice gives no duplicates" test, updated in Task 2.

---

### Task 1: Profile section, static

**Files:**
- Create: `components/till/sections/Profile.tsx`, `components/till/sections/Profile.test.tsx`
- Modify: `components/till/TillPage.tsx` (render `Profile` where `Receipts` was), `components/till/sections/TopNav.tsx` (`SECTIONS` label `'Receipts'` → `'Profile'`), `components/till/sections/Hero.tsx:13` (kicker becomes `Software engineer · Adelaide`, no clock span), `components/till/till.css`
- Do not delete `Receipts.tsx` yet (Task 3 lifts markup from it).

**Interfaces:**
- Produces: `export default function Profile()`. Element ids the engine uses in Task 2: `#clock` (text `--:--`), `#sky` (the sun), `#pcode` (the code block), `#badges`. Card classes `p-hero`, `p-floor`, `p-trip`, `p-church`, `p-now`, `p-jobs`, `p-ask`, `p-next` on `.card` elements inside `.pgrid`.

- [ ] **Step 1: Write the failing test** in `Profile.test.tsx`, rendering with `renderToStaticMarkup(<Profile />)` into `document.body`:

```tsx
it('shows the agreed sentences', () => {
  const text = [...document.querySelectorAll('.pgrid .card h3')].map((h) => h.textContent)
  expect(text).toEqual([
    'I turn jobs people do by hand into software.',
    'Shift work since 2019.',
    '53 days solo across Asia, planned in an app I built for it.',
    'Most of what I build is for my church.',
    'Manual jobs I’ve replaced.',
    'Got a job that’s still done by hand?',
    'Finishing my degree, starting at Deloitte, still building for church.',
  ])
  expect(document.querySelector('.p-now #clock')?.textContent).toBe('--:--')
})
it('marks driver matching as next, not replaced', () => {
  const jobs = [...document.querySelectorAll('.p-jobs li')]
  expect(jobs.filter((li) => li.classList.contains('done')).map((li) => li.textContent)).toEqual(['WhatsApp head counts', 'laminated checklist', 'Excel claim form'])
  expect(document.querySelector('.p-jobs li.next')?.textContent).toBe('next: weekly driver matching')
})
it('links the ask card to the contact form', () => {
  expect(document.querySelector('.p-ask a')?.getAttribute('href')).toBe('#talk')
  expect(document.querySelector('.p-ask a')?.textContent).toBe('Tell me about it ›')
})
```

(The clock card has no `h3`; its time is a `<p className="clock">`.)

- [ ] **Step 2: Run** `bun run test components/till/sections/Profile.test.tsx`. Expected: FAIL, module not found.

- [ ] **Step 3: Write `Profile.tsx`.** Section `<section id="profile">`, `secno` text `No. 01 <i></i> SHORT PROFILE`, heading `The <span className="acc">short</span> version`, then `<div className="pgrid">` with the eight cards in spec order, each `className="card p-… rv"`. Labels, sentences and pictures per the spec table; structure per the mockup. Specifics the mockup does not settle:
  - Card 1 uses `next/image` for `/work/reimbursement.png` and `/work/headcount.png` (both 1280×800), `alt=""`, `sizes="(max-width: 900px) 90vw, 560px"`, lazy.
  - Card 2 badges are `<div id="badges" tabIndex={0} role="img" aria-label="Name badges: McDonald's crew trainer, JB Hi-Fi retail, Myer sales">`.
  - Card 5: `<div className="lab">Adelaide · ACDT</div><p className="clock"><span id="clock">--:--</span><small>local</small></p><span className="pill-next"><i></i>Next: Deloitte</span><div className="sky" id="sky" aria-hidden="true"></div>`.
  - Card 6 is a `<ul>`: three `<li className="done">`, one `<li className="next">next: weekly driver matching</li>`.
  - Card 8 code is server-rendered in full inside `<pre id="pcode" aria-hidden="true">`, seven lines as in the mockup v2 (`byHoursSaved`, no comment).
  - Decorative SVG (route, orbit) is `aria-hidden="true"`.

- [ ] **Step 4: Add the CSS to `till.css`** under a `/* ---------- short profile ---------- */` block, ported from the mockup with `.v7` prefixes: `.pgrid` (12 columns, 18px gap), column spans 7/5, 7/5, 4/8, 5/7, card 1 `min-height: 520px`, others `250px`. Card headings use the existing `.card h3` style at 30px (40px on `.p-hero`). Keyframes `v7-float`, `v7-dash`, `v7-fly`, `v7-orbit`, `v7-strike`. In the existing `@media (prefers-reduced-motion: reduce)` block, set `animation: none` on all of them, with `.p-jobs li.done::after { transform: none }` so the strikes show.

- [ ] **Step 5: Run** the three checks. Expected: pass, except `engine.test.tsx` failures about missing bento ids (`#days`, `#roll` and so on), which Task 2 fixes. If so, note them and continue.

- [ ] **Step 6: Commit** `feat: add the short profile grid`.

### Task 2: Profile engine, bento engine removed

**Files:**
- Create: `components/till/engine/profile.ts`
- Modify: `components/till/engine/hero.ts` (delete `startClock` and `minutesToReset`, whose `#reset` badge only existed in the old grid; delete its two tests; export `CLOCK`), `components/till/engine/index.ts`, `components/till/engine/engine.test.tsx`
- Delete: `components/till/engine/bento.ts`, after moving `startPiano` to `projects.ts` unchanged (it is wired back in by Task 3).

**Interfaces:**
- Consumes: ids from Task 1; `Stage` from `stage.ts` (`$`, `every`, `wait`, `whenSeen`, `on`, `reduce`).
- Produces: `export function startLocalTime(stage: Stage): void`, `export function startTyping(stage: Stage): void`, `export function startBadges(stage: Stage): void`, and the pure `export function skyFor(hour: number): 'day' | 'dusk' | 'night'`.

- [ ] **Step 1: Write the failing tests** in `engine.test.tsx`:

```tsx
it('picks the sky from the Adelaide hour', () => {
  expect([6, 12, 17, 18, 19, 20, 5].map(skyFor)).toEqual(['day', 'day', 'day', 'dusk', 'dusk', 'night', 'night'])
})
it('shows Adelaide time on the profile card', () => {
  vi.setSystemTime(new Date('2026-12-19T03:05:00Z')) // 13:35 ACDT
  const stop = startEngine(root)
  expect(root.querySelector('#clock')!.textContent).toBe('13:35')
  expect(root.querySelector<HTMLElement>('#sky')!.dataset.sky).toBe('day')
  stop()
})
it('leaves the code complete when motion is reduced', () => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }))
  const before = root.querySelector('#pcode')!.textContent
  const stop = startEngine(root)
  expect(root.querySelector('#pcode')!.textContent).toBe(before)
  stop()
})
```

In the existing "starts every scene" test, replace the `#days i` assertion with `expect(root.querySelector('#clock')!.textContent).toMatch(/^\d\d:\d\d$/)`. Use `vi.useFakeTimers()` in the time test and restore in `afterEach`.

- [ ] **Step 2: Run** `bun run test components/till/engine`. Expected: FAIL, `skyFor` not exported.

- [ ] **Step 3: Implement `profile.ts`.**
  - `skyFor`: 6 to 17 `day`, 18 to 19 `dusk`, otherwise `night`.
  - `startLocalTime`: every 20s set `#clock` to `HH:MM` in `Australia/Adelaide` (reuse the `CLOCK` formatter from `hero.ts`, exporting it) and `#sky`'s `data-sky`.
  - `startTyping`: when `#pcode` is first seen and motion is not reduced, clear it and retype its original HTML one text character at a time (about 22ms each), once. On dispose the stage's `wait` never resolves, so restore the original HTML first thing on start to keep a second start identical.
  - `startBadges`: toggles class `fan` on `#badges` on click and on Enter/Space, so the hover effect works on touch and keyboard.
  - CSS: `.sky[data-sky="dusk"]` deeper orange, `[data-sky="night"]` a pale moon; `.badges.fan` same transforms as `:hover`.

- [ ] **Step 4: Update `index.ts`.** `SCENES` becomes `startSheet, startLocalTime, startTyping, startBadges, startMap, startRouter, startVision, startScan, startStack, startScrollProgress, startInk, startFooter`. Remove every import from `./bento`.

- [ ] **Step 5: Run** the three checks. Expected: all pass.

- [ ] **Step 6: Commit** `feat: animate the profile grid and retire the old grid's scenes`.

### Task 3: Move the detector and the piano model into the projects section

**Files:**
- Modify: `components/till/sections/Retired.tsx`, `components/till/till.css`, `components/till/mobile.css`
- Delete: `components/till/sections/Receipts.tsx`
- Test: `components/till/sections/Profile.test.tsx` (add a `Retired` block)

**Interfaces:**
- Consumes: `startPiano(stage: Stage)` in `engine/projects.ts` (from Task 2), which expects `<canvas id="roll">`. This task adds it to `SCENES` in `engine/index.ts`.

- [ ] **Step 1: Write the failing test:**

```tsx
it('keeps every project on the page', () => {
  document.body.innerHTML = renderToStaticMarkup(<Retired />)
  const names = [...document.querySelectorAll('.proj h3')].map((h) => h.firstChild!.textContent!.trim())
  expect(names).toEqual(['Reimbursement Portal', 'Headcount', 'Sunday Setup Checklist', 'Trip Planner', 'Mapster', 'HCF Transport Calculator', 'AI Text Detector', 'Piano Model'])
  expect(document.querySelector('#roll')).not.toBeNull()
})
```

And in `engine.test.tsx`, inside the "starts every scene" test: `expect(SCENES).toContain(startPiano)` (export `SCENES` from `index.ts`).

(Check the existing fourth card's real name in `Retired.tsx` and use it in place of `'Trip Planner'` if it differs.)

- [ ] **Step 2: Run it.** Expected: FAIL, six names.

- [ ] **Step 3: Add two `div.proj.rv` cards** after the transport calculator, in the existing card shape (`.pic`, `.was`, `h3` with `<em>`, `p`, `.fact`, `.chips`):
  - **AI Text Detector** `<em>HD</em>`. `.pic` holds the AUROC `<svg className="chart">` lifted unchanged from `Receipts.tsx:73-84`. `.was`: `stuck at: <span className="x">0.877 AUROC</span>`. Text: `Invisible Unicode and look-alike letters were reaching the model uncleaned. Cleaning the input took the public score to 0.9101. A 0.988 result was discarded as a data leak.` Facts: `.9101` AUROC, `5` versions, `4` in the team. Chips: PyTorch, Transformers, scikit-learn.
  - **Piano Model** `<em className="wip">UNI</em>`. `.pic` holds `<canvas id="roll"></canvas>`. No `.was` line. Text: `An LSTM with self-attention that writes 60 seconds of piano from a seed MIDI file, trained on 400 files from the MAESTRO dataset.` Facts: `7.1M` parameters, `60s` of piano, `400` training files. Chips: Python, PyTorch.

- [ ] **Step 4: CSS.** `.v7 .proj .pic .chart` and `.v7 .proj .pic #roll` fill the picture area (`width:100%; height:100%`). Delete from `till.css` and `mobile.css` every rule whose selector only matches removed markup: `.bento`, `.c-ba`, `.ba`, `.xl`, `.c-words`, `.floaty`, `.c-tally`, `.marks`, `.tally-row`, `.c-code`, `.code` (not `#pcode`), `.c-sync`, `.phones`, `.ph`, `.wire`, `.reset`, `.c-auroc`, `.c-trip`, `.days`, `.trip-foot`, `.c-pin`, `.c-piano`, `.c-ask`, `.copy`, `.c-log`, `.feed-list`, `.c-sec`, `.diff`. Before deleting each, `grep` the class in `sections/` and `engine/`; keep any still used (the projects section has its own `.mini-sst` phones).

- [ ] **Step 5: Delete `Receipts.tsx`,** run the three checks and the build. Expected: pass, and `grep -rn "Receipts\|bento" components/till` returns nothing.

- [ ] **Step 6: Commit** `refactor: move the detector and piano model into the projects section`.

### Task 4: Wording pass

**Files:**
- Modify: `sections/Retired.tsx:11-12`, `sections/Claim.tsx:11-12`, `sections/Hero.tsx:43`, `sections/TopNav.tsx`, `engine/chrome.ts:73`, `engine/terminal.ts:13`, `engine/engine.test.tsx`

- [ ] **Step 1: Write the failing test** in `engine.test.tsx`:

```tsx
it('uses the plain wording', () => {
  const text = root.textContent!
  for (const gone of ['Retired by', 'Lodge a claim', 'APPROVED', 'BY THE APP', 'Slower, isn']) expect(text).not.toContain(gone)
  expect(root.querySelector('#projects h2')!.textContent).toBe('Replaced by software')
  expect(root.querySelector('#talk h2')!.textContent).toBe('Get in touch')
  expect(root.querySelector('#stamp')!.textContent).toBe('PAID')
  expect(reply('contact')).toContain('"Get in touch", at the bottom of this page')
})
```

- [ ] **Step 2: Run it.** Expected: FAIL on `Retired by`.

- [ ] **Step 3: Make the edits.** Section labels: `No. 02 <i></i> REPLACED`, `No. 06 <i></i> CONTACT`. Nav labels `'Retired'` → `'Work'`, `'Claim'` → `'Contact'`. Stamp markup becomes `<div className="stamp" id="stamp">PAID</div>`. Toast: `hand ? 'By hand mode.' : 'By app mode.'`. Leave the form's own "NEW CLAIM" header and the `Jobs done by hand app.` headline as they are.

- [ ] **Step 4: Run** the three checks. Expected: pass. Fix any other test that asserted the old strings.

- [ ] **Step 5: Commit** `feat: plainer wording across the homepage`.

### Task 5: Phones, by-hand mode, and the full check

**Files:**
- Modify: `components/till/mobile.css`, `components/till/till.css`, `.impeccable.md`

- [ ] **Step 1: Phone layout** in `mobile.css` (inside the 900px block): `.pgrid` one column, 14px gap; cards `min-height: 0`, padding 24px, `h3` 23px (28px on `.p-hero`). Pictures move out of absolute positioning and sit under the sentence at a fixed height: hero devices 260px, badges 150px, route 120px, orbit 180px (clipped), code 170px with `overflow-x: auto`. `.p-ask a` and `#badges` at least 44px tall.

- [ ] **Step 2: By-hand mode** in `till.css`: `.v7[data-by="hand"] .pgrid .card` gets the paper background and ink border the other hand-mode cards use; glows `display: none`; route, orbit rings and strike lines use `#23201a` ink with the accent kept for the plane, core and strikes; code text `#3a362d`.

- [ ] **Step 3: Build and run the browser checks** against `next start -p 3199`, reusing the scripts in the scratchpad (`touch.cjs`, `axe.cjs`, `perf.cjs`), updated for the new ids. Expected:
  - `scrollWidth` equals the viewport at 320, 390, 768 and 1440.
  - No page errors, no hydration warning in a dev build.
  - axe: 0 violations at 390 (both modes) and 1440.
  - No tap target under 40px tall at 390.
  - With `reducedMotion: 'reduce'`, `document.getAnimations().filter(a => a.playState === 'running').length` is 0 after load.
  - Screenshots of the grid at 390 and 1440 in both modes, reviewed by eye against the mockup.

- [ ] **Step 4: Update `.impeccable.md`:** in the homepage paragraph, add that the first section is a "short version" grid where each card is one plain sentence about Andrew with one picture that shows it, and that copy is plain and confident with no slogans.

- [ ] **Step 5: Run** the three checks and the build once more, then commit `feat: profile grid on phones and in by-hand mode`.

- [ ] **Step 6: Stop the local server (by its listening pid) and report to Andrew** with the screenshots. Merging to `main` and pushing waits for his go-ahead.
