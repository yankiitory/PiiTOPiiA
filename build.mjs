import { cp, mkdir, rm } from 'node:fs/promises';
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'style.css', 'main.js', 'audio.js', 'avatar.js', 'color.js', 'customize.js', 'editor.js', 'material.js', 'id-card.js', 'menu.js', 'phone.js', 'phone-video.js', 'npc-dialog.js', 'npc-video.js', 'assets']) {
  await cp(file, `dist/${file}`, { recursive: true });
}
const { build } = await import('esbuild');
await build({ entryPoints: ['world.js','street.js','townmap.js','laboratory.js'], bundle: true, format: 'esm', minify: true, splitting: true, outdir: 'dist', chunkNames: 'shared/[hash]' });
console.log('PIITOPIA built in dist/');
