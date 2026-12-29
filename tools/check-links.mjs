// Checks every relative link, picture and heading anchor in the Markdown files of the repository.
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
const ROOT = resolve(process.argv[2] ?? resolve(import.meta.dirname, '..'));
// With Git, only files that belong to the repository are read. In a downloaded copy without Git, all files except installed and generated ones.
const SKIP = ['node_modules', '.git', '.qa-tmp', 'dist', 'data', 'ci-results']; const walk = (d) => readdirSync(resolve(ROOT, d), { withFileTypes: true }).flatMap((e) => (SKIP.includes(e.name) && (d === '.' || e.name === 'node_modules') ? [] : e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const files = !process.argv[2] && existsSync(resolve(ROOT, '.git')) ? execSync('git ls-files --cached --others --exclude-standard', { cwd: ROOT }).toString().split('\n') : walk('.');
const slug = (s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}_ -]/gu, '').replace(/ /g, '-');
const anchors = (f) => { const seen = {}; return new Set(readFileSync(f, 'utf8').replace(/```[\s\S]*?```/g, '').split('\n').filter((l) => /^#{1,6} /.test(l)).map((l) => { const s = slug(l.replace(/^#+ /, '')); const n = seen[s] = (seen[s] ?? -1) + 1; return n ? `${s}-${n}` : s; })); };
let links = 0; const bad = [];
for (const f of files.map((x) => x.trim()).filter((x) => x.endsWith('.md') && existsSync(resolve(ROOT, x)) && !x.includes('README.template'))) {
  const file = resolve(ROOT, f); const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  for (const [, url] of [...text.matchAll(/\]\(([^)\s]+)\)/g), ...text.matchAll(/(?:href|src)="([^"]+)"/g)]) {
    if (/^(https?:|mailto:)/.test(url)) continue; links++;
    const [path, hash] = decodeURI(url).split('#'); const target = path ? resolve(dirname(file), path) : file;
    if (!existsSync(target)) bad.push(`${f}: ${url} does not exist`);
    else if (relative(ROOT, target).startsWith('..')) bad.push(`${f}: ${url} leaves the repository`);
    else if (hash && statSync(target).isFile() && target.endsWith('.md') && !anchors(target).has(hash)) bad.push(`${f}: ${url} has no such heading`);
  }
}
console.log(`${links} relative links checked, ${bad.length} broken`); if (bad.length) { console.log([...new Set(bad)].slice(0, 40).join('\n')); process.exit(1); }
