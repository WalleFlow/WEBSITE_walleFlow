import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import type { AppLocale } from '@/lib/i18n/routing';
import { localizeSitePath } from './contentLink';
import { rehypeLinkEmails } from './rehypeLinkEmails';

interface MarkdownProps {
  children: string;
  locale: AppLocale;
  /** Overrides for specific elements (e.g. headings with ids, placeholders). */
  components?: Components;
}

function MarkdownLink({ href = '', children, locale, ...rest }: ComponentProps<'a'> & { locale: AppLocale }) {
  if (href.startsWith('/')) {
    return (
      <Link href={localizeSitePath(href, locale)} {...rest}>
        {children}
      </Link>
    );
  }
  if (/^https?:\/\//i.test(href)) {
    return (
      <a href={href} rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}

/**
 * Markdown from the CMS (FAQ answers, legal documents). Raw HTML is never rendered: react-markdown
 * ignores it by default and rehype-sanitize (GitHub schema) strips anything unsafe. Site links are
 * localized through the route table; external links get rel="noopener noreferrer"; plain email
 * addresses become mailto links.
 */
export function Markdown({ children, locale, components }: MarkdownProps): ReactNode {
  return (
    <ReactMarkdown
      rehypePlugins={[rehypeSanitize, rehypeLinkEmails]}
      components={{
        a: (props) => {
          const { node, ...rest } = props;
          void node;
          return <MarkdownLink locale={locale} {...rest} />;
        },
        ...components,
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
