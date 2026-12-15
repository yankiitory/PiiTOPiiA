import { cp, mkdir, rm, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'style.css', 'main.js', 'audio.js', 'avatar.js', 'color.js', 'customize.js', 'editor.js', 'material.js', 'id-card.js', 'menu.js', 'phone.js', 'phone-video.js', 'npc-dialog.js', 'npc-video.js', 'assets']) {
  await cp(file, `dist/${file}`, { recursive: true });
}
const { build } = await import('esbuild');
await build({ entryPoints: ['world.js','street.js','townmap.js','laboratory.js'], bundle: true, format: 'esm', minify: true, splitting: true, outdir: 'dist', chunkNames: 'shared/[hash]' });
// Version the full module graph so returning browsers cannot mix old and new code.
const modules=(await readdir('dist',{recursive:true})).filter(path=>path.endsWith('.js')).sort();
const digest=createHash('sha256');
for(const path of modules){digest.update(path);digest.update(await readFile(`dist/${path}`));}
const runtime=`runtime-${digest.digest('hex').slice(0,12)}`;
await mkdir(`dist/${runtime}/shared`,{recursive:true});
for(const path of modules)await cp(`dist/${path}`,`dist/${runtime}/${path}`);
const css=await readFile('dist/style.css');
const stylesheet=`style-${createHash('sha256').update(css).digest('hex').slice(0,12)}.css`;
await writeFile(`dist/${stylesheet}`,css);
const html=(await readFile('dist/index.html','utf8'))
  .replace('href="./style.css"',`href="./${stylesheet}"`)
  .replace('src="./main.js"',`src="./${runtime}/main.js"`);
await writeFile('dist/index.html',html);
console.log('PIITOPIA built in dist/');
