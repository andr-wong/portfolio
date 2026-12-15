// Fixed top bar: section links, résumé, and the terminal button.
export default function TopNav() {
  return (
    <>
    <nav id="nav"><div className="wrap">
      <a className="logo" href="#top">Andrew Wong <i>.</i></a>
      <ul><li><a href="#profile">Receipts</a></li><li><a href="#projects">Retired</a></li><li><a href="#stack">Stack</a></li><li><a href="#shifts">Day jobs</a></li><li><a href="#journey">Ledger</a></li><li><a href="#talk">Claim</a></li></ul>
      <a className="btn solid" href="/andrew-wong-resume.pdf" target="_blank" rel="noopener">Résumé</a><button className="kbd" id="kbd" type="button" title="Open the terminal" aria-label="Open the terminal">⌘K</button>
    </div></nav>
    </>
  );
}
