import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { StoryV2 } from '../../domain/schemas/index.ts';
import { DisplayLatex, RichTextRenderer } from './RichTextRenderer.tsx';

type StoryBlock = StoryV2['blocks'][number];

export function StoryDeeperNote({ block, highlights }: {
  block: Extract<StoryBlock, { type: 'deeper_note' }>;
  highlights: string[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <details className="deeper-note-details" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{block.title}</summary>
      {open && (
        <div style={{ marginTop: '0.75rem', fontSize: '0.96rem', lineHeight: 1.7 }}>
          <RichTextRenderer text={block.text} highlights={highlights} />
          {block.formulaLatex && <DisplayLatex tex={block.formulaLatex} />}
        </div>
      )}
    </details>
  );
}

export function StorySimulation({ block }: { block: Extract<StoryBlock, { type: 'simulation' }> }) {
  const slot = useRef<HTMLElement>(null);
  const [stage, setStage] = useState<{ title: string; node: ReactElement } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed) return;
    let active = true;
    const loadWhenNear = () => {
      if (!slot.current || slot.current.getBoundingClientRect().top > window.innerHeight * 2) return;
      window.removeEventListener('scroll', loadWhenNear);
      window.removeEventListener('resize', loadWhenNear);
      void Promise.all([import('../../simulations/catalog.ts'), import('./SimulationStage.tsx')])
        .then(([{ SIMULATION_CATALOG }, { SimulationStage }]) => {
          if (!active) return;
          const spec = SIMULATION_CATALOG.find((item) => item.id === block.simulationId);
          if (spec) setStage({ title: spec.title, node: <SimulationStage spec={spec} /> });
          else setFailed(true);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    };
    window.addEventListener('scroll', loadWhenNear, { passive: true });
    window.addEventListener('resize', loadWhenNear);
    loadWhenNear();
    return () => {
      active = false;
      window.removeEventListener('scroll', loadWhenNear);
      window.removeEventListener('resize', loadWhenNear);
    };
  }, [block.simulationId, failed]);

  return (
    <section ref={slot} className="story-simulation" aria-label={`Mô phỏng: ${stage?.title ?? block.captionVi}`}>
      {failed ? (
        <button type="button" className="btn" onClick={() => setFailed(false)}>Tải lại mô phỏng</button>
      ) : stage?.node ?? <div className="story-simulation-placeholder" aria-busy="true">Đang tải mô phỏng...</div>}
      <p>{block.captionVi}</p>
    </section>
  );
}
