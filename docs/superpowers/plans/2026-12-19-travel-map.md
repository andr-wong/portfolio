# Travel Map (Phase 1: dummy data) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `/travel` (a globe with albums) and `/travel/<album>` (a scroll-driven photo story on a restyled Mapbox map) against clearly fake sample albums, with a plain-page fallback, a gallery, and the data pipeline's core.

**Architecture:** One generated JSON file (`content/travel/travel.json`) is the only input to the pages. Pure logic in `lib/travel/` (validation, privacy, stop grouping, routes, scroll-to-camera timeline) is shared by the site and by the build script in `scripts/travel/`. Pages render complete server HTML (this is the fallback); a client stage upgrades them with the map when it is supported. Mapbox sits behind a small `MapPort` interface so everything else is tested with a fake.

**Tech Stack:** Next.js 16.2.2 App Router, React 19, TypeScript, vitest + Testing Library, bun, `mapbox-gl` v3, `zod`.

**Spec:** `docs/superpowers/specs/2026-12-19-travel-map-design.md`. Read it first.

**Scope:** This plan is the spec's phase 1. Phase 2 gets its own plan once Andrew supplies the inputs: reading the real Photos library with `osxphotos`, image conversion, Vercel Blob upload and size budget, the Blob host in the security headers, hero list, tuning by eye, the homepage links, the sitemap entries and link-preview images. In phase 1 the travel pages are **not linked from the homepage, not in the sitemap, and marked noindex**, because they show fake photos.

## Global Constraints

- Before writing any Next.js code, read the relevant page under `node_modules/next/dist/docs/` (`AGENTS.md`). `params` is a Promise in this version (see `app/work/[slug]/page.tsx`).
- Package manager is bun. Checks that must pass before every commit: `bun run lint`, `bunx tsc --noEmit`, `bun run test`.
- Work on a new branch `feat/travel-map` cut from `main`. Do not touch `components/till/` or the uncommitted work on `feat/short-profile-grid`.
- Commit messages: `<type>: <description>`, no attribution lines.
- Colours: ink `#121110`, paper `#f2eee4`, accent `#ff6a3d`. Fonts: Bricolage Grotesque, JetBrains Mono. Orange is only for the route, dots and lit countries.
- Always dark. No "by hand" mode. Ignore the site-wide `data-mode`.
- Immutable data: functions return new objects. Files under 400 lines, functions under 50.
- No file committed to the repo may contain a real home location. Sample data must read as fake: every sample title starts with `Sample`.
- The Mapbox library loads only on travel pages, in the browser, after first paint. The homepage bundle must not change.
- Published coordinates are rounded to 3 decimal places (about 100 m).
- No photo may be reachable only through the map.

## Review Focus

Each line is pinned by a test in the task named.

1. An album with one stop, or with no hero photos at all, still produces a valid story (no division by zero, no empty screen). Task 6.
2. A route that crosses the 180° meridian is drawn and flown the short way round. Task 3.
3. Scroll progress below 0, above 1, or `NaN` (overscroll, resize mid-scroll) is clamped; the state is a pure function of progress, so scrolling back reverses exactly. Task 6.
4. A photo with no location or no country is reported as unplaced and left out, not crashed on; a data file with an out-of-range coordinate fails validation with a message naming the photo. Tasks 1 and 4.
5. The map failing after the page has loaded (bad token, WebGL context lost) drops to the fallback with every photo still on the page. Task 9 and Task 12.

---

### Task 1: Data types and validation

**Files:**
- Create: `lib/travel/types.ts`, `lib/travel/schema.ts`
- Test: `lib/travel/schema.test.ts`

**Interfaces:**
- Produces:

```ts
export type LngLat = readonly [lng: number, lat: number];
export interface PhotoSource { readonly width: number; readonly url: string }
export interface Photo {
  readonly id: string; readonly albumSlug: string; readonly stopId: string;
  readonly sources: readonly PhotoSource[];   // ascending width, at least one
  readonly width: number; readonly height: number;
  readonly placeholder: string;               // tiny data: URI
  readonly takenAt: string;                   // ISO 8601
  readonly coord: LngLat;                     // already rounded
  readonly pinned: boolean;                   // true = moved to the city centre for privacy
  readonly country: string;                   // ISO 3166-1 alpha-2, upper case
  readonly place: string; readonly hero: boolean; readonly caption: string | null;
}
export interface Stop {
  readonly id: string; readonly albumSlug: string; readonly name: string; readonly country: string;
  readonly start: string; readonly end: string; readonly center: LngLat;
  readonly pinned: boolean; readonly photoIds: readonly string[];   // date order
}
export interface Album {
  readonly slug: string; readonly title: string; readonly start: string; readonly end: string;
  readonly days: number | null; readonly hasRoute: boolean; readonly order: number;
  readonly countries: readonly string[]; readonly stopIds: readonly string[];  // date order
}
export interface TravelData {
  readonly home: { readonly name: string; readonly coord: LngLat };
  readonly albums: readonly Album[]; readonly stops: readonly Stop[]; readonly photos: readonly Photo[];
}
export class TravelDataError extends Error {}
export function parseTravelData(input: unknown): TravelData;   // throws TravelDataError
```

- [ ] **Step 1:** `bun add zod`.
- [ ] **Step 2: Write failing tests** in `lib/travel/schema.test.ts`, using a small valid object `VALID` (one album, one stop, one photo):

