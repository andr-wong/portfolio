const SECTIONS = [['profile', 'Receipts'], ['projects', 'Retired'], ['stack', 'Stack'], ['shifts', 'Day jobs'], ['journey', 'Ledger'], ['talk', 'Claim']];

// Fixed top bar. Below 900px the section links move into the menu, a receipt
// that drops from the bar and also holds the by-app/by-hand switch.
export default function TopNav() {
  return (
    <>
    <nav id="nav"><div className="wrap">
      <a className="logo" href="#top">Andrew Wong <i>.</i></a>
      <ul>{SECTIONS.map(([id, name]) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}</ul>
      <a className="btn solid" href="/andrew-wong-resume.pdf" target="_blank" rel="noopener">Résumé</a><button className="kbd" id="kbd" type="button" title="Open the terminal" aria-label="Open the terminal">⌘K</button>
      <button className="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
    </div></nav>
    <div className="menu" id="menu">
      <div className="menu-paper">
        {SECTIONS.map(([id, name], i) => (
          <a key={id} href={`#${id}`}><span>0{i + 1}</span><b>{name}</b></a>
        ))}
        <div className="menu-links">
          <a href="https://github.com/andr-wong" target="_blank" rel="noopener">GitHub</a>
          <a href="https://linkedin.com/in/andrwong" target="_blank" rel="noopener">LinkedIn</a>
          <button type="button" id="menuTerm">Terminal</button>
        </div>
      </div>
    </div>
    </>
  );
}
