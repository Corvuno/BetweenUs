// Builds the picture page of the way of seeing from its text record, so the two never drift.
// The page shows every picture next to what was seen in it; the images load from the same folder.
// Run after editing the text: node scripts/build-way-of-seeing.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../.claude/keeper/references/', import.meta.url);
const md = readFileSync(new URL('way-of-seeing.md', dir), 'utf8');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');

const out = [];
let para = [];
let item = null;
let inList = false;

const flushItem = () => {
  if (item !== null) out.push(`<li>${inline(item)}</li>`);
  item = null;
};
const flushPara = () => {
  if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`);
  para = [];
};
const closeList = () => {
  flushItem();
  if (inList) out.push('</ul>');
  inList = false;
};

for (const raw of md.split('\n')) {
  const line = raw.trimEnd();
  if (line.startsWith('>')) continue; // notes for whoever edits the text, not part of the page
  const heading = /^(#{1,3})\s+(.*)$/.exec(line);
  const images = [...line.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1]);
  if (heading) {
    flushPara();
    closeList();
    const n = heading[1].length;
    out.push(`<h${n}>${inline(heading[2])}</h${n}>`);
  } else if (images.length) {
    flushPara();
    closeList();
    const tags = images.map((src) => `<a href="${src}"><img src="${src}" alt="" loading="lazy"></a>`);
    out.push(`<p class="imgs n${images.length}">${tags.join('')}</p>`);
  } else if (line.startsWith('- ')) {
    flushPara();
    flushItem();
    if (!inList) out.push('<ul>');
    inList = true;
    item = line.slice(2);
  } else if (line === '') {
    flushPara();
    closeList();
  } else if (item !== null) {
    item += ` ${line.trim()}`;
  } else {
    para.push(line.trim());
  }
}
flushPara();
closeList();

const html = `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The way of seeing</title>
<!-- Built from way-of-seeing.md by scripts/build-way-of-seeing.mjs. Edit the text there, then rebuild. -->
<style>
body{background:#141414;color:#eee6d6;font:17px/1.55 Georgia,serif;max-width:760px;margin:0 auto;padding:20px}
h1,h2,h3{color:#d8b56a;font-weight:normal}
h2{border-top:1px solid #6b5a33;padding-top:18px;margin-top:36px}
.imgs{display:flex;gap:8px;margin:12px 0}
.imgs a{flex:1;min-width:0}
.imgs img{width:100%;height:auto;display:block}
code{color:#bba}
li{margin:6px 0}
</style>
${out.join('\n')}
</html>
`;

writeFileSync(new URL('way-of-seeing.html', dir), html);
console.log('Wrote .claude/keeper/references/way-of-seeing.html');
