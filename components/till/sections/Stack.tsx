import { vars } from '../vars';

// Filled in by the engine from engine/stack.ts.
export default function Stack() {
  return (
    <>
    <section id="stack">
      <div className="wrap">
        <div className="secno rv">No. 03 <i></i> STACK</div>
        <h2 className="rv">What I <span className="acc">reach for</span></h2>
        <p className="h2sub rv" style={vars({ '--d': '1' })}>Bigger means I&apos;ve used it in more projects. Hover a project, or a tool.</p>
        <div className="stackx rv">
          <div><div className="plist" id="plist"></div><div className="hint">Counts come straight from the stack lists in my CV.</div></div>
          <div className="cloud" id="cloud"></div>
        </div>
      </div>
    </section>
    </>
  );
}
