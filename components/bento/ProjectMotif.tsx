export type MotifKind = 'mapster' | 'headcount' | 'hcf';

// Small line-art watermarks tied to what each project actually does, not
// generic decoration — a route/pin cluster for a mapping app, a tally-of-5
// bundle (matching the real counting convention, and the paper-stage
// mockup on the Headcount case study) for an attendance counter, a chosen
// path crossing a discarded alternate for a routing optimiser.
export default function ProjectMotif({ kind }: { kind: MotifKind }) {
  if (kind === 'mapster') {
    return (
      <svg className="fig-motif" viewBox="0 0 92 34" aria-hidden="true" focusable="false">
        <path d="M4 28 L28 10 L50 22 L88 6" fill="none" stroke="currentColor" strokeWidth="1.1" />
        <circle cx="4" cy="28" r="2.2" fill="currentColor" />
        <circle cx="28" cy="10" r="2.2" fill="currentColor" />
        <circle cx="50" cy="22" r="2.2" fill="currentColor" />
        <circle cx="88" cy="6" r="2.2" fill="currentColor" />
        <circle cx="88" cy="6" r="5.5" fill="none" stroke="currentColor" strokeWidth="0.9" />
      </svg>
    );
  }

  if (kind === 'headcount') {
    return (
      <svg className="fig-motif" viewBox="0 0 92 34" aria-hidden="true" focusable="false">
        <g stroke="currentColor" strokeWidth="1.1">
          <line x1="10" y1="8" x2="10" y2="28" />
          <line x1="16" y1="8" x2="16" y2="28" />
          <line x1="22" y1="8" x2="22" y2="28" />
          <line x1="28" y1="8" x2="28" y2="28" />
          <line x1="7" y1="26" x2="31" y2="10" />
        </g>
        <g stroke="currentColor" strokeWidth="1.1">
          <line x1="64" y1="8" x2="64" y2="28" />
          <line x1="70" y1="8" x2="70" y2="28" />
          <line x1="76" y1="8" x2="76" y2="28" />
          <line x1="82" y1="8" x2="82" y2="28" />
          <line x1="61" y1="26" x2="85" y2="10" />
        </g>
      </svg>
    );
  }

  return (
    <svg className="fig-motif" viewBox="0 0 92 34" aria-hidden="true" focusable="false">
      <path
        d="M4 8 Q30 32 48 18 T88 26"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeDasharray="1 4.5"
        strokeLinecap="round"
      />
      <path d="M4 26 Q30 4 48 16 T88 6" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="4" cy="26" r="2.2" fill="currentColor" />
      <circle cx="88" cy="6" r="2.2" fill="currentColor" />
    </svg>
  );
}
