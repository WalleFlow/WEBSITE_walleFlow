import { headers } from 'next/headers';
import { serializeJsonLd, type JsonLdNode } from '@/lib/seo/json-ld';

interface JsonLdProps {
  /** One node or several; null entries are skipped. */
  data: JsonLdNode | readonly (JsonLdNode | null)[] | null;
}

/**
 * Server-rendered structured data. Values are escaped by `serializeJsonLd` (no `</script>`
 * breakout). Data blocks are not executed, so CSP does not require it, but they carry the
 * request's nonce anyway (D-130) so every inline <script> on the page is accounted for.
 */
export async function JsonLd({ data }: JsonLdProps) {
  const nodes = (Array.isArray(data) ? data : [data]).filter(
    (node): node is JsonLdNode => node !== null,
  );
  if (nodes.length === 0) return null;
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <>
      {nodes.map((node, index) => (
        <script
          key={index}
          type="application/ld+json"
          nonce={nonce}
          // Safe: serializeJsonLd escapes <, >, & and line separators.
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
    </>
  );
}
