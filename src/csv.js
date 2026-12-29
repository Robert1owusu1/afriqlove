// Makes a spreadsheet file. Customers type their own names, so a value that a spreadsheet
// would run as a formula gets a ' in front, and quotes and commas are kept inside their cell.
const cell = (value) => {
  const text = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};
export const toCsv = (rows) => rows.map((row) => row.map(cell).join(',')).join('\r\n');

export const downloadCsv = (name, rows) => {
  // The first character tells Excel that the file uses GH₵ and accents.
  const url = URL.createObjectURL(new Blob(['\uFEFF', toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
