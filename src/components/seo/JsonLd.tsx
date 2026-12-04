import { serializeJsonLd, type JsonLdNode } from '@/lib/seo/json-ld';

interface JsonLdProps {
  /** One node or several; null entries are skipped. */
  data: JsonLdNode | readonly (JsonLdNode | null)[] | null;
}

/** Server-rendered structured data. Values are escaped by `serializeJsonLd` (no `</script>` breakout). */
export function JsonLd({ data }: JsonLdProps) {
  const nodes = (Array.isArray(data) ? data : [data]).filter(
    (node): node is JsonLdNode => node !== null,
  );
  if (nodes.length === 0) return null;
  return (
    <>
      {nodes.map((node, index) => (
        <script
          key={index}
          type="application/ld+json"
          // Safe: serializeJsonLd escapes <, >, & and line separators.
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
    </>
  );
}
