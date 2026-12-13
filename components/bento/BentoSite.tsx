'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { BENTO, BENTO_PERSONAL, RESUME_URL } from './data';
import { useBentoMotion } from './useBentoMotion';
import { useProjectStatus } from './useProjectStatus';
import { PersonalWidget } from './PersonalWidget';
import ProjectMotif, { type MotifKind } from './ProjectMotif';

const CI_REPO = 'andr-wong/portfolio';
const CI_WORKFLOW_URL = `https://github.com/${CI_REPO}/actions/workflows/ci.yml`;
const CI_BADGE_URL = `https://github.com/${CI_REPO}/actions/workflows/ci.yml/badge.svg`;

type Variant = 'daybreak' | 'eclipse';
type Page = 'work' | 'personal';

interface BentoSiteProps {
  variant: Variant;
  page: Page;
  onOpenContact: () => void;
}

const GithubIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.13c-3.2.7-3.87-1.36-3.87-1.36-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.24 3.34.95.1-.74.4-1.24.72-1.53-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18.91-.25 1.89-.38 2.86-.38.97 0 1.95.13 2.86.38 2.18-1.49 3.14-1.18 3.14-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.55C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5z" />
  </svg>
);

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 0h-14c-2.76 0-5 2.24-5 5v14c0 2.76 2.24 5 5 5h14c2.76 0 5-2.24 5-5v-14c0-2.76-2.24-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.27c-.97 0-1.75-.79-1.75-1.76s.78-1.76 1.75-1.76 1.75.79 1.75 1.76-.78 1.76-1.75 1.76zm13.5 12.27h-3v-5.6c0-1.34-.03-3.07-1.87-3.07-1.87 0-2.16 1.46-2.16 2.97v5.7h-3v-11h2.88v1.5h.04c.4-.76 1.38-1.56 2.84-1.56 3.04 0 3.6 2 3.6 4.59v6.47z" />
  </svg>
);

const ResumeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
    <path d="M9 15h6M9 11h2" />
  </svg>
);

const Section = ({
  n,
  title,
  dly,
  noBreak,
  children,
}: {
  n: string;
  title: string;
  dly?: string;
  noBreak?: boolean;
  children: React.ReactNode;
}) => (
  <section
    className={`pspec reveal${noBreak ? ' pspec-nobreak' : ''}`}
    style={{ '--d': dly ?? '0ms' } as React.CSSProperties}
  >
    <h2>
      <span className="secnum mono">&sect;{n}</span> {title}
    </h2>
    {children}
  </section>
);

const Figure = ({
  n,
  tag,
  name,
  desc,
  tags,
  host,
  href,
  caseStudyHref,
  meta,
  quiet,
  dly,
  motif,
  featured,
}: {
  n: string;
  tag: string;
  name: string;
  desc: string;
  tags: string[];
  host?: string;
  href?: string;
  caseStudyHref?: string;
  meta?: React.ReactNode;
  quiet?: boolean;
  dly?: string;
  motif?: MotifKind;
  featured?: boolean;
}) => (
  <figure
    className={`fig reveal${quiet ? ' quiet' : ''}${featured ? ' fig-featured' : ''}`}
    style={{ '--d': dly ?? '0ms' } as React.CSSProperties}
  >
    {href && <a className="fig-cover" href={href} target="_blank" rel="noreferrer" aria-label={`Open ${name}`} />}
    <div className="fig-plate mono">FIG. {n}</div>
    <figcaption>
      <span className="fig-tag mono">{tag}</span>
      {meta}
      <h3>{name}</h3>
    </figcaption>
    <p>{desc}</p>
    {motif && <ProjectMotif kind={motif} />}
    <p className="fig-meta mono">
      {tags.join(' · ')}
      {host && <span className="fig-doi">doi:{host}</span>}
    </p>
    {/* Above .fig-cover's z-index so this stays clickable through the
        full-card external-link overlay. */}
    {caseStudyHref && (
      <Link className="fig-casestudy mono" href={caseStudyHref}>
        Full case study &rarr;
      </Link>
    )}
  </figure>
);

