// Backs files the site loads from other hosts up to a GitHub release, as one tar. Run every
// month by .github/workflows/backup-sources.yml, or by hand. Each file is kept in `dir` under
// the path it is given, and fetched only when it is missing there; with `dir` empty, the
// release's tar is unpacked into it first, so a run with a source gone never uploads less
// than the release already had. It uploads only when something was fetched. `gh` has to be
// signed in to the repository.
import { execFileSync } from 'node:child_process';
import { access, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { timedFetch } from './fetch.mjs';

// GitHub takes no release file of 2 GiB or more.
const MAX_TAR_BYTES = 2 * 1024 ** 3;

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const exists = p => access(p).then(() => true, () => false);

// `files` maps each path under `dir` to the address it is fetched from and, where the file
// is kept in another form, the function that makes that form of the fetched bytes.
export async function backupToRelease({ name, dir, release, title, notes, files }) {
  const tar = `${dir}.tar`;

  // 1. With nothing on disk, start from what the release has. A download that fails stops the
  // run: going on without it would replace the backup with only what the sources still have.
  await mkdir(dir, { recursive: true });
  const hasRelease = JSON.parse(gh('release', 'list', '--limit', '100', '--json', 'tagName')).some(r => r.tagName === release);
  if (hasRelease && !(await readdir(dir)).length) {
    gh('release', 'download', release, '-p', path.basename(tar), '-O', tar, '--clobber');
    execFileSync('tar', ['-xf', tar, '-C', dir]);
  }

  // 2. Fetch what is missing, four at a time.
  const missing = [];
  for (const file of files.keys()) if (!(await exists(path.join(dir, file)))) missing.push(file);
  const failed = [];
  let added = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let file; (file = missing.shift());) {
      const { url, convert } = files.get(file);
      try {
        const res = await timedFetch(url);
        if (!res.ok) throw new Error(String(res.status));
        const bytes = Buffer.from(await res.arrayBuffer());
        await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
        await writeFile(path.join(dir, file), convert ? await convert(bytes) : bytes);
        added++;
      } catch (err) {
        failed.push(`${url} (${err.message})`);
      }
    }
  }));
  console.log(`${name}: ${files.size} files, ${added} fetched, ${failed.length} failed`);
  if (failed.length) console.warn(failed.join('\n'));
  // A 404 is a file the source never had. Anything else fails the run once the upload is done.
  if (failed.some(line => !line.endsWith('(404)'))) process.exitCode = 1;

  // 3. Upload, only when something was added. `gh release upload --clobber` deletes the old
  // file before it sends the new one, so the new tar goes up under a name of its own and takes
  // the old one's place only once it is there.
  if (!added) return;
  const newTar = `${dir}.new.tar`;
  execFileSync('tar', ['-cf', newTar, '-C', dir, '.']);
  const { size } = await stat(newTar);
  if (size >= MAX_TAR_BYTES) throw new Error(`${name}: the tar is ${Math.round(size / 1048576)} MiB, over GitHub's 2 GiB a file; split the set`);
  // A pre-release, so that the repository's "Latest release" is not a backup's tar.
  if (!hasRelease) gh('release', 'create', release, '--prerelease', '--title', title, '--notes', notes);
  gh('release', 'upload', release, newTar, '--clobber');
  const assets = JSON.parse(gh('api', `repos/{owner}/{repo}/releases/tags/${release}`)).assets;
  const idOf = file => assets.find(a => a.name === path.basename(file))?.id;
  if (idOf(tar)) gh('api', '-X', 'DELETE', `repos/{owner}/{repo}/releases/assets/${idOf(tar)}`);
  gh('api', '-X', 'PATCH', `repos/{owner}/{repo}/releases/assets/${idOf(newTar)}`, '-f', `name=${path.basename(tar)}`);
  // What the release holds as of this run, for whoever opens it.
  gh('release', 'edit', release, '--notes',
    `${notes}\n\nLast updated ${new Date().toISOString().slice(0, 10)}: ${files.size} files, ${Math.round(size / 1048576)} MB.`);
  console.log(`${name}: uploaded ${path.basename(tar)} to the ${release} release`);
}
