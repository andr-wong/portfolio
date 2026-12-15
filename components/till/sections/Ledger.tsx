import { vars } from '../vars';

// Year-by-year timeline.
export default function Ledger() {
  return (
    <>
    <section id="journey">
      <div className="wrap">
        <div className="secno rv">No. 05 <i></i> LEDGER</div>
        <h2 className="rv">The <span className="acc">ledger</span></h2>
        <p className="h2sub rv" style={vars({ '--d': '1' })}>What got retired, and what is about to be.</p>
        <div className="tl" id="tl">
          <div className="rail"></div><div className="fill" id="fill"></div>
          <div className="yr"><span className="dot"></span><div className="yh">2026</div><p>All coursework done. Reimbursement portal deployed, setup checklist live, 29 Headcount PRs in a fortnight, and 53 days across Asia on my own trip app. Now building the church its own iOS and Android app.</p>
            <div className="ledger rv"><div><span className="x">Excel claim form, receipts by email</span><b>Reimbursement Portal</b></div><div><span className="x">Laminated paper checklist</span><b>Setup Checklist</b></div><div><span className="x">A $150/month app it can&apos;t change</span><b>Hope Adelaide app (building)</b></div></div></div>
          <div className="yr"><span className="dot"></span><div className="yh">2025</div><p>Mapster took 2nd at the CSC × UPC hackathon. A High Distinction for the AI text detector, and a piano model that writes its own music.</p>
            <div className="ledger rv"><div><span className="x">Six event websites</span><b>Mapster</b></div><div><span className="x">Weekly driver matching</span><b>HCF Transport Calculator (building)</b></div></div></div>
          <div className="yr"><span className="dot"></span><div className="yh">2024</div><p>Built Headcount for Hope Church. Started at JB Hi-Fi and then Myer, on the floor, alongside study.</p>
            <div className="ledger rv"><div><span className="x">WhatsApp messages written by hand</span><b>Headcount</b></div></div></div>
          <div className="yr"><span className="dot"></span><div className="yh">2023</div><p>One semester of mechanical engineering, then a switch to computer science. Summer before, packing online orders at Myer.</p>
            <svg className="branch" viewBox="0 0 520 90"><line className="mech" x1="10" y1="22" x2="190" y2="22" /><circle cx="10" cy="22" r="5" fill="#57524a" /><circle cx="100" cy="22" r="5" fill="#57524a" /><circle cx="190" cy="22" r="5" fill="#57524a" /><text x="10" y="10">mechanical-engineering</text><text x="200" y="26">× sem 1, 2023</text>
            <path className="cs cs-line" d="M100 22 C 130 22, 130 66, 170 66 L 510 66" /><circle cx="510" cy="66" r="6" fill="var(--acc)" /><text x="180" y="84">computer-science (AI) → all coursework done, 2026</text></svg></div>
          <div className="yr"><span className="dot"></span><div className="yh">2019</div><p>McDonald&apos;s: crew, then crew trainer. SACE at Modbury High.</p></div>
        </div>
      </div>
    </section>
    </>
  );
}
