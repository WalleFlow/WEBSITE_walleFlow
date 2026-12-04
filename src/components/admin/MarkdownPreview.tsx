'use client';

import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';

/** Sanitized Markdown preview (same rule as the public site: no raw HTML). */
export function MarkdownPreview({ source, className }: { source: string; className?: string }) {
  return (
    <div className={['admin-prose', className].filter(Boolean).join(' ')}>
      <ReactMarkdown
        rehypePlugins={[rehypeSanitize]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
