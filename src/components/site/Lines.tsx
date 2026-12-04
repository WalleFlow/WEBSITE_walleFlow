import { Fragment } from 'react';

interface LinesProps {
  text: string;
}

/**
 * Renders a headline whose "\n" are intentional line breaks (docs/03). The breaks compose the
 * line from 768px up; on narrow screens the headline wraps naturally and stays balanced.
 */
export function Lines({ text }: LinesProps) {
  return text.split('\n').map((line, index) => (
    <Fragment key={index}>
      {index > 0 ? (
        <>
          {' '}
          <br className="max-md:hidden" />
        </>
      ) : null}
      {line}
    </Fragment>
  ));
}
