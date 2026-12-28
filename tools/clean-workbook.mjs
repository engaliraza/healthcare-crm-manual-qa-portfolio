// Removes what Excel adds about the computer and the person: account name, folder path, printer settings.
import JSZip from 'jszip';
import { readFileSync, writeFileSync } from 'node:fs';
const [file] = process.argv.slice(2); const zip = await JSZip.loadAsync(readFileSync(file)); const edit = async (p, f) => { const e = zip.file(p); if (e) zip.file(p, f(await e.async('string'))); };
await edit('docProps/core.xml', (s) => s.replace(/<dc:creator>.*?<\/dc:creator>/, '<dc:creator>Ali Raza</dc:creator>').replace(/<cp:lastModifiedBy>.*?<\/cp:lastModifiedBy>/, '<cp:lastModifiedBy>Ali Raza</cp:lastModifiedBy>'));
await edit('docProps/app.xml', (s) => s.replace(/<Company>.*?<\/Company>/, '<Company></Company>').replace(/<Manager>.*?<\/Manager>/, ''));
await edit('xl/workbook.xml', (s) => s.replace(/<mc:AlternateContent[^>]*>(?:(?!<\/mc:AlternateContent>).)*absPath.*?<\/mc:AlternateContent>/s, '').replace(/<xr:revisionPtr[^>]*\/>/, ''));
for (const p of Object.keys(zip.files)) if (/printerSettings/.test(p)) zip.remove(p);
for (const p of Object.keys(zip.files)) { if (/worksheets\/_rels\/.*\.rels$/.test(p)) await edit(p, (s) => s.replace(/<Relationship [^>]*printerSettings[^>]*\/>/g, '')); if (/worksheets\/sheet\d+\.xml$/.test(p)) await edit(p, (s) => s.replace(/(<pageSetup[^>]*?) r:id="[^"]*"/, '$1')); }
await edit('[Content_Types].xml', (s) => s.replace(/<(?:Default|Override)[^>]*printerSettings[^>]*\/>/g, ''));
writeFileSync(file, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } }));
const all = (await Promise.all(Object.values((await JSZip.loadAsync(readFileSync(file))).files).filter((f) => /\.(xml|rels)$/.test(f.name)).map((f) => f.async('string')))).join('\n');
for (const re of [/[A-Z]:\\/, /Users[\\/]/i, /absPath/, /@gmail/i]) if (re.test(all)) throw new Error(`Private trace in the workbook: ${re}`);
console.log('workbook metadata is clean');
