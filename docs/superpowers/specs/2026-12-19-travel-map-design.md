# Travel map page: design

Date: 2026-12-19. Status: approved by Andrew, 2026-12-19.

Lines marked **(call)** are choices Claude made that Andrew has not been asked about. Everything else was said or agreed by Andrew in the conversation.

## Why

Andrew wants a page for anyone curious about what he does outside work: taking photos and travelling. It should be a "very cool" interactive world map that animates further the more you scroll, and it should be "the best of the best way to show my photos". There are hundreds of photos, all in his iCloud Photos library.

A stranger should leave thinking "this person has a good eye and has been places". The photos are the main event. The map creates the anticipation and ties them together.

The site currently has no personal page. The homepage is the receipt page in `components/till/`; the old Work/Personal toggle in `components/bento/` is no longer rendered.

## Goals

- A spinning globe showing every country Andrew has photos from, as the front door.
- Albums, one per holiday (plus one for Adelaide). A visitor picks an album and presses play, and the map shows only that album's places; scrolling then drives the camera from the globe down to where the photos were taken, in the order he travelled.
- Hero photos shown full screen, opening out of the spot on the map where they were taken.
- A fuller gallery per place for visitors who want more than the heroes.
- Andrew chooses and captions photos in the Apple Photos app, not in code. Adding a trip later means adding to an album and re-running one script.
- The homepage stays as fast as it is today.

## Non-goals

- No upload screen, admin page or CMS. The script is the only way photos get in.
- No comments, likes, sharing buttons or per-photo pages.
- No video.
- No "by hand" mode and no light theme on this page. **(call)** The root layout applies a stored light or dark mode site-wide; this page opts out and is always dark.
- No change to the homepage beyond the links into the new page.

## Anti-goals (failure even if it works)

- The map upstages the photos: too much motion, labels or decoration while a photo is on screen. Andrew has rejected "too much going on" before (see `.impeccable.md`).
- It looks like a stock Mapbox story. The map must be restyled into the site's own look.
- It reveals where Andrew lives, or publishes exact coordinates of private places.
- It slows the homepage, or is unusable on a phone.
- Photos that look soft, over-compressed or badly cropped.

## Approaches considered

- A. Drawn globe from bundled country outlines. Fits the site, no map provider, no security change. Rejected: it can show countries and city dots but cannot descend to the place a photo was taken.
- **B. Heavily restyled Mapbox, starting as a globe (chosen by Andrew).** Mapbox GL JS can open in globe view and fly continuously down to street level with 3D terrain, so it gives A's opening and real detail. Cost: a Mapbox account and token, looser security headers, a large library, and a fallback for devices that can't run it.
- C. Flat paper-style map that pans and zooms. Lightest and quickest. Rejected: least impact.
- A fully 3D textured globe (three.js) was dropped early: heavy, and it competes with the photos.

## The design

### Where it lives

- `/travel` is the globe with the album picker. Each album has its own address, `/travel/<album>`, so a holiday can be linked to directly. **(call)**
- Entry points **(call)**: the "53 days solo across Asia" card in `components/till/sections/Profile.tsx` becomes a link to the Asia album, and the homepage nav and menu get a "Travel" item. Every travel page links back to the homepage.
- Added to `app/sitemap.ts`, with their own titles, descriptions and link-preview images.

### What the visitor sees

**The globe (`/travel`)**

```
dark globe in the site's ink and orange, turning slowly on its own,
every country with photos lit, drag to spin it
a short heading and counts (countries, photos)
a row of albums:  [ Asia 2026 · 53 days ▶ ]  [ <other holiday> ▶ ]  [ Adelaide ▶ ]
```

- Pointing at an album lights only its countries and draws its route on the globe. Choosing a lit country on the globe offers the albums that include it. **(call)**
- Pressing play on an album opens that album's story.

**An album's story (`/travel/<album>`)**

```
start       the globe, now showing only this album's countries and route,
            album title, dates and length in days
scroll      camera dives toward the first stop, tilts, terrain rises
arrive      camera settles on the spot a hero photo was taken,
            an orange dot pulses there, the map dims,
            the photo opens from that dot to full screen
scroll      that stop's other hero shots pass one at a time,
            the map shrinks to a small corner view showing where you are
            [ see all 48 from Kyoto ]
scroll      the photo closes back into its dot, the camera lifts off
            and follows the route to the next stop
end         camera pulls back to the globe with the whole route drawn,
            links to the next album and back to all albums
```

