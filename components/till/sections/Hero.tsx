import { vars } from '../vars';

// Spreadsheet backdrop, headline, and the receipt that prints itself.
export default function Hero() {
  return (
    <>
    <header className="hero" id="top">
      <div className="sheet" id="sheet" aria-hidden="true"><div className="cols" id="cols"></div><div className="rows" id="rows"></div><div className="sel" id="sel"></div></div><div className="glow"></div>
      <div className="wrap">
        <div className="hero-row">
          <div>
            <div className="namebox rv in"><b id="cell">A1</b><span>fx</span><i id="fx">=SUM(jobs_by_hand)</i></div>
            <div className="kicker rv in">Software engineer · Adelaide · <span id="clock">--:--</span></div>
            <h1 className="h1v5"><span className="ln"><span style={vars({ '--d': '0' })}>Andrew Wong.</span></span><span className="ln"><span style={vars({ '--d': '1' })}>Jobs done by</span></span><span className="ln"><span style={vars({ '--d': '2' })}><span className="hx">hand</span> <em className="app">app.</em></span></span></h1>
            <p className="lede rv in" style={vars({ '--d': '3' })}>I find the job someone is still doing by hand, and make it the computer&apos;s problem.</p>
            <p className="sub rv" style={vars({ '--d': '4' })}>Computer Science (AI) at Adelaide University, coursework done in 2026. Before that: one semester of mechanical engineering, and years of retail and kitchen shifts doing those jobs by hand myself.</p>
            <div className="cta rv" style={vars({ '--d': '5' })}><a className="btn" href="#projects">See the work ›</a><a className="ico" href="https://github.com/andr-wong" target="_blank" rel="noopener" aria-label="GitHub">GH</a><a className="ico" href="https://linkedin.com/in/andrwong" target="_blank" rel="noopener" aria-label="LinkedIn">in</a><a className="ico" href="#talk" aria-label="Send me a message">@</a></div>
          </div>
          <div className="till rv in" id="till">
            <div className="slot"><b></b></div>
            <div className="hang"><div className="tilt" id="tilt">
              <div className="feed" id="feed">
                <div className="paper" id="paper">
                  <div className="rc-head"><div className="av">AW</div><strong>ANDREW WONG</strong><small>SOFTWARE ENGINEER · ADELAIDE SA</small></div>
                  <hr className="rule" />
                  <div className="meta"><span id="date">--/--/----</span><span>BSC COMP SCI (AI)</span></div>
                  <hr className="rule" />
                  <div className="row"><span>Apps deployed for my church</span><b>×3</b></div>
                  <div className="row"><span>Automated tests written</span><b>600+</b></div>
                  <div className="row"><span>PRs merged in two weeks</span><b>29</b></div>
                  <div className="row"><span>Days on a trip app I wrote</span><b>53</b></div>
                  <div className="row"><span>Commits made on that trip</span><b>65</b></div>
                  <div className="row"><span>Detector AUROC, public</span><b>.9101</b></div>
                  <div className="row"><span>CSC × UPC Hackathon</span><b>2ND</b></div>
                  <hr className="rule" />
                  <div className="row"><span>9 or 10/10 reviews in a row</span><b>13</b></div>
                  <div className="row"><span>Rows typed by hand</span><b>0</b></div>
                  <hr className="rule" />
                  <div className="total"><span>TOTAL</span><em>HIRED</em></div>
                  <div className="tiny">GST checked: total ÷ 11 ✓</div>
                  <div className="barcode"></div>
                  <div className="thanks">KEEP FOR YOUR RECORDS</div>
                  <div className="stamp" id="stamp">APPROVED<small>BY THE APP</small></div>
                </div>
              </div>
            </div></div>
            <button className="reprint" id="reprint" type="button">↻ REPRINT</button><button className="reprint tear" id="tear" type="button">✂ TEAR OFF</button><span className="gust" id="gust">WIND <i></i></span><div className="hint2">drag it · fling it · yank down to tear · scroll fast</div><div className="hint2 touch">swipe it sideways · tap it · scroll fast</div>
          </div>
        </div>
      </div>
    </header>
    </>
  );
}
