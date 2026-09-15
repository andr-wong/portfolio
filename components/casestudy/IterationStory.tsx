'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { IterationStage } from './data';

function StageVisual({ stage }: { stage: IterationStage }) {
  if (stage.kind === 'screenshot' && stage.imageSrc) {
    return (
      <div className="iter-visual iter-visual--screenshot">
        <Image
          src={stage.imageSrc}
          alt={stage.imageAlt ?? stage.label}
          width={1080}
          height={600}
          sizes="(max-width: 640px) 100vw, 640px"
        />
      </div>
    );
  }

  if (stage.kind === 'spreadsheet') {
    return (
      <div className="iter-visual iter-visual--sheet mono" aria-hidden="true">
        <div className="sheet-formula-bar">fx&nbsp;&nbsp;=SUM(B2:B15)</div>
        <div className="sheet-grid">
          <div className="sheet-row sheet-head">
            <span />
            <span>A</span>
            <span>B</span>
          </div>
          <div className="sheet-row">
            <span>1</span>
            <span>Service</span>
            <span>Count</span>
          </div>
          <div className="sheet-row">
            <span>2</span>
            <span>9:15am</span>
            <span>22</span>
          </div>
          <div className="sheet-row">
            <span>3</span>
            <span>11:30am</span>
            <span>19</span>
          </div>
          <div className="sheet-row sheet-sum">
            <span>4</span>
            <span>Total</span>
            <span>41</span>
          </div>
        </div>
      </div>
    );
  }

  if (stage.kind === 'pending') {
    return (
      <div className="iter-visual iter-visual--pending" aria-hidden="true">
        <div className="pending-chrome">
          <span />
          <span />
          <span />
        </div>
        <p className="mono">Screenshot pending</p>
      </div>
    );
  }

  return (
    <div className="iter-visual iter-visual--paper mono" aria-hidden="true">
      <div className="paper-row">
        <span>Sun 9:15</span>
        <span className="tally">&#124;&#124;&#124;&#124; &#124;&#124;&#124;&#124; &#124;&#124;</span>
      </div>
      <div className="paper-row">
        <span>Sun 11:30</span>
        <span className="tally">&#124;&#124;&#124;&#124; &#124;&#124;&#124;&#124; &#124;&#124;&#124;&#124; &#124;</span>
      </div>
      <div className="paper-row paper-total">
        <span>Total</span>
        <span className="scribble">38</span>
        <span className="corrected">41</span>
      </div>
    </div>
  );
}

export default function IterationStory({
  stages,
  ariaLabel = 'Project iteration history',
}: {
  stages: IterationStage[];
  ariaLabel?: string;
}) {
  const [index, setIndex] = useState(0);

  const go = (next: number) => setIndex((next + stages.length) % stages.length);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(index - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(index + 1);
    }
  };

  return (
    <div
      className="iter-story"
      role="group"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <div className="iter-viewport">
        {stages.map((s, i) => {
          const offset = i - index;
          const active = i === index;
          return (
            <div
              key={s.tag}
              className={`iter-panel${active ? ' is-active' : ''}`}
              style={active ? undefined : { transform: `translateX(${offset > 0 ? 16 : -16}px)` }}
              aria-hidden={!active}
            >
              <div className="fig-plate mono">{s.tag}</div>
              <StageVisual stage={s} />
              <div className="iter-caption">
                <h3>{s.label}</h3>
                <p>{s.body}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="iter-controls">
        <button type="button" className="iter-arrow" onClick={() => go(index - 1)} aria-label="Previous stage">
          &larr;
        </button>
        <div className="iter-dots">
          {stages.map((s, i) => (
            <button
              key={s.tag}
              type="button"
              className={`iter-dot${i === index ? ' is-active' : ''}`}
              onClick={() => setIndex(i)}
              aria-label={`Go to ${s.label}`}
              aria-current={i === index}
            />
          ))}
        </div>
        <button type="button" className="iter-arrow" onClick={() => go(index + 1)} aria-label="Next stage">
          &rarr;
        </button>
      </div>
    </div>
  );
}