- **Play starts it, scroll is the playhead.** After play, camera position is tied to scroll position, so scrolling further moves it further and scrolling back reverses it. It is not a set of one-shot animations, and it does not run on its own. **(call: Andrew said both "animates further as I scroll" and "press play"; this reads play as the way in. An optional hands-free mode that scrolls for the visitor is not in this version.)**
- **Albums.** A holiday album's route starts and ends at Adelaide, shown only as a dot. Its "days" is the trip's length, set per album so the Asia album reads 53 to match the homepage. Albums are independent: no route is ever drawn from one holiday to another.
- **The Adelaide album** has no route. Its stops are places around the city and state. See Privacy for where its photos are pinned.
- **Stops.** A stop is a group of an album's photos taken close together in place and time (roughly a city or area on one visit). The story visits stops in date order. A stop with no hero photos is passed along the route without pausing.
- **Photo treatment.** Full screen, whole photo visible (no cropping of the subject), nothing on top except one caption line in a corner: place, month and year, and an optional sentence. No frames or cards. The map dims and stops moving while a photo is up.
- **Gallery.** "See all N" opens that stop's full set as a grid over the page; choosing one shows it large, with next and previous. Closing returns to the same scroll position. **(call: an overlay, not separate pages. The open stop is reflected in the URL so a gallery can be linked to; individual photos cannot.)**
- **Look.** The site's warm ink (`#121110`), paper (`#f2eee4`) and single orange accent (`#ff6a3d`), Bricolage Grotesque and JetBrains Mono. Map style: dark land and water in ink tones, thin paper-coloured borders and coastlines, sparse labels in the mono font, orange for the route, dots and lit countries only. The map style is kept in the repo rather than only in Mapbox Studio, so it is versioned. **(call)**

### Fallback

Shown when WebGL isn't available, when the visitor has reduced motion turned on, or when the map fails to load. `/travel` becomes a plain list of albums with a still picture of the globe. An album becomes its stops and photos in the same order as a plain scrolling page, with a still picture of its route at the top and each stop headed by its place and date. The gallery works the same. No photo is reachable only through the map.

### Photo workflow

1. In Apple Photos, Andrew keeps a folder (working name "Portfolio") with one album per holiday and one for Adelaide. The album's name is its title on the site. **(call)**
2. Hero photos: Andrew will say which ones later. The data has a hero flag per photo, set from a plain list in the repo that he or Claude edits; if he later prefers to mark them in Photos, the script can read a "heroes" album into the same flag. Nothing else in the design depends on which. **(call)**
3. A photo's caption in Photos becomes its sentence on the site. **(call)**
4. He runs one script on his Mac. It:
   - reads the albums from the Photos library, including date, coordinates, the place names Photos has already worked out and caption (intended tool: `osxphotos`; the builder confirms it against the current library format);
   - converts each photo to web formats at several widths, with all embedded metadata stripped from the output files;
   - uploads the files to storage;
   - writes the data file in the repo describing every album, stop and photo.
5. He commits the data file and deploys. The pages are built from it.

The script is safe to re-run: unchanged photos are not re-uploaded, and photos removed from an album are removed from the data file. A small per-album settings file holds what photos can't tell us: the album's dates and length in days, its order on the page, and whether it has a route.

### Privacy

- Uploaded files carry no location or camera metadata.
- Coordinates in the published data file are rounded so they identify a neighbourhood, not a building. **(call: about 100 m.)**
- Andrew has good photos in Adelaide and wants them shown, in their own album rather than as a stop on a holiday.
- Configurable private zones, more than one allowed (home, family, church), kept out of the repo. A photo taken inside one is still shown, but pinned to the city centre and never to where it was taken; the camera does not descend below city level for a pinned photo. Photos taken at public places in Adelaide (a beach, the hills) keep their rounded location. **(call)**
- Photos with no location (for example from a separate camera) are listed by the script so Andrew can assign a place by hand in a small overrides file; they are not silently dropped.

### Storage and delivery