```ts
it('accepts a valid file', () => { expect(parseTravelData(VALID)).toEqual(VALID); });
it('rejects a latitude out of range and names the photo', () => {
  const bad = withPhoto({ id: 'p1', coord: [139.7, 95] });
  expect(() => parseTravelData(bad)).toThrow(TravelDataError);
  expect(() => parseTravelData(bad)).toThrow(/p1/);
});
it('rejects a stop that lists a photo that does not exist', () => {
  expect(() => parseTravelData(withStop({ photoIds: ['nope'] }))).toThrow(/nope/);
});
it('rejects an album that lists a stop that does not exist', () => { /* same shape, /nope/ */ });
it('rejects a lower-case or three-letter country code', () => { /* 'jp', 'JPN' both throw */ });
it('rejects a photo with no sources', () => { /* sources: [] throws */ });
it('rejects duplicate photo ids', () => { /* throws /duplicate/i */ });
```

- [ ] **Step 3:** Run `bunx vitest run lib/travel/schema.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 4:** Implement the types and `parseTravelData` with a zod schema plus the cross-reference checks. Longitude −180..180, latitude −90..90. Error messages include the offending id.
- [ ] **Step 5:** Run the test. Expected: PASS.
- [ ] **Step 6:** Commit: `feat: travel data types and validation`.

---

### Task 2: Privacy

**Files:**
- Create: `lib/travel/geo.ts`, `lib/travel/privacy.ts`
- Test: `lib/travel/privacy.test.ts`

**Interfaces:**
- Consumes: `LngLat` (Task 1).
- Produces:

```ts
// geo.ts
export function haversineM(a: LngLat, b: LngLat): number;
// privacy.ts
export interface Zone { readonly center: LngLat; readonly radiusM: number }
export const COORD_DECIMALS = 3;
export function roundCoord(c: LngLat): LngLat;
export function isInAnyZone(c: LngLat, zones: readonly Zone[]): boolean;
/** Rounded coordinate, or the city centre when the true one is inside a zone. */
export function publishCoord(c: LngLat, zones: readonly Zone[], cityCentre: LngLat):
  { readonly coord: LngLat; readonly pinned: boolean };
```

- [ ] **Step 1: Write failing tests:**

```ts
const CENTRE: LngLat = [138.6007, -34.9285];
const ZONE = { center: [138.5123, -34.9811] as LngLat, radiusM: 500 };
it('rounds to 3 decimals', () => { expect(roundCoord([139.767125, 35.681236])).toEqual([139.767, 35.681]); });
it('pins a photo inside a zone to the city centre', () => {
  expect(publishCoord([138.5125, -34.9812], [ZONE], CENTRE)).toEqual({ coord: CENTRE, pinned: true });
});
it('keeps a photo outside every zone, rounded', () => {
  expect(publishCoord([138.5112, -34.9289], [ZONE], CENTRE)).toEqual({ coord: [138.511, -34.929], pinned: false });
});
it('pins when the true point is outside but rounding would land it inside', () => {
  // choose a point just beyond radiusM whose rounded value is within it
  const r = publishCoord(JUST_OUTSIDE, [ZONE], CENTRE);
  expect(isInAnyZone(r.coord, [ZONE]) && !r.pinned).toBe(false);
});
it('haversineM: Adelaide to Tokyo is about 7,840 km', () => {
  expect(haversineM(CENTRE, [139.767, 35.681]) / 1000).toBeGreaterThan(7700);
  expect(haversineM(CENTRE, [139.767, 35.681]) / 1000).toBeLessThan(7950);
});
```

- [ ] **Step 2:** Run `bunx vitest run lib/travel/privacy.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. `publishCoord` pins when the true point **or** its rounded value is in a zone.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: coordinate rounding and private-zone pinning`.

---

### Task 3: Stops and routes

**Files:**
- Create: `lib/travel/stops.ts`, `lib/travel/atlas.ts`; extend `lib/travel/geo.ts`
- Test: `lib/travel/stops.test.ts`, `lib/travel/atlas.test.ts`

**Interfaces:**
- Consumes: `haversineM`, the Task 1 types.
- Produces:

```ts
// geo.ts
/** Point a fraction t (0..1) of the way from a to b, going the short way round the 180° meridian. */
export function lerpLngLat(a: LngLat, b: LngLat, t: number): LngLat;
// stops.ts
export const STOP_GAP_KM = 25; export const STOP_GAP_HOURS = 36;
export interface Placed { readonly id: string; readonly takenAt: string; readonly coord: LngLat; readonly pinned: boolean; readonly country: string; readonly place: string }
export interface StopDraft { readonly name: string; readonly country: string; readonly start: string; readonly end: string; readonly center: LngLat; readonly pinned: boolean; readonly photoIds: readonly string[] }
/** Date-ordered photos of one album into date-ordered stops. A new stop starts when the next photo is more than STOP_GAP_KM away or more than STOP_GAP_HOURS later. */
export function groupIntoStops(photos: readonly Placed[]): readonly StopDraft[];
// atlas.ts
export function albumRoute(album: Album, data: TravelData): readonly LngLat[];   // [] when !hasRoute; else home, each stop centre in order, home
export function allCountries(data: TravelData): readonly string[];               // sorted, unique
export function travelCounts(data: TravelData): { readonly countries: number; readonly photos: number; readonly albums: number };
export function photoAlt(photo: Photo): string;                                   // caption, else "Kyoto, October 2026"
export function heroPhotos(stop: Stop, data: TravelData): readonly Photo[];       // hero photos of the stop, date order, at most MAX_HEROES_PER_STOP
export const MAX_HEROES_PER_STOP = 5;
```

- [ ] **Step 1: Write failing tests.** `stops.test.ts`:

```ts
it('puts photos in the same city on the same day in one stop', () => { /* 3 Tokyo photos → 1 stop, photoIds in date order */ });
it('starts a new stop when the next photo is over 25 km away', () => { /* Tokyo then Kyoto → 2 stops */ });
it('starts a new stop after a 36 hour gap in the same place', () => { /* → 2 stops */ });
it('names the stop after its most common place and country', () => { /* 2×"Kyoto", 1×"Uji" → "Kyoto" */ });
it('sorts unsorted input by date first', () => { /* shuffled input → same result */ });
it('returns [] for no photos', () => { expect(groupIntoStops([])).toEqual([]); });
it('marks a stop pinned only when every photo in it is pinned', () => {});
```

`atlas.test.ts`:

```ts
it('lerpLngLat goes the short way across the 180° meridian', () => {
  const mid = lerpLngLat([170, 0], [-170, 0], 0.5);
  expect(Math.abs(Math.abs(mid[0]) - 180)).toBeLessThan(1e-6);
});
it('lerpLngLat returns the ends at 0 and 1', () => {});
it('albumRoute starts and ends at home with stop centres between', () => {});
it('albumRoute is empty for an album without a route', () => {});
it('allCountries is sorted and unique across albums', () => {});
it('photoAlt uses the caption when there is one', () => {});
it('photoAlt falls back to place and month', () => { expect(photoAlt(noCaption)).toBe('Kyoto, October 2026'); });
it('heroPhotos returns at most 5, in date order, heroes only', () => {});
```

- [ ] **Step 2:** Run both test files. Expected: FAIL.
- [ ] **Step 3:** Implement. Stop centre is the mean of its photos' coordinates, rounded with `roundCoord`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: group photos into stops and derive routes`.

