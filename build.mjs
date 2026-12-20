import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
const template = readFileSync(join(src, 'template.html'), 'utf8');
const style = readFileSync(join(src, 'style.css'), 'utf8');
const jsDir = join(src, 'js');
const files = readdirSync(jsDir).filter(f => f.endsWith('.js')).sort();
const script = files.map(f => `\n// ===== ${f} =====\n` + readFileSync(join(jsDir, f), 'utf8')).join('\n');
if (script.includes('</script>')) throw new Error('script contains closing script tag');
const out = template.replace('/*__STYLE__*/', () => style).replace('/*__SCRIPT__*/', () => script);
writeFileSync(join(here, 'index.html'), out, 'utf8');
const kb = (Buffer.byteLength(out, 'utf8') / 1024).toFixed(1);
console.log(`Built index.html (${kb} KB) from ${files.length} modules: ${files.join(', ')}`);
