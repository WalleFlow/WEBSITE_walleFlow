import type { SectionData } from '@/content/schema/sections';
import { riseStyle } from '../PageSection';

interface StartStepsProps {
  steps: SectionData<'how-it-works', 'start'>['steps'];
}

/**
 * "Getting started": a real sequence, so numbered. The step numbers (gold on forest, forest on the
 * light surfaces, docs/02 "Revisión v3") sit on a horizontal ledger line with a node per step (a
 * vertical line on phones).
 */
export function StartSteps({ steps }: StartStepsProps) {
  return (
    <ol className="relative grid gap-y-12 pl-(--ledger-pad) md:grid-cols-2 md:gap-x-10 md:pl-0 lg:grid-cols-4">
      {/* Phones: the steps hang from a line in the ledger position (the gutter), text on the edge. */}
      <span aria-hidden="true" className="absolute inset-y-1 left-0 w-px bg-hairline md:hidden" />
      <span aria-hidden="true" className="absolute inset-x-0 top-0 hidden h-px bg-hairline lg:block" />
      {steps.map((step, index) => (
        <li
          key={step.title}
          data-rise=""
          style={riseStyle(index)}
          className="relative md:border-t md:border-hairline md:pt-10 lg:border-t-0"
        >
          <span
            aria-hidden="true"
            data-node="start"
            className="ledger-node top-3 left-[calc(0.5px-var(--ledger-pad))] md:top-0 md:left-[4.5px]"
          />
          <p data-step-number="" className="step-number text-[1.125rem]">{index + 1}</p>
          <h3 className="mt-3 text-h3 text-fg-strong">{step.title}</h3>
          <p className="mt-3 max-w-[34ch] text-fg">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}