---

### Task 4: Build pipeline core and sample data

**Files:**
- Create: `scripts/travel/types.ts`, `scripts/travel/build.ts`, `scripts/travel/fixtures/sample.ts`, `scripts/travel/make-sample-images.ts`, `scripts/travel/cli.ts`, `scripts/travel/private-zones.example.json`
- Create (generated, committed): `content/travel/travel.json`, `public/travel/sample/*.svg`
- Modify: `.gitignore` (add `scripts/travel/private-zones.json`), `package.json` (script `"travel:build": "bun scripts/travel/cli.ts"`)
- Test: `scripts/travel/build.test.ts`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:

```ts
// types.ts
export interface RawPhoto {
  readonly id: string; readonly albumName: string; readonly takenAt: string;
  readonly coord: LngLat | null; readonly country: string | null; readonly place: string | null;
  readonly caption: string | null; readonly width: number; readonly height: number;
}
export interface AlbumSettings { readonly albumName: string; readonly slug: string; readonly order: number; readonly hasRoute: boolean; readonly days: number | null }
export interface Uploaded { readonly sources: readonly PhotoSource[]; readonly placeholder: string }
export interface BuildInput {
  readonly raw: readonly RawPhoto[]; readonly albums: readonly AlbumSettings[];
  readonly zones: readonly Zone[]; readonly home: { readonly name: string; readonly coord: LngLat };
  readonly heroIds: ReadonlySet<string>;
  readonly placeOverrides: Readonly<Record<string, { coord: LngLat; country: string; place: string }>>;
  readonly uploaded: Readonly<Record<string, Uploaded>>;
}
// build.ts
export function buildTravelData(input: BuildInput): { readonly data: TravelData; readonly unplaced: readonly RawPhoto[] };
```

The sample fixture (`sample.ts`) exports a `BuildInput` with:
- `Sample · Asia 2026`, slug `sample-asia-2026`, `days: 53`, route, stops Tokyo and Kyoto (JP), Seoul (KR), Taipei (TW, **no hero photos**), Bangkok (TH);
- `Sample · Europe 2024`, slug `sample-europe-2024`, route, stops Lisbon (PT) and Rome (IT);
- `Sample · Adelaide`, slug `sample-adelaide`, no route, stops at Glenelg and the Adelaide Hills, plus one hero photo inside a made-up zone (it becomes a pinned stop at the city centre);
- one photo with `coord: null` and no override;
- about 30 photos in total, mixed portrait and landscape, about a third heroes, some with captions starting `Sample caption`.
- Home is the public city centre `[138.6007, -34.9285]`. The one zone is an invented point, not a real address.

- [ ] **Step 1: Write failing tests** in `build.test.ts`, using the sample fixture:

```ts
it('produces data that passes parseTravelData', () => { expect(() => parseTravelData(build().data)).not.toThrow(); });
it('reports the photo without a location as unplaced and leaves it out', () => {
  const { data, unplaced } = build();
  expect(unplaced.map(p => p.id)).toEqual(['sample-noloc']);
  expect(data.photos.find(p => p.id === 'sample-noloc')).toBeUndefined();
});
it('places a photo without a location when an override exists', () => {});
it('pins the photo inside the zone to the city centre', () => {});
it('publishes no coordinate inside any zone', () => {
  const { data } = build();
  for (const p of data.photos) expect(isInAnyZone(p.coord, SAMPLE.zones) && !p.pinned).toBe(false);
});
it('sets hero from heroIds only', () => {});
it('orders albums by their order setting and gives each its countries', () => {
  expect(album('sample-asia-2026').countries).toEqual(['JP', 'KR', 'TH', 'TW']);
});
it('uses the days setting, not a count of photo dates', () => { expect(album('sample-asia-2026').days).toBe(53); });
it('is deterministic: same input, deep-equal output', () => {});
it('drops a photo removed from the input on the next run', () => {});
it('skips a photo whose album has no settings entry and reports it', () => {});
```

