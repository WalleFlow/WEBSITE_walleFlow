/** A content title with `\n` breaks as one line of plain text (metadata, aria). */
export function flatTitle(text: string): string {
  return text.replace(/\s*\n\s*/g, ' ').trim();
}
