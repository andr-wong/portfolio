import Image from 'next/image';
import { vars } from '../vars';
import { ROUTE_LABEL, ROUTE_PATH, STOPS, toXY, VIEW_BOX } from './tripRoute';

const SHOT_SIZES = '(max-width: 900px) 90vw, 560px';

// The short version of Andrew: each card is one plain sentence and one picture that shows it.
// Every fact here is from cv.md.
export default function Profile() {
  return (
    <section id="profile">
      <div className="wrap">
        <div className="secno rv">No. 01 <i></i> SHORT PROFILE</div>
        <h2 className="rv">The <span className="acc">short</span> version</h2>
        <div className="pgrid">
          <div className="card p-hero rv">
            <div className="glow" aria-hidden="true"></div>
            <div className="rig tablet" aria-hidden="true"><i className="shade"></i><div className="dev"><div className="screen"><Image src="/work/reimbursement-tablet.png" alt="" width={2360} height={1640} sizes={SHOT_SIZES} /></div></div></div>
            <div className="rig phone" aria-hidden="true">
              <i className="shade"></i>
              <div className="dev"><div className="screen">
                <Image src="/work/headcount-phone-screen.png" alt="" width={780} height={1688} sizes="220px" />
                <div className="status"><span>9:15</span><i className="island"></i><span className="batt"><i></i></span></div>
              </div></div>
            </div>
            <h3>I turn jobs people do <span className="acc">by hand</span> into software.</h3>
          </div>

          <div className="card p-floor rv" style={vars({ '--d': '1' })}>
            <div className="lab">McDonald&apos;s · JB Hi-Fi · Myer</div>
            <h3>Shift work since 2019.</h3>
            <p className="note">9 or 10/10 reviews in a row: <b>13</b></p>
            <div className="badges" id="badges" tabIndex={0} role="button" aria-label="Name badges: McDonald's crew trainer, JB Hi-Fi retail, Myer sales. Fan them out.">
              <div className="bd b1"><i></i><b>Crew Trainer</b><span>McDonald&apos;s</span></div>
              <div className="bd b2"><i></i><b>Retail</b><span>JB Hi-Fi</span></div>
              <div className="bd b3"><i></i><b>Sales, Level 4</b><span>Myer</span></div>
            </div>
          </div>

          <div className="card p-trip rv">
            <div className="lab">Oct → Nov 2026</div>
            <h3>53 days solo across Asia, planned in an app I built for it.</h3>
            <p className="note">65 commits on the road</p>
            <svg className="route" viewBox={VIEW_BOX} role="img" aria-label={ROUTE_LABEL}>
              <path className="path" d={ROUTE_PATH} />
              {STOPS.map((stop) => {
                const [x, y] = toXY(stop), [dx, dy, anchor] = stop.label;
                return (
                  <g key={stop.name} className={stop.minor ? 'minor' : undefined}>
                    <circle cx={x} cy={y} r="4" />
                    <text x={x + dx} y={y + dy} textAnchor={anchor}>{stop.name}</text>
                  </g>
                );
              })}
              <g className="plane" style={{ offsetPath: `path("${ROUTE_PATH}")` }}><path d="M-8 -3 L8 0 L-8 3 L-5 0Z" /></g>
            </svg>
          </div>

          <div className="card p-church rv" style={vars({ '--d': '1' })}>
            <div className="lab">Hope Church Adelaide</div>
            <h3>Most of what I build is for my church.</h3>
            <div className="orbit" aria-hidden="true">
              <div className="core">HOPE</div>
              <div className="sat"><span>Headcount</span></div>
              <div className="sat s2"><span>Claims</span></div>
              <div className="sat s3"><span>Setup</span></div>
            </div>
          </div>

          <div className="card p-now rv">
            <div className="lab">Adelaide · <span id="tz">ACDT</span></div>
            <p className="clock"><span id="clock">--:--</span><small>local</small></p>
            <span className="pill-next"><i></i>Next: Deloitte</span>
            <div className="sky" id="sky" aria-hidden="true"></div>
          </div>

          <div className="card p-jobs rv" style={vars({ '--d': '1' })}>
            <div className="lab">so far</div>
            <h3>Manual jobs I&rsquo;ve replaced.</h3>
            <ul>
              <li className="done">WhatsApp head counts</li>
              <li className="done">laminated checklist</li>
              <li className="done">Excel claim form</li>
              <li className="next">next: weekly driver matching</li>
            </ul>
          </div>

          <div className="card p-ask rv">
            <div className="glow" aria-hidden="true"></div>
            <h3>Got a job that&rsquo;s still done by hand?</h3>
            <a href="#talk">Tell me about it ›</a>
          </div>

          <div className="card p-next rv" style={vars({ '--d': '1' })}>
            <div className="say">
              <div className="lab">right now</div>
              <h3>Graduated in 2026, starting at Deloitte, still building for church.</h3>
            </div>
            <pre aria-hidden="true"><code id="pcode">
              <span className="n">1</span><span className="kw">const</span> next = jobs{'\n'}
              <span className="n">2</span>{'  '}.filter(j =&gt; j.<span className="kw">doneByHand</span>){'\n'}
              <span className="n">3</span>{'  '}.sort(byHoursSaved){'\n'}
              <span className="n">4</span>{'\n'}
              <span className="n">5</span><span className="kw">for</span> (<span className="kw">const</span> job <span className="kw">of</span> next) {'{'}{'\n'}
              <span className="n">6</span>{'  '}<span className="kw">await</span> build(job){'\n'}
              <span className="n">7</span>{'}'}
            </code></pre>
          </div>
        </div>
      </div>
    </section>
  );
}