export default function BentoSite({ variant, page, onOpenContact }: BentoSiteProps) {
  const isWork = page === 'work';
  const stats = isWork ? BENTO.stats : BENTO_PERSONAL.stats;
  const { ref, shown, time, counts } = useBentoMotion(stats);
  const projectStatus = useProjectStatus();

  // Eclipse: cursor spotlight tracks across the tall scrollable page.
  // getBoundingClientRect forces a synchronous layout read, so it must not
  // run on every raw pointermove (which can fire far faster than the
  // display refreshes) — the raw handler only records coordinates, and a
  // single rAF per frame does the measurement and paint.
  useEffect(() => {
    if (variant !== 'eclipse') return;
    const root = ref.current;
    if (!root) return;
    const spot = root.querySelector('.spotlight') as HTMLElement | null;
    if (!spot) return;

    let clientX = 0;
    let clientY = 0;
    let raf = 0;

    const apply = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      spot.style.setProperty('--mx', ((clientX - r.left) / r.width) * 100 + '%');
      spot.style.setProperty('--my', ((clientY - r.top) / r.height) * 100 + '%');
    };
    const onMove = (e: PointerEvent) => {
      clientX = e.clientX;
      clientY = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    root.addEventListener('pointermove', onMove);
    return () => {
      root.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [variant, page, ref]);

  const FigureZero = ({ city }: { city: string }) => (
    <figure className="fig fig-zero reveal" style={{ '--d': '120ms' } as React.CSSProperties}>
      <div className="fig-plate mono">FIG. 0</div>
      <div className="fig-zero-visual" aria-hidden="true">
        <span className="fig-zero-corner fig-zero-corner--tl" />
        <span className="fig-zero-corner fig-zero-corner--tr" />
        <span className="fig-zero-corner fig-zero-corner--bl" />
        <span className="fig-zero-corner fig-zero-corner--br" />
        <span className="fig-zero-mark">AW</span>
        {/* Adelaide's real coordinates, not a placeholder — a specimen-plate
            detail that's actually true rather than decorative filler. */}
        <span className="fig-zero-coords mono">34.9285&deg;S 138.6007&deg;E</span>
      </div>
      <figcaption className="mono">Subject, identifying marks visible in {city}.</figcaption>
    </figure>
  );

  const renderWork = () => {
    const p = BENTO.projects;
    const b = BENTO.building;
    const keywords = BENTO.skills
      .slice(0, 5)
      .map(([k]) => k)
      .join(', ');
    return (
      <>
        <section className="title-block reveal">
          <h1 className="paper-title">
            {BENTO.name[0]} <em>{BENTO.name[1]}</em>
          </h1>
          <p className="paper-subtitle">Full-Stack Software Engineer &middot; CS &apos;26 &middot; University of Adelaide</p>
          <p className="byline mono">
            Correspondence: <a href={`mailto:${BENTO.contact.email}`}>{BENTO.contact.email}</a> &middot;{' '}
            {BENTO.location.city} &middot; <span className="live-clock">{time} ACST</span>
          </p>
        </section>

        <section className="abstract-block reveal" style={{ '--d': '60ms' } as React.CSSProperties}>
          <span className="abstract-label mono">Abstract</span>
          <p className="abstract-text">{BENTO.tagline}</p>
          <p className="keywords mono">
            <span className="kw-label">Keywords:</span> {keywords}
          </p>
          <p className="status-line mono">{BENTO.status} (under review)</p>
        </section>

        <FigureZero city={BENTO.location.city} />

        <div className="paper-body">
          <Section n="1" title="Related work" dly="0ms">
            <table className="spec-table">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Confidence</th>
                </tr>
              </thead>
              <tbody>
                {BENTO.skills.map(([k, v], i) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td className="mono bar-cell">
                      <span className="bar-track">
                        <span
                          className="bar-fill"
                          style={{
                            transform: shown ? `scaleX(${v / 100})` : 'scaleX(0)',
                            transitionDelay: `${300 + i * 60}ms`,
                          }}
                        />
                      </span>
                      {v}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <Section n="2" title="Contributions" dly="60ms">
            <Figure
              n="1"
              tag={p.mapster.tag}
              name={p.mapster.name}
              desc={p.mapster.desc}
              tags={p.mapster.stack}
              host={p.mapster.host}
              href={p.mapster.url}
              caseStudyHref="/work/mapster"
              meta={<span className="fig-award">&#9733; {p.mapster.award}</span>}
              motif="mapster"
              featured
              dly="0ms"
            />
            <Figure
              n="2"
              tag={p.headcount.tag}
              name={p.headcount.name}
              desc={p.headcount.desc}
              tags={p.headcount.stack}
              host={p.headcount.host}
              href={p.headcount.url}
              caseStudyHref="/work/headcount"
              meta={
                <span className="fig-live">
                  <span className="livedot" />
                  live
                </span>
              }
              motif="headcount"
              dly="60ms"
            />
            <Figure
              n="3"
              tag={p.reimbursements.tag}
              name={p.reimbursements.name}
              desc={p.reimbursements.desc}
              tags={p.reimbursements.stack}
              host={p.reimbursements.host}
              href={p.reimbursements.url}
              meta={
                <span className="fig-live">
                  <span className="livedot" />
                  live
                </span>
              }
              dly="120ms"
            />
            <Figure
              n="4"
              tag={p.hcf.tag}
              name={p.hcf.name}
              desc={p.hcf.desc}
              tags={p.hcf.stack}
              motif="hcf"
              quiet
              dly="180ms"
            />
            <Figure
              n="5"
              tag={p.sst.tag}
              name={p.sst.name}
              desc={p.sst.desc}
              tags={p.sst.stack}
              quiet
              dly="240ms"
            />
            <Figure
              n="6"
              tag={p.trip.tag}
              name={p.trip.name}
              desc={p.trip.desc}
              tags={p.trip.stack}
              quiet
              dly="300ms"
            />
          </Section>

          <Section n="3" title="Currently building" dly="120ms" noBreak>
            <Figure
              n="7"
              tag={b.churchApp.tag}
              name={b.churchApp.name}
              desc={b.churchApp.desc}
              tags={b.churchApp.stack}
              meta={<span className="fig-wip">in progress</span>}
              quiet
              dly="0ms"
            />
            <Figure
              n="8"
              tag={b.parking.tag}
              name={b.parking.name}
              desc={b.parking.desc}
              tags={b.parking.stack}
              meta={<span className="fig-wip">in progress</span>}
              quiet
              dly="60ms"
            />
          </Section>

          <Section n="4" title="Evaluation" dly="180ms">
            <table className="spec-table results-table">
              <tbody>
                {BENTO.stats.map((s, i) => (
                  <tr key={s.cap}>
                    <td>{s.cap}</td>
                    <td className="mono result-val">
                      {counts[i]}
                      {s.suffix}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <Section n="5" title="Chronology" dly="240ms">
            <ol className="ref-list mono">
              {BENTO.timeline.map(([y, t]) => (
                <li key={y}>
                  <span className="ref-yr">[{y}]</span> {t}
                </li>
              ))}
            </ol>
          </Section>

          <Section n="6" title="Status" dly="300ms">
            <table className="spec-table status-table">
              <tbody>
                {[
                  { label: p.mapster.name, host: p.mapster.host },
                  { label: p.headcount.name, host: p.headcount.host },
                  { label: p.reimbursements.name, host: p.reimbursements.host },
                ].map(({ label, host }) => {
                  const check = projectStatus?.projects.find((c) => c.host === host);
                  return (
                    <tr key={host}>
                      <td>{label}</td>
                      <td className="mono status-cell">
                        {!check ? (
                          <span className="status-checking">checking&hellip;</span>
                        ) : check.ok ? (
                          <>
                            <span className="livedot" /> operational
                            {check.ms != null && <span className="status-ms"> &middot; {check.ms}ms</span>}
                          </>
                        ) : (
                          <span className="status-unreachable">unreachable</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                <tr>
                  <td>This site (CI)</td>
                  <td className="mono status-cell">
                    <a href={CI_WORKFLOW_URL} target="_blank" rel="noreferrer" className="status-ci-link">
                      {/* eslint-disable-next-line @next/next/no-img-element -- external, live-generated status badge; not a static asset next/image should optimize */}
                      <img src={CI_BADGE_URL} alt="Build status" width={90} height={20} />
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
            <p className="mono status-footnote">
              {projectStatus
                ? `Checked ${new Date(projectStatus.checkedAt).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', timeZone: 'Australia/Adelaide' })} ACST.`
                : 'Checking live projects...'}{' '}
              Rechecked at most every 5 min.
            </p>
          </Section>

          <Section n="7" title="Colophon" dly="360ms">
            <p className="prose-text">
              Built with Next.js 16 and React 19, typeset in Source Serif 4 and IBM Plex Mono.
              Every push runs lint, a typecheck, and the full test suite before it deploys (see
              &sect;6, Status).
            </p>
            <p className="mono see-also">
              <a href={`https://github.com/${CI_REPO}`} target="_blank" rel="noreferrer">
                <GithubIcon /> View source &#8599;
              </a>
            </p>
          </Section>
        </div>

        <section className="correspondence reveal" style={{ '--d': '420ms' } as React.CSSProperties}>
          <h2>
            <span className="secnum mono">&sect;8</span> Correspondence
          </h2>
          <p className="corr-line">
            Build something durable.{' '}
            <button className="btn-corr" onClick={onOpenContact}>
              Send correspondence &rarr;
            </button>
          </p>
          <p className="mono see-also">
            See also:{' '}
            <a href={BENTO.contact.github} target="_blank" rel="noreferrer">
              <GithubIcon /> GitHub
            </a>{' '}
            &middot;{' '}
            <a href={BENTO.contact.linkedin} target="_blank" rel="noreferrer">
              <LinkedInIcon /> LinkedIn
            </a>{' '}
            &middot;{' '}
            <a href={RESUME_URL} target="_blank" rel="noreferrer">
              <ResumeIcon /> Resume (PDF)
            </a>
          </p>
        </section>

        <footer className="doc-footer mono">p. 1 of 1 &middot; compiled 2026 &middot; Andrew Wong</footer>
      </>
    );
  };

  const renderPersonal = () => {
    const bp = BENTO_PERSONAL;
    const keywords = Array.from(new Set([...bp.cook.chips, ...bp.maps.chips, ...bp.faith.chips])).join(', ');
    return (
      <>
        <section className="title-block reveal">
          <h1 className="paper-title">
            {bp.headline[0]} <em>{bp.headline[1]}</em>
          </h1>
          <p className="paper-subtitle">Personal appendix &middot; off the clock</p>
          <p className="byline mono">
            Correspondence: <a href={`mailto:${bp.contact.email}`}>{bp.contact.email}</a> &middot; {bp.location.city}{' '}
            &middot; <span className="live-clock">{time} ACST</span>
          </p>
        </section>

        <section className="abstract-block reveal" style={{ '--d': '60ms' } as React.CSSProperties}>
          <span className="abstract-label mono">Abstract</span>
          <p className="abstract-text">{bp.tagline}</p>
          <p className="keywords mono">
            <span className="kw-label">Keywords:</span> {keywords}
          </p>
          <p className="status-line mono">{bp.status}</p>
        </section>

        <FigureZero city={bp.location.city} />

        <div className="paper-body">
          <Section n="1" title="Off the clock" dly="0ms">
            <Figure n="1" tag={bp.cook.tag} name={bp.cook.name} desc={bp.cook.desc} tags={bp.cook.chips} quiet dly="0ms" />
            <Figure n="2" tag={bp.maps.tag} name={bp.maps.name} desc={bp.maps.desc} tags={bp.maps.chips} quiet dly="60ms" />
            <Figure
              n="3"
              tag={bp.faith.tag}
              name={bp.faith.name}
              desc={bp.faith.desc}
              tags={bp.faith.chips}
              quiet
              dly="120ms"
            />
          </Section>

          <Section n="2" title="In rotation" dly="60ms">
            <table className="spec-table">
              <tbody>
                {bp.now.map(([k, v]) => (
                  <tr key={k}>
                    <td className="mono">{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <Section n="3" title="Personal metrics" dly="120ms">
            <table className="spec-table results-table">
              <tbody>
                {bp.stats.map((s, i) => (
                  <tr key={s.cap}>
                    <td>{s.cap}</td>
                    <td className="mono result-val">
                      {counts[i]}
                      {s.suffix}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <Section n="4" title="Supplementary material" dly="180ms">
            <figure className="fig fig-supp reveal" style={{ '--d': '180ms' } as React.CSSProperties}>
              <div className="fig-plate mono">FIG. S1</div>
              <PersonalWidget dly="0ms" />
            </figure>
          </Section>

          <Section n="5" title="Assumptions" dly="240ms">
            <ol className="ref-list assumptions">
              {bp.principles.map(([k, v]) => (
                <li key={k}>
                  <span className="assum-k mono">{k}</span>
                  <p>{v}</p>
                </li>
              ))}
            </ol>
          </Section>

          <Section n="6" title="Limitations" dly="300ms">
            <p className="limitations-text">
              <span className="mono limit-label">{bp.retail.label}.</span> {bp.retail.line}
            </p>
          </Section>
        </div>

        <section className="correspondence reveal" style={{ '--d': '360ms' } as React.CSSProperties}>
          <h2>
            <span className="secnum mono">&sect;7</span> Correspondence
          </h2>
          <p className="corr-line">
            {bp.contactLine}{' '}
            <button className="btn-corr" onClick={onOpenContact}>
              Send correspondence &rarr;
            </button>
          </p>
          <p className="mono see-also">
            See also:{' '}
            <a href={bp.contact.github} target="_blank" rel="noreferrer">
              <GithubIcon /> GitHub
            </a>{' '}
            &middot;{' '}
            <a href={bp.contact.linkedin} target="_blank" rel="noreferrer">
              <LinkedInIcon /> LinkedIn
            </a>
          </p>
        </section>

        <footer className="doc-footer mono">p. 1 of 1 &middot; compiled 2026 &middot; Andrew Wong</footer>
      </>
    );
  };

  return (
    <div className={`paper-doc${shown ? ' in' : ''}`} ref={ref}>
      {/* Always rendered so the markup is theme-independent; CSS reveals it
          only under :root[data-mode="dark"]. */}
      <div className="spotlight" />
      {isWork ? renderWork() : renderPersonal()}
    </div>
  );
}
