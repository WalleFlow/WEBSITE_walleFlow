import { Fragment } from 'react';

interface PageHeroProps {
  title: string;
  lead?: string;
}

/** Renders text whose "\n" characters are intentional line breaks. */
function Lines({ text }: { text: string }) {
  return text.split('\n').map((line, index) => (
    <Fragment key={index}>
      {index > 0 ? <br /> : null}
      {line}
    </Fragment>
  ));
}

/** Stage A hero: page H1 and lead only. Visual design arrives in stage B. */
export function PageHero({ title, lead }: PageHeroProps) {
  return (
    <header>
      <h1>
        <Lines text={title} />
      </h1>
      {lead ? <p>{lead}</p> : null}
    </header>
  );
}
