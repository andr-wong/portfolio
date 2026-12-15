# Andrew Wong
**Email:** andrwong101@gmail.com | **Phone:** +61 490 360 623
**Location:** Gilles Plains, Adelaide SA
**LinkedIn:** linkedin.com/in/andrwong | **Portfolio:** andrwong.com | **GitHub:** github.com/andr-wong

---

## Summary

Computer Science (Artificial Intelligence) student at Adelaide University, all coursework completed 2026, joining Deloitte. Most of what I build starts with someone doing a job by hand that a computer should be doing. At Hope Church Adelaide that meant attendance, reimbursements and the Sunday setup checklist. I built an app for each, and the attendance app is now used by about 10 people every week. I care about the unglamorous parts too: who can see and change what, tests that run before anything goes live, and fixing what a security review turns up. Also won 2nd place at the CSC × UPC Hackathon 2025.

---

## Education

**Bachelor of Computer Science (Artificial Intelligence)** *(all exams completed, conferral expected late Sept/early Oct 2026)*
Adelaide University — Adelaide, SA
Semester 2, 2023 – July 2026

**Bachelor of Mechanical Engineering** *(transferred to CS after Semester 1)*
University of Adelaide — Adelaide, SA
Semester 1, 2023

**South Australian Certificate of Education (SACE)**
Modbury High School — Adelaide, SA
2018 – 2022

---

## Experience

**Retail Team Member**
JB Hi-Fi — Adelaide, SA
May 2024 – Present
- Helped customers find technology that actually suited what they needed, and hit sales targets doing it.
- Sorted out customer problems that crossed departments, mostly under time pressure.

**Sales & Customer Service**
Myer — Adelaide, SA
Oct 2024 – Present
- Sold high-value items across four Level 4 departments (small electrical, manchester, kitchenware, tabletop) and kept a customer satisfaction score above 80%, including a run of 13 consecutive 9 or 10/10 reviews.
- Sold high-ticket mattresses by calmly walking customers through firmness, materials, and support at their price point, so they understood what they were paying for rather than just picking the most expensive option.
- Took on team leader duties during sale periods: printed sale tickets for the entire floor and coordinated the team to get every ticket up before close, ready for the next day's trade.
- Coordinated break schedules across the whole floor, making sure every team member got their break while sections stayed covered.
- Ran end-of-day reconciliations: verified all registers were balanced, kept cash levels within threshold by close, coordinated other floors to clear overages in time, and printed variance reports for the Store Manager.
- Conducted inventory scan counts across multiple floors. Investigated high-variance items and identified a batch of wrongly scanned coffee machines, recovering several thousand dollars in stock.
- On stock shifts, cleared caged inventory from the dock to the floor and reserve quickly, so the dock stayed clear and the team could keep moving incoming stock.
- Informally brought casual staff from other floors up to speed on Level 4, so they could work confidently without pulling a manager in.
- Solved logistics problems on the spot for customers: for items too large for bags, offered string handles, free delivery, dock pickup, or in-store holding while they arranged transport.

**Fulfilment & Operations**
Myer — Adelaide, SA
Nov 2022 – Jan 2023
- Packed and dispatched online orders, ran click-and-collect, and helped with a multi-level store refurbishment.

**Kitchen Hand & Crew Trainer**
McDonald's — Adelaide, SA
2019 – 2022
- Made it from crew to trainer, which meant running the kitchen during peak hours and showing new staff how everything worked.
- Trained new hires on procedures and food safety in a store doing a few hundred covers an hour.

---

## What I'm Building Now

**Hope Adelaide App** *(in progress, with a co-developer)*
- iOS/Android app for the church's 400–500 members, to replace an externally hosted church app (about $150/month) that the church can't customise
- **Stack so far:** Expo, React Native, TypeScript, Zustand

**HCF Transport Calculator** *(work in progress)*
- Passenger-to-driver assignment was done by hand each week. Building a tool that does it automatically
- Uses Dijkstra's shortest-distance algorithm: high-priority passengers assigned first, then the rest are route-optimised by total distance (driver → passenger → destination)
- Saves driver and passenger addresses; supports multiple groups (church, lifegroup, custom) and configurable destinations
- Address autocomplete via Mapbox Geocoding API; routes rendered on an interactive MapLibre map with OpenStreetMap tiles and OSRM routing
- **Stack:** Next.js 16, React 19, TypeScript, Supabase (PostgreSQL), MapLibre GL, OSRM, Mapbox Geocoding API, Zustand, Tailwind CSS, shadcn/ui

---

## Projects

