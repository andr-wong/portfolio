import Image from 'next/image';
import Link from 'next/link';
import { vars } from '../vars';

// Project cards. Cards only link where there is something public to open.
export default function Retired() {
  return (
    <>
    <section id="projects">
      <div className="wrap">
        <div className="secno rv">No. 02 <i></i> REPLACED</div>
        <h2 className="rv">Replaced by <span className="acc">software</span></h2>
        <p className="h2sub rv" style={vars({ '--d': '1' })}>Each one started as somebody&apos;s manual job.</p>
        <div className="projects">
          <a className="proj rv" href="https://hcf-reimbursement-portal.vercel.app" target="_blank" rel="noopener"><div className="pic"><Image src="/work/reimbursement.png" alt="" width={1280} height={800} sizes="(max-width: 900px) 100vw, 700px" /></div><div className="was">replaces: <span className="x">a fixed Excel form and receipts emailed around</span></div><h3>Reimbursement Portal <em>DEPLOYED</em></h3><p>Claude reads the store, date, total and GST off a photo. Sent claims lock, in the database, not just the UI.</p><div className="fact"><span><b>~560</b>tests</span><span><b>4</b>access levels</span><span><b>5</b>claim states</span></div><div className="foot"><div className="chips"><span>Next.js</span><span>Supabase</span><span>Claude API</span><span>Vitest</span></div><span className="go">Open app <i>↗</i></span></div></a>
          <Link className="proj rv" href="/work/headcount" style={vars({ '--d': '1' })}><div className="pic"><Image src="/work/headcount.png" alt="" width={1280} height={800} sizes="(max-width: 900px) 100vw, 700px" /></div><div className="was">replaced: <span className="x">attendance typed into WhatsApp by hand</span></div><h3>Headcount <em>LIVE</em></h3><p>Still writes the WhatsApp message, so nobody had to change how they work. Reads the three old formats so the switch was invisible.</p><div className="fact"><span><b>~10</b>people a week</span><span><b>29</b>PRs in 2 weeks</span><span><b>3</b>roles</span></div><div className="foot"><div className="chips"><span>Vanilla JS</span><span>Supabase</span><span>Edge Functions</span></div><span className="go">Case study <i>→</i></span></div></Link>
          <div className="proj rv"><div className="pic"><div className="mini-sst" id="miniSst"></div></div><div className="was">replaced: <span className="x">a laminated paper checklist</span></div><h3>Sunday Setup Checklist <em>LIVE</em></h3><p>A tick on one phone shows on every phone in about a second. Resets Monday midnight, Adelaide time, and knows which bins go out.</p><div className="fact"><span><b>~1s</b>sync</span><span><b>49</b>tests</span><span><b>0</b>paper</span></div><div className="foot"><div className="chips"><span>Workers</span><span>Durable Objects</span><span>WebSockets</span><span>Playwright</span></div></div></div>
          <div className="proj rv" style={vars({ '--d': '1' })}><div className="pic"><div className="mini-pass"><div className="pass"><div className="main"><div className="sm">PASSENGER</div><div className="big">A. WONG</div><div className="grid"><span className="sm">DAYS</span><span className="sm">COMMITS</span><span className="sm">ON THE ROAD</span><b>53</b><b>268</b><b>65</b></div></div><div className="stub"><span className="sm">SOLO · ASIA</span><b>OCT</b><span className="sm">OFFLINE-FIRST</span></div></div></div></div><div className="was">built for: a 53-day solo trip</div><h3>Trip Planner</h3><p>Hour-by-hour itinerary, gate and seat details, check-in reminders. Family got an invite-only view with &quot;I&apos;m safe&quot; check-ins.</p><div className="fact"><span><b>53</b>days</span><span><b>268</b>commits</span><span><b>65</b>on the trip</span></div><div className="foot"><div className="chips"><span>Cloudflare Pages</span><span>D1</span><span>Web Push</span></div></div></div>
          <Link className="proj rv" href="/work/mapster"><div className="pic"><canvas id="pmap"></canvas><div className="poster">JAZZ ON THE LAWN<small>SAT 7PM · FREE<br />ELDER PARK</small></div><div className="vision" id="vision"></div></div><div className="was">replaced: <span className="x">six event websites</span></div><h3>Mapster <em>2ND</em></h3><p>100+ events from six live sources on one map. OpenAI Vision reads photos of paper posters.</p><div className="fact"><span><b>100+</b>events</span><span><b>6</b>sources</span><span><b>2nd</b>CSC × UPC</span></div><div className="foot"><div className="chips"><span>SvelteKit</span><span>FastAPI</span><span>Mapbox</span></div><span className="go">Case study <i>→</i></span></div></Link>
          <div className="proj rv" style={vars({ '--d': '1' })}><div className="pic"><canvas id="proute"></canvas></div><div className="was">replaces: <span className="x">matching drivers to passengers by hand, weekly</span></div><h3>HCF Transport Calculator <em className="wip">BUILDING</em></h3><p>High-priority passengers first, then everyone else routed by total distance with Dijkstra.</p><div className="fact"><span><b>Dijkstra</b>routing</span><span><b>OSRM</b>roads</span></div><div className="foot"><div className="chips"><span>Next.js 16</span><span>MapLibre</span><span>Supabase</span></div></div></div>
          <div className="proj rv"><div className="pic">
            <svg className="chart" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
              <line className="ax" x1="40" y1="240" x2="390" y2="240" /><line className="ax" x1="40" y1="10" x2="40" y2="240" />
              <text className="gl" x="34" y="18" textAnchor="end">1.0</text><text className="gl" x="34" y="129" textAnchor="end">.80</text><text className="gl" x="34" y="240" textAnchor="end">.60</text>
              <line className="fix" x1="250" y1="20" x2="250" y2="240" /><text className="gl" x="256" y="34">defang fix</text>
              <path className="ln" d="M50 82 L90 79 L130 83 L170 80 L210 82 L250 81 L300 63 L370 60" />
              <circle className="pt" cx="370" cy="60" r="5" />
              <text className="lb" x="372" y="46" textAnchor="end">0.9101</text>
              <text className="lb m" x="52" y="100">stuck at 0.877</text>
              <g className="ghost"><circle cx="300" cy="17" r="5" /><text x="292" y="21" textAnchor="end">0.988 · leaked labels</text><line className="cut" x1="160" y1="17" x2="306" y2="17" /></g>
              <g className="ghost b"><circle cx="330" cy="226" r="5" /><text x="322" y="230" textAnchor="end">0.61 · bigger model, new domains</text><line className="cut" x1="118" y1="226" x2="336" y2="226" /></g>
            </svg>
            </div><div className="was">stuck at: <span className="x">0.877 AUROC</span></div><h3>AI Text Detector <em>HD</em></h3><p>Invisible Unicode and look-alike letters were reaching the model uncleaned. Cleaning the input took the public score to 0.9101. A 0.988 result was discarded as a data leak.</p><div className="fact"><span><b>.9101</b>AUROC</span><span><b>5</b>versions</span><span><b>4</b>in the team</span></div><div className="foot"><div className="chips"><span>PyTorch</span><span>Transformers</span><span>scikit-learn</span></div></div></div>
          <div className="proj rv" style={vars({ '--d': '1' })}><div className="pic"><canvas id="roll"></canvas></div><h3>Piano Model <em className="wip">UNI</em></h3><p>An LSTM with self-attention that writes 60 seconds of piano from a seed MIDI file, trained on 400 files from the MAESTRO dataset.</p><div className="fact"><span><b>7.1M</b>parameters</span><span><b>60s</b>of piano</span><span><b>400</b>training files</span></div><div className="foot"><div className="chips"><span>Python</span><span>PyTorch</span></div></div></div>
        </div>
      </div>
    </section>
    </>
  );
}
