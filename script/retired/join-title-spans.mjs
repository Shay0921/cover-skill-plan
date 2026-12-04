// codemod: join adjacent spans inside h1/h2.title and p.sub blocks
// root cause: newline between </span> and <span> collapses to a visible space before the highlight word
import fs from 'node:fs';
const file = 'styles/claude-clay/templates.html';
let src = fs.readFileSync(file, 'utf8');
let joins = 0;
// block-scoped: h1/h2 with class containing "title", p with class containing "sub"
src = src.replace(/(<h[12][^>]*class="[^"]*title[^"]*"[^>]*>)([\s\S]*?)(<\/h[12]>)/g, (m, open, body, close) => {
  const nb = body.replace(/(<\/span>)[ \t]*\n[ \t]*(<span)/g, (mm, a, b) => { joins++; return a + b; });
  return open + nb + close;
});
src = src.replace(/(<p[^>]*class="[^"]*sub[^"]*"[^>]*>)([\s\S]*?)(<\/p>)/g, (m, open, body, close) => {
  const nb = body.replace(/(<\/span>)[ \t]*\n[ \t]*(<span)/g, (mm, a, b) => { joins++; return a + b; });
  return open + nb + close;
});
fs.writeFileSync(file, src);
console.log('joined span boundaries:', joins);