**Hope Church Adelaide — Headcount Tool**
https://headcount.andrwong.com *(in live use, about 10 people access it each week)*
- Church receptionists were coordinating Sunday attendance across two services by manually crafting WhatsApp messages. Built and shipped an offline-capable web app that replaced the whole process
- Multi-area form with live auto-calculating totals and a tap-to-count modal; one-tap WhatsApp generation so staff didn't have to change how they were already working
- Paste-to-import parser for the three WhatsApp message formats already in use, so the switch from the old system was basically invisible
- Kept iterating from user feedback: shared counting sessions so up to 6 counters can count the same service together, visitor tracking with a pending list for uncertain names, a searchable attendance lookup to flag returning visitors, statistics for pastors (average headcount by week, month and year), event scheduling separate from Sunday services, and a check that flags typos and unusual numbers
- Built an admin panel and church-wide settings (service names and times, areas, lock day, email recipients, announcements) so staff can change how the app works without a developer; admins can preview the app as a Receptionist or Viewer
- Governance and data integrity: three roles (admin, receptionist, viewer), owner-approved sign-up, Google SSO, and a weekly scheduled job that locks the previous week's reports, enforced in the database rather than only in the UI
- Ran a full security review and fixed its findings: tightened access rules, cross-site scripting protection, rate-limited feedback email, admin-only email sending
- Release management: 29 pull requests merged in two weeks (Dec 2026); plain-English changelog entries generated automatically from commits via a Supabase Edge Function, and an in-app update prompt
- Redesigned interface with church-wide seasonal and event themes
- **Stack:** Vanilla JS, HTML, CSS (offline-capable web app), Supabase (PostgreSQL with row-level security, Auth, Storage, Edge Functions), GitHub Actions, Resend, Cloudflare Turnstile, GitHub Pages

**Hope Church Adelaide — Reimbursement Portal**
https://reimbursement.andrwong.com *(deployed; preparing for launch, with consultation with the church's finance team to come before rollout)*
- Replacing the manual reimbursement process (filling in a fixed Excel claim form, emailing receipts to several people, hand-entering every cost and GST amount) with a web app: members photograph receipts, AI reads them, and the app fills in the church's exact Excel claim form and sends the claim
- AI receipt extraction (store, date, total, GST, item type) using Claude vision models, starting with a cheaper model and escalating to a stronger one only when needed, plus a GST sanity check
- Claim workflow with statuses (unfinished, downloaded, sent, approved, paid); sent claims are locked against editing
- Receipt inbox that sorts receipts into claims by department using the person's history; suggests event names and fills in organiser emails
- Access control: four access levels (member, reviewer, admin, owner), sign-in limited to church email domains, owner approval of new accounts, and an activity log written automatically by database triggers
- Ran a full security review and fixed its high-severity findings, including closing a database path that could bypass the lock on sent claims
- About 560 automated tests
- **Stack:** Next.js 15, React 19, TypeScript, zod, Supabase (PostgreSQL with row-level security, Auth, Storage), Anthropic Claude API, Resend, Vercel, Vitest

**Hope Church Adelaide — Sunday Setup Checklist**
https://sst.andrwong.com *(live Dec 2026, launching with the setup team)*
- Replaced the volunteer setup team's laminated paper checklist, which went out of date and left volunteers unsure which tasks were done, with one shared live checklist on their phones: a tick on one phone appears on every screen within about a second
- Resets automatically every Monday at midnight Adelaide time (daylight saving handled); shows which council bins go out that week, calculated from the council calendar with public-holiday shifts
- Non-technical volunteers can edit the checklist content in a plain Markdown file; handles phones going offline or to sleep and syncs on reconnect; printable QR-code sign for the church
- 49 automated tests (unit, integration, and multi-device Playwright end-to-end) run on every push, then deploy automatically to Cloudflare
- **Stack:** TypeScript, Cloudflare Workers, Durable Objects, WebSockets, vanilla HTML/CSS/JS, Vitest, Playwright, GitHub Actions

**Trip Planner — Personal Travel App**
- Offline-first app I built and relied on for a 53-day solo trip across Asia (Oct–Nov 2026): hour-by-hour itinerary, seat/platform/gate details, push reminders for online check-in, ticket attachments
- Conflict-safe sync across devices with version history, plus an invite-only family view with flights, hotels, weather and "I'm safe" check-ins
- 268 commits, 65 of them made during the trip
- **Stack:** Vanilla JS, Cloudflare Pages + Functions, D1, Workers cron, Web Push, Service Worker

