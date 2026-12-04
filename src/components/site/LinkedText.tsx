import { Fragment } from 'react';

const EMAIL = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;

/** Plain content text with its email addresses turned into mailto links. */
export function LinkedText({ text, linkClassName }: { text: string; linkClassName?: string }) {
  const parts = text.split(EMAIL);
  return parts.map((part, index) => {
    if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>;
    const address = part.replace(/\.+$/, '');
    const rest = part.slice(address.length);
    return (
      <Fragment key={index}>
        <a href={`mailto:${address}`} className={linkClassName}>
          {address}
        </a>
        {rest}
      </Fragment>
    );
  });
}
