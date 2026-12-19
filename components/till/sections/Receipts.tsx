import Image from 'next/image';
import { vars } from '../vars';

// The evidence, as a bento grid. Spreadsheet, SQL and checklist contents are illustrations.
export default function Receipts() {
  return (
    <>
    <section id="profile">
      <div className="wrap">
        <div className="secno rv">No. 01 <i></i> RECEIPTS</div>
        <h2 className="rv">The <span className="acc">receipts</span></h2>
        <p className="h2sub rv" style={vars({ '--d': '1' })}>Most of it started with someone at church doing a job a computer should be doing.</p>
        <div className="bento">
          <div className="card c-ba rv" id="baCard">
            <div className="ba" id="ba">
              <div className="after"><Image src="/work/reimbursement.png" alt="Reimbursement portal" width={1280} height={800} sizes="(max-width: 900px) 100vw, 700px" /></div>
              <div className="before">
                <div className="xl-bar">▦ claims_FINAL_v3 (2).xlsx <i>· mock-up</i></div>
                <table className="xl"><tbody>
                  <tr><td></td><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th></tr>
                  <tr><td>1</td><td><b>Date</b></td><td><b>Item</b></td><td><b>Amount</b></td><td><b>GST</b></td><td><b>Dept</b></td></tr>
                  <tr><td>2</td><td>03/02</td><td>Bunnings</td><td>$84.20</td><td>$7.65</td><td>Youth</td></tr>
                  <tr><td>3</td><td>04/02</td><td className="hand">snacks??</td><td>$31.00</td><td className="bad">#REF!</td><td></td></tr>
                  <tr><td>4</td><td>04/02</td><td>Officeworks</td><td className="hl">$112.9</td><td>$10.26</td><td>Admin</td></tr>
                  <tr><td>5</td><td>09/02</td><td className="hand">receipt emailed to 3 ppl</td><td></td><td className="bad">#VALUE!</td><td>?</td></tr>
                  <tr><td>6</td><td>11/02</td><td>Kmart</td><td>$46.00</td><td className="hl">$4.60</td><td>Kids</td></tr>
                  <tr><td>7</td><td>12/02</td><td>Woolies</td><td>$58.35</td><td>$5.30</td><td>Youth</td></tr>
                  <tr><td>8</td><td></td><td></td><td className="bad">=SUM(C2:C6</td><td></td><td></td></tr>
                </tbody></table>
                <div className="sticky">who approved row 5?? ask Sunday</div>
              </div>
              <div className="handle"><b>⇆</b></div>
              <span className="tag l">BEFORE</span><span className="tag r">AFTER</span>
            </div>
            <div className="txt"><div className="lab">Reimbursement portal · ~560 tests</div><h3>Photo in. The church&apos;s exact Excel form out.</h3></div>
          </div>

          <div className="card c-words rv" style={vars({ '--d': '1' })}>
            <div className="floaty" id="floaty"></div>
            <div className="lab">Replaced, or next in line</div>
            <h3>Jobs nobody should be doing by hand</h3>
          </div>

          <div className="card c-tally rv" style={vars({ '--d': '2' })} id="tally">
            <div className="lab">Headcount · pull requests merged in two weeks</div>
            <div className="tally-row">
              <div className="marks" id="marks"><svg viewBox="0 0 300 44" preserveAspectRatio="xMinYMid meet" id="marksvg"></svg><span className="num" id="tnum">0</span></div>
            </div>
            <div className="lab" style={vars({ 'color': 'var(--muted)' })}>About 10 people use it every week. Up to 6 can count one service together.</div>
          </div>

          <div className="card c-code rv">
            <div className="lab">How a claim reads itself</div>
            <h3>Cheap model first. The strong one only when it&apos;s unsure.</h3>
            <div className="code" id="code"></div>
          </div>

          <div className="card c-sync rv" style={vars({ '--d': '1' })} id="sync">
            <div className="lab">Sunday Setup Checklist · 49 tests</div>
            <h3>The laminated checklist, now on every phone</h3>
            <span className="reset" id="reset">MON 00:00 RESET</span>
            <div className="phones">
              <div className="ph" id="phA"></div>
              <div className="wire"><small>~1s</small><i id="zip"></i></div>
              <div className="ph" id="phB"></div>
            </div>
          </div>

          <div className="card c-auroc rv">
            <div className="lab">AI text detector · High Distinction</div>
            <h3>Five versions and one preprocessing bug</h3>
            <p className="why">Invisible Unicode and look-alike letters were reaching the model uncleaned. A &quot;defang&quot; step fixed it. Two shortcuts that looked better got binned.</p>
            <svg className="chart" viewBox="0 0 400 260" preserveAspectRatio="xMaxYMax meet">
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
          </div>

          <div className="card c-trip rv" style={vars({ '--d': '1' })} id="trip">
            <div className="lab">Trip planner · Oct–Nov 2026</div>
            <h3>53 days solo across Asia, on an app I wrote</h3>
            <div className="days" id="days"></div>
            <div className="trip-foot"><span>Day <b id="dayn">1</b></span><span>268 commits · 65 on the road</span></div>
          </div>

          <div className="card c-pin rv">
            <div className="road"></div><div className="ring"></div>
            <svg className="pin" viewBox="0 0 64 84"><path d="M32 2C16 2 4 14 4 30c0 20 28 50 28 50s28-30 28-50C60 14 48 2 32 2Z" fill="var(--acc)" /><circle cx="32" cy="30" r="17" fill="#121110" /><text x="32" y="36" textAnchor="middle" fill="#fff" fontWeight="800" fontSize="15">2nd</text></svg>
            <div className="lab">Mapster · CSC × UPC 2025</div>
            <h3>Hackathon runner-up</h3>
          </div>

          <div className="card c-piano rv" style={vars({ '--d': '1' })}>
            <div className="lab">LSTM + self-attention · 7.1M params</div>
            <h3>It writes 60 seconds of piano</h3>
            <canvas id="roll"></canvas>
          </div>

          <div className="card c-ask rv" style={vars({ '--d': '2' })}>
            <h3>Someone on your team still doing it by hand?</h3><a className="copy" href="#talk">Lodge a claim</a>
          </div>

          <div className="card c-log rv">
            <div className="lab">Headcount · changelog</div>
            <h3>Release notes write themselves from the commits</h3>
            <div className="feed-list"><ul id="log"></ul></div>
          </div>

          <div className="card c-sec rv" style={vars({ '--d': '1' })} id="sec">
            <div className="lab">Security review · reimbursement portal · fixed</div>
            <h3>Sent claims are locked. A review found a way round it.</h3>
            <div className="diff" id="diff" tabIndex={0} role="group" aria-label="Policy fix, as a diff"><div className="hd"><span>policies.sql (sketch)</span><b>closed</b></div></div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}