**Mapster — Event Aggregation Platform**
- **2nd Place, CSC × UPC Hackathon 2025**, built with the HackerCodex team
- Pulled 100+ events from 6 live sources (Eventbrite, Ticketmaster, Experience Adelaide, SA Tourism, Adelaide Festival Centre, Google Events) at launch
- Built the interactive map, Ticketmaster API integration, and dark/light map themes
- Wrote backend deduplication logic to handle the same events coming in from multiple scrapers
- Used OpenAI's Vision API to extract event details from photos of physical posters
- **Stack:** SvelteKit, TypeScript, Python, FastAPI, Supabase (PostgreSQL), Mapbox GL JS, OpenAI Vision API, Selenium, BeautifulSoup, Vercel, Railway

**AI-Generated Text Detector — NNDL Group Project**
- **High Distinction.** One of a 4-person team, but I built and iterated the final model on my own, working through five full versions (1.0 to 1.5) before landing on the one that worked
- Traced a 0.877 AUROC plateau to a preprocessing bug: obfuscated text (invisible Unicode characters, homoglyph substitution) was reaching the model uncleaned at inference. Fixed it with a "defang" normalisation step plus adversarial data augmentation, which pushed the public Kaggle AUROC to 0.9101
- Final architecture is a two-branch ensemble: a fine-tuned RoBERTa-base classifier blended with a GPT-2 perplexity and stylometry logistic regression head, with the blend weighted by cross-domain validation instead of in-domain accuracy
- Built a leave-domains-out validation protocol, holding out three entire text domains from training, since a same-domain train/test split can't catch that kind of over-fitting
- Caught and discarded two shortcuts that looked good on paper: a pseudo-labelling trick that scored 0.988 through data leakage, and a higher-capacity model that collapsed to 0.61 AUROC once evaluated cross-domain
- **Stack:** Python, PyTorch, Hugging Face Transformers (RoBERTa, GPT-2), scikit-learn, Kaggle

**Piano Music Generation — LSTM with Self-Attention**
- Built an attention-augmented LSTM (three LSTM layers plus four-head causal self-attention with a residual connection, 7.1M parameters) that generates 60 seconds of piano music from a seed MIDI file
- Trained on 400 files sampled from the MAESTRO dataset (roughly 200 hours of classical piano recordings), using an event-based MIDI encoding (390-token vocabulary for note timing, pitch, and velocity) and pitch transposition across six keys to get more out of a limited sample
- Fixed exposure bias, the mismatch between training on ground-truth tokens and generating from the model's own output, using scheduled sampling; tuned generation quality (temperature, nucleus sampling, a penalty against too much silence) via grid search
- Validated output against the MAESTRO corpus on pitch content and rhythm (0.78 and 0.81 overlap) and note density (4.39 notes/beat, within the real corpus range); perplexity (75.07) is the main open weakness, and the report traces it to dataset scale and context window length
- **Stack:** Python, PyTorch

**Recipe Website with Cheapest Ingredients Lookup**
- Full-stack web app that scrapes live supermarket pricing and shows the cheapest place to buy each ingredient for a given recipe
- **Stack:** HTML, CSS, JavaScript

**Statistical Analysis of Factors Affecting Fertility**
- Built a multiple regression model to find which variables in a multi-factor dataset had statistically significant effects on fertility rates
- **Stack:** R

**Platformer Game**
- Tile-based platformer using OOP: class hierarchies, polymorphism for entity types, and custom collision detection
- **Stack:** C++

**Scrabble Solver**
- Finds all valid word placements from a given tile rack against a dictionary, tuned for speed
- **Stack:** MATLAB

---

## Skills

**Languages:** JavaScript, TypeScript, Python, R, C++, MATLAB
**Frameworks & Libraries:** SvelteKit, Next.js, React, FastAPI, Node.JS, HTML, CSS, Tailwind CSS, shadcn/ui, AJAX, PyTorch, Hugging Face Transformers, scikit-learn
**Databases:** Supabase (PostgreSQL), MySQL
**Cloud & DevOps:** Cloudflare Workers, Durable Objects, D1, Supabase Edge Functions, GitHub Actions (CI/CD), Vercel, Railway, GitHub Pages
**Testing:** Vitest, Playwright (end-to-end), Node test runner
**Tools:** Git, GitHub, Figma, Selenium, BeautifulSoup, Zustand, Kaggle, Ollama
**APIs & Services:** Anthropic Claude API, OpenAI API, Mapbox GL JS, MapLibre GL, OSRM, Ticketmaster API, OpenCage API, Resend, Cloudflare Turnstile, Google OAuth, WebSockets, Web Push
**Other:** Data analysis, regression modelling, systems design, web scraping, REST APIs, auth & role-based access control, security reviews, offline-first web apps, process automation, algorithm design, deep learning, NLP, ensemble methods

---

## Certifications & Awards

- **2nd Place, CSC × UPC Hackathon 2025** (Mapster, HackerCodex team)
