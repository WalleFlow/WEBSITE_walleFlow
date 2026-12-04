/**
 * CSV helpers for the leads export. Cells that a spreadsheet would read as a formula
 * (leading `=`, `+`, `-`, `@`, tab or carriage return — also after leading spaces) are
 * prefixed with an apostrophe (OWASP "CSV injection"). Every cell is quoted.
 */
const FORMULA_START = /^[\s]*[=+\-@\t\r]/;

export function neutralizeCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'string' ? value : String(value);
  return FORMULA_START.test(text) ? `'${text}` : text;
}

export function csvCell(value: unknown): string {
  return `"${neutralizeCell(value).replace(/"/g, '""')}"`;
}

export function toCsv(header: readonly string[], rows: readonly (readonly unknown[])[]): string {
  const lines = [header.map(csvCell).join(','), ...rows.map((row) => row.map(csvCell).join(','))];
  // BOM so spreadsheet apps detect UTF-8 (accents in names and messages).
  return `﻿${lines.join('\r\n')}\r\n`;
}
