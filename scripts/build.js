// Bundles src/web/main.js and everything it imports into ONE inline <script> inside src/web/index.html,
// so the website is a single file (dist/index.html). No dependencies, plain Node.
// Run:  npm run build
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');

// Supports the module syntax used in src/: import x from '..' / import { a, b as c } from '..' and
// export default / export const|let|function|class / export { a, b }.
export function bundle(entry = 'web/main.js'){
  const defs = [], seen = new Set();
  const visit = id => {
    if (seen.has(id)) return;
    seen.add(id);
    const names = [];
    let code = fs.readFileSync(path.join(src, id), 'utf8');
    code = code.replace(/^import\s+(?:(\w+)|\{([^}]*)\})\s+from\s+'([^']+)';?[ \t]*$/gm, (m, def, named, from) => {
      const dep = path.posix.normalize(path.posix.join(path.posix.dirname(id), from));
      visit(dep);
      return def ? `const ${def} = __require('${dep}').default;`
                 : `const {${named.replace(/\s+as\s+/g, ': ')}} = __require('${dep}');`;
    });
    code = code
      .replace(/^export default /m, 'exports.default = ')
      .replace(/^export (?:async )?(?:function|class|const|let) (\w+)/gm, (m, n) => { names.push(n); return m.slice('export '.length); })
      .replace(/^export \{([^}]*)\};?[ \t]*$/gm, (m, list) => { list.split(',').forEach(n => names.push(n.trim())); return ''; });
    defs.push(`__defs['${id}'] = function(exports, __require){\n${code}\n${names.map(n => `exports.${n} = ${n};`).join('\n')}\n};`);
  };
  visit(entry);
  return `(function(){\nconst __defs = {}, __cache = {};\nfunction __require(id){ if (!__cache[id]){ __cache[id] = {}; __defs[id](__cache[id], __require); } return __cache[id]; }\n${defs.join('\n\n')}\n__require('${entry}');\n})();`;
}

export function build(){
  const template = fs.readFileSync(path.join(src, 'web/index.html'), 'utf8');
  if (!template.includes('/*__APP__*/')) throw new Error('src/web/index.html has no /*__APP__*/ marker');
  return template.replace('/*__APP__*/', () => bundle()); // a function, so "$&" etc. in the code are not treated as patterns
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href){
  const out = path.join(root, 'dist/index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, build());
  console.log('wrote ' + path.relative(root, out) + ' (' + fs.statSync(out).size + ' bytes)');
}
