import { vars } from '../vars';

// Footer receipt plus everything fixed to the viewport.
export default function Chrome() {
  return (
    <>
    <footer className="foot5">
      <div className="rc">
        <p className="h6">THIS PAGE</p>
        <hr className="rule" />
        <div className="row"><span>Elements on the page</span><b id="fEl">0</b></div>
        <div className="row"><span>Animations running now</span><b id="fAn">0</b></div>
        <div className="row"><span>Things drawn on canvas</span><b id="fCv">0</b></div>

        <div className="row"><span>Stock photos</span><b>0</b></div>
        <div className="row"><span>Templates</span><b>0</b></div>
        <hr className="rule" />
        <div className="total"><span>MADE IN</span><em>ADELAIDE</em></div>
        <small>No rows were typed by hand in the making of this site.<br />© 2026 Andrew Wong</small>
      </div>
    </footer>
    <div className="roll" id="rollbar" aria-hidden="true"><div className="slot2"></div><div className="strip"><div className="paper2" id="paper2"></div></div></div>
    <canvas id="ink" aria-hidden="true"></canvas>

    <div className="pill"><button type="button" className="on" id="byApp">By app</button><button type="button" id="byHand">By hand</button><div className="sw" id="sw"><button type="button" aria-label="Orange accent" data-a="orange" className="on" style={vars({ 'background': '#ff6a3d' })}></button><button type="button" aria-label="Green accent" data-a="green" style={vars({ 'background': '#2cf08f' })}></button><button type="button" aria-label="Lime accent" data-a="lime" style={vars({ 'background': '#c8ff2e' })}></button></div></div>
    <div className="toast" id="toast" role="status">Copied</div>
    <div className="mode-flash" id="mflash"></div>
    <div className="term" id="term" role="dialog" aria-modal="true" aria-label="Terminal"><div className="win"><div className="bar"><i></i><i></i><i></i><span>andrew@adelaide ~ type help</span></div><div className="out" id="tout"></div><form id="tform"><b>›</b><input id="tin" aria-label="Command" autoComplete="off" spellCheck={false} placeholder="help" /></form></div></div>
    </>
  );
}
