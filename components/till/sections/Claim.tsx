import { vars } from '../vars';
import ClaimForm from '../ClaimForm';

// Contact, as a blank form.
export default function Claim() {
  return (
    <>
    <section className="talk" id="talk">
      <div className="wrap talk-row">
        <div>
          <div className="secno rv">No. 06 <i></i> CONTACT</div>
        <h2 className="rv">Get in <span className="acc">touch</span></h2>
          <p className="rv" style={vars({ '--d': '1' })}>If your team has a job someone still does by hand, I&apos;d like to hear about it. Fill in the form and it lands in my inbox.</p>
        </div>
        <ClaimForm />
      </div>
    </section>
    </>
  );
}