- Photos live in Vercel Blob (public store), not in git. **(call)** The upload step sits behind one small interface so the host can be swapped, and the script prints the total size and file count on every run and stops with a clear message if a configured size budget is exceeded. **(call)**
- The script pre-generates every size, and the page uses plain responsive images pointing at those files. Photos do not go through Next's on-demand image optimiser, because hundreds of photos at several sizes would run into its usage limits. **(call)**
- Loading: only the photo on screen and the next one are fetched at full size; everything else loads as it approaches. Each photo has a tiny blurred placeholder stored in the data file.
- The Mapbox library is loaded only on `/travel`, in the browser, after the page's first paint.

### Security headers

`next.config.ts` currently allows images and connections from the site itself only. This page needs the Mapbox hosts (tiles, API, telemetry or telemetry turned off), blob workers, and the Blob store's host for images. The builder takes the exact list from Mapbox's current documentation and adds nothing wider than required. If Next allows it cleanly, the looser policy applies to `/travel` only and the rest of the site keeps today's policy. **(call)**

### Secrets

- Mapbox public token in an environment variable, restricted in the Mapbox dashboard to the site's domains. Andrew creates the account and token.
- The storage write token is used only by the script on Andrew's Mac and is never in the repo or the deployed site.

### Data file

One generated JSON file in the repo, validated when the site builds so a malformed file fails the build with a clear message. It holds, per album: title, address, dates, length in days, countries, whether it has a route, ordered stop ids; per photo: id, file URLs by width, width and height, placeholder, date taken, rounded coordinates, country, place name, hero flag, caption; and per stop: name, country, date range, centre point, ordered photo ids. Countries, route and counts shown on the page are all derived from it. If the file grows too large to send to the browser whole, gallery-only photos are split out per stop and fetched when a gallery opens; hero and stop data stay in the first load. **(call)**

### Code organisation

Follows the repo's conventions: small focused files, immutable data, tests first. The page gets its own folder under `components/` and its own stylesheet; it reuses the site's colour and font tokens but not the receipt engine. The parts that are pure logic and must be unit-tested without a browser or a map:

- grouping an album's photos into stops and ordering them;
- working out which countries and route belong to an album, and the all-albums set for the globe;
- coordinate rounding and private-zone pinning;
- data file validation;
- turning scroll progress into a camera position and a "which photo, how open" state.

The Mapbox map itself is wrapped behind a thin interface so it can be faked in tests.

## Testing and acceptance

- Unit tests for the four pieces of logic above, and for the script's handling of re-runs and photos without a location.
- Component tests for the fallback page and the gallery (keyboard: arrows move, Escape closes, focus returns).
- Checked by hand in a real browser on desktop and a phone: scrolling forward and back is smooth and reversible, photos are sharp, the map is quiet under photos.
- Accessibility: every photo has alt text (caption, or place and date when there is no caption); the whole story is reachable by keyboard and screen reader through the fallback structure; axe reports no violations.
- Homepage performance numbers do not get worse.
- No published coordinate falls inside a private zone.

## Build order

Andrew asked for dummies first. Phase 1 builds everything against sample albums: placeholder photos with made-up dates, places and captions, clearly fake, checked into the repo as test data, with the upload step and the Photos export faked. Phase 2 starts when the items below exist: run the script on the real library, then tune photo quality, stop grouping, hero counts and camera moves by eye on the real photos. The live map cannot be seen without a Mapbox token, so that is the first thing needed; until then the map is developed against its test stand-in.

## Needed from Andrew

None of these block phase 1 except the token for seeing the real map.


- A Mapbox account and a public token.
- The "Portfolio" folder of albums in Photos, with originals downloaded to the Mac, and the list of hero photos.
- Permission for the script to read the Photos library on his Mac.
- The private zones (home and any others), kept out of the repo.
- A Vercel Blob store on the portfolio project.

## Left to the builder

- Exact camera paths, timings and easing; how many hero photos a stop shows before it feels long.
- The thresholds for grouping photos into stops.
- Image formats, widths and quality settings, judged by eye on real photos.
- The exact map style, within the look described above.
- Whether the still route picture in the fallback is generated by the script or drawn from the data.
- The Next.js specifics, read from `node_modules/next/dist/docs/` as `AGENTS.md` requires.