- [ ] **Step 2:** Run `bunx vitest run scripts/travel/build.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `buildTravelData`. Stop ids are `<albumSlug>-<n>` (1-based, date order). Album `start`/`end` are the first and last photo dates.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Implement `make-sample-images.ts` (writes one SVG per sample photo to `public/travel/sample/<id>.svg`: flat tinted background at the photo's aspect ratio, large text `SAMPLE` and the place name) and `cli.ts` (builds from the sample fixture, validates with `parseTravelData`, writes `content/travel/travel.json` with stable key order, prints counts and any unplaced photos, exits non-zero on a validation error).
- [ ] **Step 6:** Run `bun run travel:build`. Expected: prints `3 albums`, the stop and photo counts, and `1 unplaced: sample-noloc`; the JSON and SVG files exist.
- [ ] **Step 7:** Commit: `feat: travel data build with sample albums`.

---

### Task 5: Loader

**Files:**
- Create: `lib/travel/load.ts`
- Test: `lib/travel/load.test.ts`

**Interfaces:**
- Produces:

```ts
export function getTravelData(): TravelData;                 // parses content/travel/travel.json once; throws TravelDataError at build
export function getAlbumSlugs(): readonly string[];           // in album order
export function getAlbum(slug: string): Album | undefined;
```

- [ ] **Step 1: Write failing tests:** `getAlbumSlugs()` equals `['sample-asia-2026', 'sample-europe-2024', 'sample-adelaide']`; `getAlbum('nope')` is `undefined`; `getTravelData()` returns the same object on a second call.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement (static JSON import, parse, memoise).
- [ ] **Step 4:** Run. Expected: PASS. Commit: `feat: travel data loader`.

---

### Task 6: Scroll timeline

**Files:**
- Create: `lib/travel/timeline.ts`
- Test: `lib/travel/timeline.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 3.
- Produces:

```ts
export interface Camera { readonly center: LngLat; readonly zoom: number; readonly pitch: number; readonly bearing: number }
export const SCREENS = { intro: 1, travel: 1.5, photo: 1, outro: 1 } as const;   // lengths in viewport heights
export const ZOOM = { globe: 1.6, stop: 13, pinned: 10 } as const;
export const STOP_PITCH = 55;
export const OPEN_RAMP = 0.25;    // share of a photo segment spent opening or closing
export type Segment =
  | { readonly kind: 'intro' | 'outro'; readonly start: number; readonly end: number }
  | { readonly kind: 'travel'; readonly start: number; readonly end: number; readonly toStopId: string }
  | { readonly kind: 'photo'; readonly start: number; readonly end: number; readonly stopId: string; readonly photoId: string; readonly first: boolean; readonly last: boolean };
export interface Timeline { readonly segments: readonly Segment[]; readonly screens: number; readonly globe: Camera; readonly route: readonly LngLat[] }
export interface StoryState {
  readonly kind: Segment['kind']; readonly camera: Camera;
  readonly stopId: string | null; readonly photoId: string | null;
  readonly open: number;                       // 0 = a dot on the map, 1 = full screen
  readonly mapMode: 'full' | 'corner';         // corner whenever open === 1
  readonly routeProgress: number;              // 0..1 share of the route drawn
}
export function buildTimeline(album: Album, data: TravelData): Timeline;
export function storyStateAt(timeline: Timeline, progress: number): StoryState;
```

