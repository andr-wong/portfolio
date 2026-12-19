import { vars } from '../vars';

// Retail and kitchen jobs as time cards.
export default function DayJobs() {
  return (
    <>
    <section id="shifts">
      <div className="wrap">
        <div className="secno rv">No. 04 <i></i> DAY JOBS</div>
        <h2 className="rv">Before the code, I did the <span className="acc">jobs</span></h2>
        <p className="h2sub rv" style={vars({ '--d': '1' })}>Rosters, reconciliations, scan counts, sale tickets for a whole floor. It&apos;s why I notice them.</p>
        <div className="shifts rv" tabIndex={0} role="group" aria-label="Day jobs, scrolls sideways on small screens">
          <div className="tcard" style={vars({ '--r': '-2deg', '--d': '0' })}><div className="hole"></div><header><small>TIME CARD · OCT 2024 – NOW</small><strong>Myer</strong><span>Sales &amp; customer service, Level 4</span></header><ul><li>End-of-day register reconciliation and variance reports</li><li>Break roster for the whole floor</li><li>Sale tickets for the entire floor, up before close</li></ul><div className="st">13 IN A ROW<small>9 OR 10/10 REVIEWS</small></div></div>
          <div className="tcard" style={vars({ '--r': '1.5deg', '--d': '1' })}><div className="hole"></div><header><small>TIME CARD · MAY 2024 – NOW</small><strong>JB Hi-Fi</strong><span>Retail team member</span></header><ul><li>Matched people to tech that suited them</li><li>Problems that crossed departments, under time pressure</li></ul></div>
          <div className="tcard" style={vars({ '--r': '-1deg', '--d': '2' })}><div className="hole"></div><header><small>TIME CARD · SUMMER 22/23</small><strong>Myer</strong><span>Fulfilment &amp; operations</span></header><ul><li>Packed and dispatched online orders</li><li>Ran click and collect</li><li>Helped with a multi-level refurbishment</li></ul></div>
          <div className="tcard" style={vars({ '--r': '2deg', '--d': '3' })}><div className="hole"></div><header><small>TIME CARD · 2019 – 2022</small><strong>McDonald&apos;s</strong><span>Kitchen hand</span></header><ul><li>Ran the kitchen at peak, a few hundred covers an hour</li><li>Trained new starters on procedures and food safety</li></ul><div className="st">PROMOTED<small>CREW → TRAINER</small></div></div>
        </div>
        <div className="catch rv">
          <div className="scan" id="scan" tabIndex={0} role="group" aria-label="Scan count, scrolls sideways on small screens"></div>
          <div><div className="lab fav">Favourite catch</div><h3>The coffee machines that weren&apos;t missing</h3><p>A scan count across several floors showed a big variance. I traced it to a batch of coffee machines scanned under the wrong code, and several thousand dollars of stock turned back up.</p></div>
        </div>
      </div>
    </section>
    </>
  );
}
