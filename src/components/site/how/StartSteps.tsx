import type { SectionData } from '@/content/schema/sections';

interface StartStepsProps {
  steps: SectionData<'how-it-works', 'start'>['steps'];
}

/**
 * "Getting started" on forest: a real sequence, so numbered. Gold step numbers sit on a
 * horizontal ledger line with a node per step (a vertical line on phones).
 */
export function StartSteps({ steps }: StartStepsProps) {
  return (
    <ol className="relative grid gap-y-12 pl-8 md:grid-cols-2 md:gap-x-10 md:pl-0 lg:grid-cols-4">
      <span aria-hidden="true" className="absolute inset-y-1 left-[4px] w-px bg-hairline md:hidden" />
      <span aria-hidden="true" className="absolute inset-x-0 top-0 hidden h-px bg-hairline lg:block" />
      {steps.map((step, index) => (
        <li key={step.title} className="relative md:border-t md:border-hairline md:pt-10 lg:border-t-0">
          <span
            aria-hidden="true"
            data-node="start"
            className="ledger-node top-3 left-[calc(-2rem+4.5px)] md:top-0 md:left-[4.5px]"
          />
          <p className="step-number text-[1.125rem]">{index + 1}</p>
          <h3 className="mt-3 text-h3 text-fg-strong">{step.title}</h3>
          <p className="mt-3 max-w-[34ch] text-fg">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}
