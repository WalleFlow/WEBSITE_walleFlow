const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
  '=': '&#61;',
};

/** Escapes text for HTML element content and quoted attribute values. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"'`=]/g, (char) => HTML_ESCAPES[char] ?? char);
}

// C0 controls, DEL and the Unicode line/paragraph separators (U+2028, U+2029).
const LINE_BREAKS_AND_CONTROLS = new RegExp('[\\u0000-\\u001f\\u007f\\u2028\\u2029]+', 'g');

/** One-line text for headers such as the subject: no CR/LF or control characters, bounded. */
export function headerText(value: string, max = 200): string {
  return value.replace(LINE_BREAKS_AND_CONTROLS, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Replaces `{name}` placeholders. Values are inserted as given: escape them first for HTML. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

/** Only http(s) URLs may become links in an email; anything else renders as text. */
export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}
