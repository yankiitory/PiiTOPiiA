import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const git = (args, options = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf8', ...options }).trim();
// Pages must serve the bundled output: source world.js imports npm packages.
execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
const source = git(['rev-parse', 'HEAD']);
await writeFile(join(root, 'dist', '.nojekyll'), '');
await writeFile(join(root, 'dist', 'build-info.json'), JSON.stringify({ source, builtAt: new Date().toISOString() }) + '\n');
const remote = git(['ls-remote', 'origin', 'refs/heads/gh-pages']).split(/\s/)[0];
if (remote) git(['fetch', '--quiet', 'origin', 'gh-pages']);
const temporary = await mkdtemp(join(tmpdir(), 'piitopia-pages-'));
try {
  // A separate index publishes dist without changing the source checkout or staging area.
  const options = { cwd: join(root, 'dist'), env: { ...process.env, GIT_INDEX_FILE: join(temporary, 'index') } };
  const prefix = ['--git-dir=' + git(['rev-parse', '--absolute-git-dir']), '--work-tree=' + join(root, 'dist')];
  git([...prefix, 'read-tree', '--empty'], options);
  git([...prefix, 'add', '--all', '--force', '.'], options);
  const tree = git([...prefix, 'write-tree'], options);
  const commit = git(['commit-tree', tree, ...(remote ? ['-p', remote] : []), '-m', `Deploy complete Piitopia build from ${source.slice(0, 7)}`]);
  execFileSync('git', ['push', 'origin', `${commit}:refs/heads/gh-pages`], { cwd: root, stdio: 'inherit' });
  console.log(`Published all build files and assets from ${source.slice(0, 7)} to gh-pages.`);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
