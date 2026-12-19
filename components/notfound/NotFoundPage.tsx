import Link from 'next/link';
import { FONT_VARS } from '../till/fonts';
import { vars } from '../till/vars';
import MissingPath from './MissingPath';
import '../till/till.css';
import '../till/mobile.css';
import './notfound.css';

// The 404, in the homepage's design: a receipt for a page that isn't there, stamped VOID.
export default function NotFoundPage() {
  return (
    <div className={`v7 nf ${FONT_VARS}`} data-by="app" data-acc="orange">
      <nav className="solid"><div className="wrap">
        <Link className="logo" href="/">Andrew Wong <i>.</i></Link>
        <a className="btn solid nf-cv" href="/andrew-wong-resume.pdf" target="_blank" rel="noopener">Résumé</a>
      </div></nav>
      <main className="hero">
        <div className="grid-bg" aria-hidden="true"></div><div className="glow" aria-hidden="true"></div>
        <div className="wrap">
          <div className="hero-row">
            <div>
              <div className="kicker">Error 404 · Page not found</div>
              <h1><span className="ln"><span style={vars({ '--d': '0' })}>Nothing</span></span><span className="ln"><span style={vars({ '--d': '1' })}>to claim <em className="acc">here.</em></span></span></h1>
              <p className="lede">This page doesn&apos;t exist. The link may be old, or the page was moved.</p>
              <div className="cta">
                <Link className="btn solid" href="/">Back to the homepage ›</Link>
                <Link className="btn" href="/#projects">See the work</Link>
              </div>
            </div>
            <div className="nf-till" aria-hidden="true">
              <div className="slot"><b></b></div>
              <div className="nf-feed">
                <div className="nf-paper">
                  <div className="rc-head"><div className="av">AW</div><strong>ANDREW WONG</strong><small>SOFTWARE ENGINEER · ADELAIDE SA</small></div>
                  <hr className="rule" />
                  <div className="meta"><span>ERR 404</span><span>NO SALE</span></div>
                  <hr className="rule" />
                  <div className="row"><span>Page asked for</span><b><MissingPath /></b></div>
                  <div className="row"><span>Pages found</span><b>0</b></div>
                  <div className="row"><span>Rows typed by hand</span><b>0</b></div>
                  <hr className="rule" />
                  <div className="total"><span>TOTAL</span><em>NOT FOUND</em></div>
                  <div className="tiny">Nothing charged. Nothing found.</div>
                  <div className="barcode"></div>
                  <div className="thanks">TRY THE HOMEPAGE</div>
                  <div className="stamp nf-stamp">VOID</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
