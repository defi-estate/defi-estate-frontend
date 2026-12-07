/**
 * Minimal RFC 4180 CSV writer. Cells that start with a spreadsheet formula
 * character are prefixed with an apostrophe so opening an export in Excel or
 * Sheets cannot run injected formulas.
 */
export function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(header: string[], rows: string[][]): string {
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

/** Starts a browser download of `content` as a UTF-8 CSV file. */
export function downloadCsv(filename: string, content: string): void {
  // The BOM makes Excel read the file as UTF-8 (accented property names).
  const blob = new Blob(['﻿', content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