Rules: segments are `intro`, then for each stop that has hero photos a `travel` to it followed by one `photo` per hero (`first`/`last` mark the stop's first and last), then `outro`. `start`/`end` are fractions of the whole, contiguous from 0 to 1. Stops without heroes get no segments but stay on the route. In a `photo` segment `open` ramps 0→1 over the first `OPEN_RAMP` when `first`, holds at 1, and ramps 1→0 over the last `OPEN_RAMP` when `last`. The camera rests at the stop (zoom `ZOOM.stop`, or `ZOOM.pinned` for a pinned stop, pitch `STOP_PITCH`) for the whole of its photo segments; during `outro` it returns to `globe`. The path the camera takes inside a `travel` segment is the builder's choice, using `lerpLngLat`.

- [ ] **Step 1: Write failing tests:**

```ts
const asia = () => buildTimeline(getAlbum('sample-asia-2026')!, getTravelData());
it('segments are contiguous from 0 to 1', () => {
  const s = asia().segments;
  expect(s[0].start).toBe(0); expect(s.at(-1)!.end).toBe(1);
  s.slice(1).forEach((seg, i) => expect(seg.start).toBeCloseTo(s[i].end, 10));
});
it('starts with intro and ends with outro', () => {});
it('gives a stop without heroes no segments', () => { /* no segment mentions the Taipei stop id */ });
it('screens is the sum of segment lengths', () => {});
it('at progress 0 and 1 the camera is the globe camera with no photo', () => {
  for (const p of [0, 1]) { const st = storyStateAt(asia(), p); expect(st.camera).toEqual(asia().globe); expect(st.photoId).toBeNull(); }
});
it('in the middle of a photo segment the photo is fully open and the map is in the corner', () => {
  const seg = firstPhotoSegment(asia()); const st = storyStateAt(asia(), (seg.start + seg.end) / 2);
  expect(st.open).toBe(1); expect(st.mapMode).toBe('corner'); expect(st.photoId).toBe(seg.photoId);
});
it('the first photo of a stop is closed at the very start of its segment', () => { /* open === 0, mapMode 'full' */ });
it('the camera does not move during a stop’s photo segments', () => {});
it('a pinned stop never zooms past ZOOM.pinned', () => { /* sample-adelaide: every state.camera.zoom <= 10 where stop is pinned */ });
it('routeProgress never decreases as progress increases', () => { /* sample 200 points */ });
it('is a pure function of progress', () => { expect(storyStateAt(t, 0.4)).toEqual(storyStateAt(t, 0.4)); });
// Review Focus 3
it('clamps progress below 0, above 1 and NaN', () => {
  expect(storyStateAt(t, -3)).toEqual(storyStateAt(t, 0));
  expect(storyStateAt(t, 9)).toEqual(storyStateAt(t, 1));
  expect(storyStateAt(t, NaN)).toEqual(storyStateAt(t, 0));
});
// Review Focus 1
it('an album with no hero photos is intro then outro, with finite numbers throughout', () => {});
it('an album with a single stop and a single hero works', () => {});
it('an album without a route has an empty route and routeProgress 0', () => {});
```

- [ ] **Step 2:** Run `bunx vitest run lib/travel/timeline.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: scroll-to-camera timeline`.

---

### Task 7: Pages as plain documents (the fallback)

**Files:**
- Create: `app/travel/layout.tsx`, `app/travel/page.tsx`, `app/travel/[album]/page.tsx`
- Create: `components/travel/ForceDark.tsx`, `components/travel/AlbumList.tsx`, `components/travel/StoryDocument.tsx`, `components/travel/PhotoFigure.tsx`, `components/travel/RouteStill.tsx`, `components/travel/travel.css`
- Test: `components/travel/AlbumList.test.tsx`, `components/travel/StoryDocument.test.tsx`, `app/travel/[album]/page.test.tsx`

**Interfaces:**
- Consumes: Tasks 1, 3, 5.
- Produces:

```tsx
<PhotoFigure photo={Photo} priority?: boolean />      // <figure> with a plain <img srcset sizes>, alt = photoAlt(photo), width/height set, placeholder as background, caption line
<AlbumList data={TravelData} />                       // one link per album to /travel/<slug>: title, date range, "53 days" when days is set, its countries
<RouteStill routes={readonly (readonly LngLat[])[]} /> // small static SVG of one or more routes, drawn from the data, aria-hidden
<StoryDocument album={Album} data={TravelData} />     // <article>: title, dates, days, RouteStill; one <section id="stop-<stopId>"> per stop, in order, with heading
                                                      // "<name> · <Month YYYY>", its hero PhotoFigures, and a button "See all <n> from <name>" (data-gallery="<stopId>")
```

- `layout.tsx`: wrapper `<div className="tv …fonts">`, the two fonts loaded as in `components/till/TillPage.tsx`, `ForceDark` (sets `<meta name="theme-color">` to `#121110` on mount and restores it on unmount, as `components/till/StartEngine.tsx` does), a link back to `/`, and `metadata.robots = { index: false, follow: false }` for phase 1.
- `travel.css`: everything scoped under `.tv`; background ink, text paper, regardless of `data-mode`. Photos are shown whole (`object-fit: contain`), never cropped. The plain-document layout must be a good page by itself, on a phone as well.
- `page.tsx`: heading, the counts from `travelCounts`, a `RouteStill` of every album's route as the still picture, `AlbumList`. `[album]/page.tsx`: `generateStaticParams` from `getAlbumSlugs`, `dynamicParams = false`, `notFound()` for an unknown slug, per-album `generateMetadata`, renders `StoryDocument`, then links to the next album and to `/travel`.
- Stops without heroes still get a section, with the "See all" button and no hero figures.

- [ ] **Step 1: Write failing tests** (jsdom; use the same environment header as `components/till/sections/Profile.test.tsx`):

```tsx
// AlbumList
it('links each album to its page in order', () => { /* hrefs equal ['/travel/sample-asia-2026', '/travel/sample-europe-2024', '/travel/sample-adelaide'] */ });
it('shows "53 days" for the Asia sample and no day count when days is null', () => {});
// StoryDocument
it('renders one section per stop in date order, each with an id', () => {});
it('gives every image a non-empty alt', () => { for (const img of screen.getAllByRole('img')) expect(img).toHaveAccessibleName(); });
it('shows only hero photos in the story, at most 5 per stop', () => {});
it('a stop with no heroes still has its section and its "See all" button', () => {});
it('every photo of the album is reachable: sum of "See all" counts equals the album’s photo count', () => {});
// page
it('generateStaticParams lists every album slug', async () => {});
it('an unknown album calls notFound', async () => {});
```

- [ ] **Step 2:** Run the three files. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS. Then `bun run build`. Expected: `/travel` and the three album pages are listed as static.
- [ ] **Step 5:** Open `/travel` and `/travel/sample-asia-2026` with `bun run dev` at desktop width and at 390 px. Expected: dark page, readable, sample images whole and uncropped, no horizontal scroll.
- [ ] **Step 6:** Commit: `feat: travel pages as plain documents`.

---

### Task 8: Gallery

**Files:**
- Create: `components/travel/Gallery.tsx`, `components/travel/galleryHash.ts`
- Modify: `app/travel/[album]/page.tsx` (mount `<Gallery album data />`), `components/travel/travel.css`
- Test: `components/travel/Gallery.test.tsx`, `components/travel/galleryHash.test.ts`

**Interfaces:**
- Produces:

```ts
// galleryHash.ts
export function parseGalleryHash(hash: string, stopIds: readonly string[]): string | null;   // '#all-<stopId>' → stopId if it exists, else null
export function galleryHash(stopId: string): string;                                          // '#all-<stopId>'
```

`<Gallery album={Album} data={TravelData} />` is a client component rendering nothing until opened. It opens when a `[data-gallery]` button is activated or the URL hash names a stop. Open: a modal dialog with a grid of every photo of that stop; activating one shows it large with previous and next. Closing clears the hash without adding a history entry, leaves the scroll position where it was, and returns focus to the button that opened it.

- [ ] **Step 1: Write failing tests:**

```tsx
// galleryHash
it('reads a known stop', () => { expect(parseGalleryHash('#all-sample-asia-2026-2', IDS)).toBe('sample-asia-2026-2'); });
it('ignores an unknown stop, an empty hash and a stop-section hash', () => {
  for (const h of ['#all-nope', '', '#stop-sample-asia-2026-2']) expect(parseGalleryHash(h, IDS)).toBeNull();
});
// Gallery
it('opens on the "See all" button and shows every photo of that stop', async () => {});
it('is a dialog with an accessible name containing the stop name', () => {});
it('Escape closes it and focus returns to the button', async () => {});
it('ArrowRight and ArrowLeft move between large photos and stop at the ends', async () => {});
it('opens from the URL hash on load', () => {});
it('does nothing for a hash naming an unknown stop', () => {});
it('keeps focus inside the dialog while open', async () => {});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Use the native `<dialog>` element with `showModal()` if jsdom in this repo supports it; otherwise `role="dialog"` with `aria-modal` and a focus trap.
- [ ] **Step 4:** Run. Expected: PASS. Check by hand in the browser with keyboard only.
- [ ] **Step 5:** Commit: `feat: stop gallery overlay`.

---

### Task 9: Security headers, map support decision, map interface

**Files:**
- Create: `lib/csp.ts`, `components/travel/map/MapPort.ts`, `components/travel/map/fakePort.ts`, `components/travel/map/support.ts`, `components/travel/map/useMapPort.ts`
- Modify: `next.config.ts` (use `lib/csp.ts`; add header entries for `/travel` and `/travel/:path*` after the existing one)
- Test: `lib/csp.test.ts`, `components/travel/map/support.test.ts`, `components/travel/map/useMapPort.test.tsx`

**Interfaces:**
- Produces:

```ts
// lib/csp.ts
export function buildCsp(kind: 'site' | 'travel'): string;
// MapPort.ts
export interface MapView {
  readonly countries: readonly string[];          // lit, ISO alpha-2
  readonly routes: readonly (readonly LngLat[])[];
  readonly routeProgress: number;                  // 0..1, applied to every route
  readonly dots: readonly { readonly id: string; readonly coord: LngLat }[];
  readonly activeDotId: string | null;             // the pulsing one
}
export interface MapPort {
  setCamera(camera: Camera): void;
  setView(view: MapView): void;
  setSpin(on: boolean): void;
  project(coord: LngLat): { readonly x: number; readonly y: number };   // CSS pixels inside the container
  onCountryClick(cb: (iso: string) => void): () => void;
  onFailure(cb: (reason: string) => void): () => void;                   // load error, bad token, context lost
  destroy(): void;
}
export type CreateMapPort = (container: HTMLElement, token: string) => Promise<MapPort>;
// fakePort.ts
export function createFakePort(): MapPort & { readonly calls: readonly unknown[]; fail(reason: string): void; clickCountry(iso: string): void };
// support.ts
export function decideMapSupport(env: { token: string | undefined; reducedMotion: boolean; webgl: boolean }): 'on' | 'off';
// useMapPort.ts
/** 'pending' until decided; 'off' forever after any failure. */
export function useMapPort(container: RefObject<HTMLElement | null>, create?: CreateMapPort):
  { readonly status: 'pending' | 'on' | 'off'; readonly port: MapPort | null };
```

`buildCsp('site')` must return, byte for byte, the policy `next.config.ts` produces today. `buildCsp('travel')` is the same with: `img-src 'self' data: blob: https://github.com`; `connect-src 'self' https://api.mapbox.com https://*.tiles.mapbox.com https://events.mapbox.com`; added `worker-src blob:` and `child-src blob:`. Confirm this list against Mapbox GL JS's current CSP documentation before committing and adjust only as that page requires. Confirm in `node_modules/next/dist/docs/` (the `headers` config reference) that a later matching entry overrides an earlier one for the same header key; if it does not, exclude `/travel` from the first entry's `source` instead.

The token is `process.env.NEXT_PUBLIC_MAPBOX_TOKEN`. With no token the status is `off` and the page stays the plain document.

- [ ] **Step 1: Write failing tests:**

```ts
// csp
it('site policy is unchanged', () => { expect(buildCsp('site')).toBe(CURRENT_POLICY_COPIED_FROM_NEXT_CONFIG); });
it('travel policy allows Mapbox and blob workers and nothing wider', () => {
  const p = buildCsp('travel');
  expect(p).toContain("worker-src blob:"); expect(p).toContain('https://api.mapbox.com');
  expect(p).not.toContain('*.com'); expect(p).not.toMatch(/connect-src[^;]*\*(?!\.tiles\.mapbox\.com)/);
  expect(p).toContain("frame-ancestors 'none'"); expect(p).toContain("object-src 'none'");
});
// support
it.each([
  [{ token: 'pk.x', reducedMotion: false, webgl: true }, 'on'],
  [{ token: undefined, reducedMotion: false, webgl: true }, 'off'],
  [{ token: '', reducedMotion: false, webgl: true }, 'off'],
  [{ token: 'pk.x', reducedMotion: true, webgl: true }, 'off'],
  [{ token: 'pk.x', reducedMotion: false, webgl: false }, 'off'],
])('decideMapSupport(%o) is %s', (env, want) => { expect(decideMapSupport(env)).toBe(want); });
// useMapPort (Review Focus 5)
it('is on once the port is created', async () => {});
it('is off when creating the port rejects', async () => {});
it('goes from on to off when the port reports a failure, and destroys the port', async () => {});
it('destroys the port on unmount', async () => {});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS. Then `bun run build && bun run start` and `curl -sI localhost:3000/ | grep -i content-security-policy` and the same for `/travel`. Expected: the homepage policy has no `mapbox`; the travel policy has it.
- [ ] **Step 5:** Commit: `feat: travel-only security headers and map interface`.

---

### Task 10: Mapbox adapter and map style

**Files:**
- Create: `components/travel/map/style.ts`, `components/travel/map/mapboxPort.ts`
- Test: `components/travel/map/style.test.ts`

**Interfaces:**
- Consumes: `MapPort`, `CreateMapPort` (Task 9).
- Produces:

```ts
// style.ts
export const MAP_PALETTE: readonly string[];              // every colour the style may use: ink tones, paper tones, the accent
export function travelStyle(): StyleSpecification;        // from mapbox-gl's types
// mapboxPort.ts
export const createMapboxPort: CreateMapPort;             // dynamic import('mapbox-gl') and its CSS inside
```

Style: globe projection; land and water in ink tones; thin paper-coloured coastlines and country borders; sparse place labels (countries, then cities only when zoomed in) in a Mapbox-hosted monospace face; fog and space in ink; 3D terrain on; no road shields, no points of interest, no transit. Lit countries use Mapbox's country boundaries tileset filtered by ISO code, in the accent at low opacity. Routes are accent lines trimmed to `routeProgress`; dots are accent circles; the active dot pulses. Take every source id, layer property and the terrain setup from the current Mapbox GL JS v3 documentation, not from memory.

- [ ] **Step 1:** `bun add mapbox-gl`. Confirm the installed major version is 3.
- [ ] **Step 2: Write failing tests** in `style.test.ts`:

```ts
it('uses the globe projection', () => { expect(travelStyle().projection).toMatchObject({ name: 'globe' }); });
it('uses no colour outside the palette', () => {
  const colours = JSON.stringify(travelStyle()).match(/#[0-9a-f]{6}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/gi) ?? [];
  expect(colours.length).toBeGreaterThan(0);
  for (const c of colours) expect(MAP_PALETTE).toContain(c.toLowerCase());
});
it('has no layer for roads shields, points of interest or transit', () => {
  for (const l of travelStyle().layers) expect(l.id).not.toMatch(/poi|shield|transit/);
});
it('the accent appears only on route, dot and lit-country layers', () => {});
```

- [ ] **Step 3:** Run. Expected: FAIL.
- [ ] **Step 4:** Implement `style.ts`, then `mapboxPort.ts` (no unit test: it is the thin adapter; it must be the only file that imports `mapbox-gl`). Wire `onFailure` to the map's error event and to WebGL context loss. `setSpin(true)` turns the globe slowly and pauses while the visitor is dragging.
- [ ] **Step 5:** Run the style test. Expected: PASS. Run `grep -rl "mapbox-gl" app components lib --include=*.ts --include=*.tsx`. Expected: only `components/travel/map/mapboxPort.ts`.
- [ ] **Step 6:** Commit: `feat: restyled Mapbox adapter`.

---

### Task 11: The globe page

**Files:**
- Create: `components/travel/GlobeStage.tsx`, `components/travel/globeView.ts`
- Modify: `app/travel/page.tsx`, `components/travel/travel.css`
- Test: `components/travel/globeView.test.ts`, `components/travel/GlobeStage.test.tsx`

**Interfaces:**
- Consumes: `useMapPort`, `createFakePort`, `MapView`, `albumRoute`, `allCountries`.
- Produces:

```ts
// globeView.ts
/** No album highlighted: every country lit, no routes. An album highlighted: only its countries and its route. */
export function globeView(data: TravelData, highlightedSlug: string | null): MapView;
export function albumsForCountry(data: TravelData, iso: string): readonly Album[];
```

`<GlobeStage data={TravelData} createPort?: CreateMapPort />` is a client component placed behind the heading and `AlbumList`. While status is `pending` or `off` it renders nothing and the page is the plain document from Task 7. When `on`: the map fills the viewport behind the content and spins; hovering or focusing an album link highlights it (`globeView(data, slug)`); leaving clears it; clicking a lit country shows that country's albums as links; each album link's label reads as a play control ("Play Sample · Asia 2026").

- [ ] **Step 1: Write failing tests:**

```ts
// globeView
it('with no highlight lights every country and draws no route', () => {});
it('with an album highlighted lights only its countries and draws only its route at full progress', () => {});
it('the Adelaide sample has no route', () => {});
it('albumsForCountry("JP") is the Asia sample; ("ZZ") is []', () => {});
// GlobeStage, with createFakePort
it('renders nothing extra when the map is off, and the album links are still there', async () => {});
it('spins and shows every country once on', async () => {});
it('focusing an album link highlights it; blurring clears it', async () => {});
it('clicking a country offers its albums', async () => { fake.clickCountry('JP'); /* link to /travel/sample-asia-2026 appears */ });
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** If `NEXT_PUBLIC_MAPBOX_TOKEN` is set in `.env.local`, check in the browser: globe turns, countries lit in orange, hover an album changes the lit set and draws its route. If no token exists yet, note that in the commit body and check the off state only.
- [ ] **Step 6:** Commit: `feat: travel globe with album highlighting`.

---

### Task 12: The scroll story

**Files:**
- Create: `components/travel/StoryStage.tsx`, `components/travel/useScrollProgress.ts`, `components/travel/storyView.ts`, `components/travel/PhotoReveal.tsx`
- Modify: `app/travel/[album]/page.tsx`, `components/travel/travel.css`
- Test: `components/travel/storyView.test.ts`, `components/travel/useScrollProgress.test.ts`, `components/travel/StoryStage.test.tsx`

**Interfaces:**
- Consumes: `buildTimeline`, `storyStateAt`, `useMapPort`, `createFakePort`, `MapView`.
- Produces:

```ts
// useScrollProgress.ts
/** 0..1 share of the element scrolled past, updated at most once per animation frame. */
export function scrollProgress(rect: { top: number; height: number }, viewportHeight: number): number;
export function useScrollProgress(ref: RefObject<HTMLElement | null>): number;
// storyView.ts
export function storyMapView(album: Album, data: TravelData, state: StoryState): MapView;   // album countries, its route at state.routeProgress, one dot per stop, activeDotId = state.stopId
```

`<StoryStage album data createPort? />` is a client component wrapping the story. When the map is `off` or `pending`, the page is the plain `StoryDocument`. When `on`, it sets `data-map="on"` on the wrapper and the CSS switches layout: a track `timeline.screens` viewport heights tall with a sticky full-viewport stage holding the map and one `PhotoReveal`. On every progress change it calls `port.setCamera(state.camera)` and `port.setView(storyMapView(...))`. `PhotoReveal` shows the photo named by `state.photoId`, scaled and positioned between the dot's screen position (`port.project`) at `open = 0` and the full viewport at `open = 1`, with the caption line and that stop's "See all" button visible at `open = 1`. While `open > 0` the map is dimmed; when `mapMode` is `corner` the map is shown small in a corner. The `StoryDocument` markup stays in the page for screen readers and is visually hidden in this mode; keyboard focus on a stop's "See all" button scrolls the story to that stop. If the status changes from `on` to `off`, `data-map` is removed and the plain document shows again at the same stop.

- [ ] **Step 1: Write failing tests:**

```ts
// scrollProgress
it('is 0 before the element reaches the top', () => { expect(scrollProgress({ top: 200, height: 5000 }, 800)).toBe(0); });
it('is 1 when the last viewport of the element is showing', () => { expect(scrollProgress({ top: -4200, height: 5000 }, 800)).toBe(1); });
it('is 0.5 halfway', () => { expect(scrollProgress({ top: -2100, height: 5000 }, 800)).toBe(0.5); });
it('is 0 for an element no taller than the viewport', () => { expect(scrollProgress({ top: 0, height: 800 }, 800)).toBe(0); });
// storyView
it('lights only the album’s countries and draws its route at the state’s progress', () => {});
it('has one dot per stop and marks the current stop active', () => {});
// StoryStage, with createFakePort
it('leaves the plain document alone when the map is off', async () => {});
it('sets data-map="on" and sends a camera and a view once on', async () => {});
it('sends a new camera when progress changes', async () => {});
it('shows the photo for the current state with its alt text', async () => {});
it('keeps every stop section in the document while the map is on', async () => {});
// Review Focus 5
it('returns to the plain document when the port reports a failure', async () => {
  fake.fail('context lost');
  /* data-map attribute gone; all StoryDocument images still in the DOM and not hidden */
});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** With a token, check in the browser on desktop and at 390 px: scroll down and back up through the Asia sample. Expected: camera follows scroll in both directions with no jumps; the photo grows out of its dot and returns to it; the map is dim and still under a photo; portrait and landscape samples are both shown whole; the gallery opens and closes without losing the scroll position.
- [ ] **Step 6:** Commit: `feat: scroll-driven album story`.

---

### Task 13: Whole-feature verification

**Files:**
- Modify only what the checks below show to be wrong.

- [ ] **Step 1:** `bun run lint && bunx tsc --noEmit && bun run test && bun run build`. Expected: all pass; `/travel` and three album pages static.
- [ ] **Step 2:** Homepage unchanged: compare the homepage's first-load JS size in the build output with `main`. Expected: equal. `grep` the built homepage chunks for `mapbox`. Expected: no match.
- [ ] **Step 3:** Run axe on `/travel` and `/travel/sample-asia-2026`, once with the map on and once with reduced motion on. Expected: 0 violations in each.
- [ ] **Step 4:** With reduced motion turned on in the OS, load both pages. Expected: plain documents, no map requested (no request to `api.mapbox.com` in the network panel).
- [ ] **Step 5:** With an invalid token in `.env.local`, load an album. Expected: the plain document, every photo present, one console warning, no error overlay.
- [ ] **Step 6:** Keyboard only, from the top of an album: reach every "See all" button, open and close a gallery, reach the next-album link. Expected: all possible, focus always visible.
- [ ] **Step 7:** `grep -rn "138\.\|\-34\." content/travel/travel.json | head`. Expected: only the public city centre and the sample Adelaide stops; nothing matching the fixture's private zone centre.
- [ ] **Step 8:** Confirm the pages are noindex (`curl -s localhost:3000/travel | grep -i robots`) and that nothing in `components/till/`, `app/sitemap.ts` or `app/page.tsx` changed (`git diff main --stat`).
- [ ] **Step 9:** Commit any fixes: `fix: travel verification findings`.
