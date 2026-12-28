// Small reader for the strategy document: headings, paragraphs, lists and tables. Used by the workbook and the PDFs.
export function blocks(md) {
  const out = []; const lines = md.split(/\r?\n/);
  const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*|`/g, '').trim();
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; let m;
    if ((m = /^(#+)\s+(.*)/.exec(l))) out.push({ type: 'heading', level: m[1].length, text: plain(m[2]) });
    else if (l.startsWith('|')) { const rows = []; while (lines[i]?.startsWith('|')) { if (!/^\|[\s:|-]+\|$/.test(lines[i])) rows.push(lines[i].split('|').slice(1, -1).map(plain)); i++; } i--; out.push({ type: 'table', header: rows[0], rows: rows.slice(1) }); }
    else if (/^- /.test(l)) { const items = []; while (/^- /.test(lines[i] ?? '')) items.push(plain(lines[i++].slice(2))); i--; out.push({ type: 'list', items }); }
    else if (l.trim()) { let t = l; while (lines[i + 1]?.trim() && !/^(#|\||- |```)/.test(lines[i + 1])) t += ` ${lines[++i]}`; out.push({ type: 'text', text: plain(t) }); }
  }
  return out;
}
