import Image from 'next/image';
import Link from 'next/link';
import { BENTO, type ProjectData, type Skill } from './data';
import ProjectMotif, { type MotifKind } from './ProjectMotif';

type ProjectKey = keyof typeof BENTO.projects;
type BuildingKey = keyof typeof BENTO.building;

const ALL_ENTRIES: Record<string, ProjectData> = { ...BENTO.projects, ...BENTO.building };

// Order is the reading order of §1, so FIG. numbers follow it.
const SHIPPED: readonly { key: ProjectKey; caseStudy?: string; motif?: MotifKind }[] = [
  { key: 'mapster', caseStudy: '/work/mapster', motif: 'mapster' },
  { key: 'headcount', caseStudy: '/work/headcount', motif: 'headcount' },
  { key: 'reimbursements' },
  { key: 'hcf', motif: 'hcf' },
  { key: 'sst' },
  { key: 'trip' },
];
const BUILDING: readonly BuildingKey[] = ['churchApp', 'parking'];

interface Panel {
  key: ProjectKey;
  label: string;
  src: string;
  alt: string;
}

const PANELS: readonly Panel[] = [
  {
    key: 'headcount',
    label: 'a',
    src: '/work/headcount.png',
    alt: 'Headcount sign-in page: "Every person, counted. The Sunday headcount for the Hope Church team."',
  },
  {
    key: 'reimbursements',
    label: 'b',
    src: '/work/reimbursement.png',
    alt: 'Reimbursement Portal sign-in page: "Claim back what you spent for Hope Church", beside a sample receipt with its store, date, total and GST picked out.',
  },
];

function figNumber(key: string): number {
  return SHIPPED.findIndex((s) => s.key === key) + 1;
}

export function FigureZero() {
  return (
    <figure className="fig fig-zero fig-zero--work reveal" style={{ '--d': '120ms' } as React.CSSProperties}>
      <div className="fig-plate mono">FIG. 0</div>
      <div className="fig-zero-panels">
        {PANELS.map((panel) => {
          const proj = BENTO.projects[panel.key];
          return (
            <a key={panel.key} className="fig-zero-panel" href={proj.url} target="_blank" rel="noreferrer">
              <span className="fig-zero-shot">
                <Image src={panel.src} alt={panel.alt} width={1280} height={800} sizes="(max-width: 720px) 92vw, 370px" priority />
              </span>
              <span className="fig-zero-sub mono">
                ({panel.label}) {proj.name} <span className="fig-zero-ref">&middot; Fig. {figNumber(panel.key)}</span>
              </span>
            </a>
          );
        })}
      </div>
      <figcaption>
        <span className="mono fig-zero-label">Fig. 0.</span> Two of the systems in &sect;1, running today. Shown at
        sign-in, because everything past it is church members&apos; data.
      </figcaption>
    </figure>
  );
}

function Badge({ proj, building }: { proj: ProjectData; building: boolean }) {
  if (building) return <span className="fig-wip">in progress</span>;
  if (proj.award) return <span className="fig-award">&#9733; {proj.award}</span>;
  if (proj.live)
    return (
      <span className="fig-live">
        <span className="livedot" />
        live
      </span>
    );
  return null;
}

function ContribRow({
  n,
  proj,
  building = false,
  caseStudy,
  motif,
}: {
  n: number;
  proj: ProjectData;
  building?: boolean;
  caseStudy?: string;
  motif?: MotifKind;
}) {
  return (
    <article className={`contrib${building ? ' contrib--wip' : ''}`}>
      <div className="contrib-side mono">
        <span className="contrib-fig">FIG. {n}</span>
        <span className="fig-tag">{proj.tag}</span>
        <Badge proj={proj} building={building} />
        {motif && <ProjectMotif kind={motif} />}
      </div>
      <div className="contrib-main">
        <h3>
          {proj.url ? (
            <a href={proj.url} target="_blank" rel="noreferrer">
              {proj.name} <span className="contrib-arrow" aria-hidden="true">&#8599;</span>
            </a>
          ) : (
            proj.name
          )}
        </h3>
        {proj.result && (
          <p className="contrib-result">
            <span className="mono contrib-result-k">Result.</span> {proj.result}
          </p>
        )}
        <p className="contrib-desc">{proj.desc}</p>
        {(proj.stack.length > 0 || proj.host || caseStudy) && (
          <p className="contrib-meta mono">
            {proj.stack.length > 0 && <span>{proj.stack.join(' · ')}</span>}
            {proj.host && <span className="fig-doi">doi:{proj.host}</span>}
            {caseStudy && (
              <Link className="fig-casestudy" href={caseStudy}>
                Full case study &rarr;
              </Link>
            )}
          </p>
        )}
      </div>
    </article>
  );
}

export function Contributions() {
  return (
    <div className="contrib-list">
      {SHIPPED.map(({ key, caseStudy, motif }, i) => (
        <ContribRow key={key} n={i + 1} proj={BENTO.projects[key]} caseStudy={caseStudy} motif={motif} />
      ))}
    </div>
  );
}

export function Building() {
  return (
    <div className="contrib-list">
      {BUILDING.map((key, i) => (
        <ContribRow key={key} n={SHIPPED.length + i + 1} proj={BENTO.building[key]} building />
      ))}
    </div>
  );
}

function EvidenceMarks({ skill }: { skill: Skill }) {
  const names = skill.usedIn.map((k) => ALL_ENTRIES[k]?.name ?? k);
  const label = names.length > 0 ? `Used in ${names.join(', ')}` : '';
  return (
    <span className="evidence" title={label || undefined}>
      {names.length > 0 && (
        <>
          <span className="evidence-marks" aria-hidden="true">
            {names.map((name) => (
              <span key={name} className="evidence-mark" />
            ))}
          </span>
          <span className="sr-only">{label}</span>
          <span className="evidence-n">{names.length}</span>
        </>
      )}
      {skill.note && <span className="evidence-note">{names.length > 0 ? `+ ${skill.note}` : skill.note}</span>}
    </span>
  );
}

export function SkillEvidence() {
  return (
    <>
      <table className="spec-table evidence-table">
        <thead>
          <tr>
            <th>Domain</th>
            <th>Projects</th>
          </tr>
        </thead>
        <tbody>
          {BENTO.skills.map((skill) => (
            <tr key={skill.name}>
              <td>{skill.name}</td>
              <td className="mono">
                <EvidenceMarks skill={skill} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mono evidence-legend">One mark per project in &sect;1 and &sect;2 that uses it; hover the marks for names.</p>
    </>
  );
}
