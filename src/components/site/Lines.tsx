import { Fragment } from 'react';

interface LinesProps {
  text: string;
}

/**
 * Keeps the opening word of a Spanish question or exclamation with the next one ("¿Por qué",
 * "¡Ya está"), so a narrow screen never strands "¿Por" at the end of a line.
 */
export function keepOpening(line: string): string {
  return line.replace(/([¿¡][\p{L}\p{N}]{1,4}) /gu, '$1 ');
}

/**
 * Renders a headline whose "\n" are intentional line breaks (docs/03). From 768px up each line is
 * its own block, so a line that still has to wrap is balanced on its own instead of leaving an
 * orphan word; on narrow screens the headline wraps naturally and stays balanced.
 */
export function Lines({ text }: LinesProps) {
  return text.split('\n').map((line, index) => (
    <Fragment key={index}>
      {index > 0 ? ' ' : null}
      <span className="md:block">{keepOpening(line)}</span>
    </Fragment>
  ));
}

/** Same headline, one masked block per line, for the line-by-line reveal of the Statement. */
export function RevealLines({ text }: LinesProps) {
  return text.split('\n').map((line, index) => (
    <span key={index} data-reveal-line="" style={{ '--line': index } as React.CSSProperties}>
      <span>
        {index > 0 ? ' ' : null}
        {line}
      </span>
    </span>
  ));
}
