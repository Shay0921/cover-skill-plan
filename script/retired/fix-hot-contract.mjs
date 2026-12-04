// hot contract fix: '' -> '-' in plan; comment wording in template
import fs from 'node:fs';
const pf = 'workspaces/2026-12-02-clay-coffee-full/plan.json';
let src = fs.readFileSync(pf, 'utf8');
src = src.split('"hot": ""').join('"hot": "-"');
fs.writeFileSync(pf, src);

const tf = 'styles/claude-clay/templates.html';
let tpl = fs.readFileSync(tf, 'utf8');
tpl = tpl.split('条目给 hot:" hot" 高亮，其余填 ""').join('条目给 hot:" hot" 高亮，其余填 "-"');
tpl = tpl.split('hot:" hot" 为高亮行').join('hot:" hot" 为高亮行，普通行填 "-"');
fs.writeFileSync(tf, tpl);
console.log('contract updated');
