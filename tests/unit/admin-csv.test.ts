import { describe, expect, it } from 'vitest';
import { csvCell, neutralizeCell, toCsv } from '@/lib/admin/csv';

describe('CSV export', () => {
  it.each(['=HYPERLINK("http://x")', '+1+2', '-2+3', '@SUM(A1)', '\tcmd', '\rcmd', '  =1+1'])('neutralises formula-like cell %j', (value) => {
    expect(neutralizeCell(value).startsWith("'")).toBe(true);
  });

  it('leaves ordinary values untouched', () => {
    expect(neutralizeCell('Acme Rentals')).toBe('Acme Rentals');
    expect(neutralizeCell('ana@example.com')).toBe('ana@example.com');
  });

  it('quotes every cell and escapes quotes', () => {
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell(null)).toBe('""');
  });

  it('builds a BOM-prefixed CRLF document', () => {
    const csv = toCsv(['Nombre', 'Mensaje'], [['Ana', '=cmd|calc'], ['Luis', 'line1\nline2']]);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toContain('\r\n');
    expect(csv).toContain(`"'=cmd|calc"`);
    expect(csv).toContain('"line1\nline2"');
  });
});
