# Short profile grid: design

Date: 2026-12-19. Status: awaiting Andrew's approval.

## Why

Andrew wants more of himself in the homepage, and the small grid cards to feel as distinctive as the widgets on radnaabazar.com/en. What makes those widgets work: each card is **one plain sentence about the person**, paired with **one custom moving picture that shows exactly that sentence**. The type is big and bold, the glow is warm, the grid texture is faint and there's one hero product render. The current "Receipts" grid on andrwong.com is about projects, not about him. It repeats facts the "Retired by software" section already shows.

## Goals

- Replace the "Receipts" grid with a "short version" grid about Andrew, mocked up and agreed in `.superpowers/brainstorm/69154-1797654731/content/profile-grid.html`, wording v2.
- Keep every project on the page.
- Wording is confident and plain: no slogans, puns or showing off. The numbers carry the weight.

## Non-goals

- No changes to the hero receipt, the stack, day jobs, ledger or contact form, other than the wording pass below.
- No case-study, 404 or link-preview redesign.
- No new facts that aren't in `cv.md` or confirmed by Andrew.

## Anti-goals (failure even if it works)

- Copy that sounds braggy, cute or like marketing.
- Invented personal details.
- Cards that look like a generic template grid: every card needs its own picture, tied to its sentence.
- Breaking phones, "by hand" mode, reduced motion, or the accessibility results from 2026-12-19 (axe: 0 violations).

## Approaches considered

- **A. Replace the Receipts grid with the profile grid (chosen).** Projects that only lived in that grid (AI text detector, piano model) move into "Retired by software" as two more project cards. The page gets about two screens shorter. Cost: the before/after slider, AUROC chart and changelog feed go away.
- B. Keep both grids, restyling the old one. Rejected: too many cards before any real section, and a longer page.
- C. One mixed grid of personal and project cards. Rejected: it blurs "who I am" and "what I built", which the reference site keeps apart.

## The design

### Section

Section `#profile`, label `No. 01 ········· SHORT PROFILE`, heading "The *short* version". The nav label "Receipts" becomes "Profile", and the section ids stay the same so links keep working.

### Cards

Twelve-column grid on desktop, rows 7+5, 7+5, 4+8, 5+7. A single column under 900px.

| # | Small label | Sentence | Picture |
|---|---|---|---|
| 1 | (none) | I turn jobs people do *by hand* into software. | Real Reimbursement (tablet) and Headcount (phone) screenshots, tilted in perspective with a warm glow, floating slowly |
| 2 | McDonald's · JB Hi-Fi · Myer | Shift work since 2019. | Three name badges (Crew Trainer, Retail, Sales Level 4) that fan out on hover/tap. Line: "9 or 10/10 reviews in a row: 13" |
| 3 | Oct → Nov 2026 | 53 days solo across Asia, planned in an app I built for it. | Dashed route with a plane flying it; label "65 commits on the road" |
| 4 | Hope Church Adelaide | Most of what I build is for my church. | Headcount, Claims and Setup orbiting a "HOPE" core |
| 5 | Adelaide · ACDT | Live local time | Sun or moon by Adelaide time of day; pill "Next: Deloitte" |
| 6 | so far | Manual jobs I've replaced. | WhatsApp head counts, laminated checklist and Excel claim form strike through in turn. "Weekly driver matching" is shown as *next*, not struck (HCF Transport Calculator is still being built) |
| 7 | (none) | Got a job that's still done by hand? | Warm gradient card, button "Tell me about it ›" linking to `#talk` |
| 8 | right now | Finishing my degree, starting at Deloitte, still building for church. | Code that types itself: `jobs.filter(doneByHand).sort(byHoursSaved)` loop |

### Projects moved

"Retired by software" gains two cards in the existing project-card style:

- **AI text detector:** High Distinction, AUROC .877 → .9101, the preprocessing-bug story.
- **Piano model:** LSTM with self-attention, 7.1M parameters, writes 60 seconds of piano. The existing piano-roll canvas moves here.

### Wording pass on the rest of the live page

| Now | Becomes |
|---|---|
| Retired by software | Replaced by software |
| Lodge a claim (section heading, terminal `contact` line) | Get in touch |
| Receipt stamp: APPROVED / BY THE APP | PAID |
| Toast: "Now doing it all by hand. Slower, isn't it?" | "By hand mode." |

The "Jobs done by ~~hand~~ app." headline stays: it's the site's concept, not a slogan on top of it.

## Calls I made (Andrew can override)

- **Hero clock:** the hero kicker already shows Adelaide time, so card 5 would repeat it. I'll remove the time from the hero kicker and keep it in card 5.
- **"By hand" mode:** cards become paper with ink outlines. Pictures keep their shapes, and glows are replaced by pencil shading.
- **Reduced motion:** every picture shows its finished still frame. Off-screen pause uses the existing `data-off` mechanism.
- **Phones:** single column, each card 260 to 320px tall. Hover effects (card 2) run on tap.
- **Code:** a new `sections/Profile.tsx` and `engine/profile.ts`, styles in `till.css` and `mobile.css`. Remove the bento card code that's no longer used, and keep the tests passing, with new tests for the profile section.

## Left to the builder

- Exact motion timings and glow intensities, matched to the mockup.
- Keeping the hero screenshots light: Next `Image`, sized, lazy below the fold.

## Open

- Any further real facts from Andrew (languages, interests) each become a ninth card or replace card 5. Not blocking.
