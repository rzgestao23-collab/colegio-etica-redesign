import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, posix, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
const input = join(project, 'site');
const output = join(project, 'dist');
const manifestPath = join(project, 'site-manifest.json');
const approvedManifestSha256 = '50199355cdc0e99ea43482eac1d437293f241d6e75a387a6d9ddbecd340c7959';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function safeRelative(value) {
  assert.equal(typeof value, 'string', 'A manifest path must be text');
  assert.ok(value.length > 0 && !value.includes('\\') && !value.includes('\0'), 'Invalid manifest path');
  assert.ok(!value.startsWith('/') && value === posix.normalize(value), 'Absolute or unnormalized path');
  assert.ok(value.split('/').every(part => part && part !== '.' && part !== '..'), 'Path traversal rejected');
  return value;
}

function inside(root, relative) {
  safeRelative(relative);
  const target = resolve(root, ...relative.split('/'));
  assert.ok(target.startsWith(root + sep), 'Path outside the selected layout');
  return target;
}

async function infoOrMissing(path) {
  try {
    return await lstat(path);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function regularDirectory(path) {
  const info = await lstat(path);
  assert.ok(!info.isSymbolicLink() && info.isDirectory(), 'Directory symlink or non-directory rejected');
  assert.equal(await realpath(path), path, 'Directory resolves outside its selected path');
}

async function regularFile(path) {
  const info = await lstat(path);
  assert.ok(!info.isSymbolicLink() && info.isFile(), 'Symlink or special file rejected');
  assert.equal(await realpath(path), path, 'File resolves outside its selected path');
  return info;
}

async function inventory(directory, allowedDirectories, prefix = '') {
  await regularDirectory(directory);
  const files = [];
  for (const entry of await readdir(directory)) {
    const relative = safeRelative(prefix + entry);
    // Each canonical directory is walked without following symlinks.
    const actual = inside(directory, entry);
    const info = await lstat(actual);
    assert.ok(!info.isSymbolicLink(), 'Symlink rejected: ' + relative);
    if (info.isDirectory()) {
      assert.ok(allowedDirectories.has(relative), 'Directory outside the approved layout: ' + relative);
      files.push(...await inventory(actual, allowedDirectories, relative + '/'));
    } else {
      assert.ok(info.isFile(), 'Special file rejected: ' + relative);
      await regularFile(actual);
      files.push({ path: relative, actual });
    }
  }
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

async function verifyFile(path, expected) {
  const info = await regularFile(path);
  assert.equal(info.size, expected.bytes, 'File size differs: ' + expected.path);
  const bytes = await readFile(path);
  assert.equal(digest(bytes), expected.sha256, 'File SHA-256 differs: ' + expected.path);
  return bytes;
}

async function ensureParents(root, relative) {
  let current = root;
  for (const part of relative.split('/').slice(0, -1)) {
    current = join(current, part);
    if (!(await infoOrMissing(current))) await mkdir(current);
    await regularDirectory(current);
  }
}

async function main() {
  await regularDirectory(project);
  await regularFile(manifestPath);
  const manifestBytes = await readFile(manifestPath);
  assert.equal(digest(manifestBytes), approvedManifestSha256, 'Approved inventory was modified');
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.fileCount, 57);
  assert.equal(manifest.totalBytes, 18472270);
  assert.equal(manifest.files.length, 57);
  const expected = new Map();
  const directories = new Set();
  for (const file of manifest.files) {
    safeRelative(file.path);
    assert.ok(!expected.has(file.path), 'Duplicate manifest path');
    assert.ok(Number.isSafeInteger(file.bytes) && file.bytes >= 0, 'Invalid byte count');
    assert.match(file.sha256, /^[a-f0-9]{64}$/);
    expected.set(file.path, file);
    let parent = posix.dirname(file.path);
    while (parent !== '.') {
      directories.add(parent);
      parent = posix.dirname(parent);
    }
  }
  assert.equal([...expected.values()].reduce((sum, file) => sum + file.bytes, 0), manifest.totalBytes);
  const selected = await inventory(input, directories);
  assert.deepEqual(selected.map(file => file.path).sort(), [...expected.keys()].sort(), 'Input inventory differs');
  // Validate every input before creating or copying any output.
  for (const file of selected) await verifyFile(file.actual, expected.get(file.path));

  if (!(await infoOrMissing(output))) await mkdir(output);
  await regularDirectory(output);
  const previous = await inventory(output, directories);
  for (const file of previous) {
    assert.ok(expected.has(file.path), 'Unexpected existing output: ' + file.path);
    await verifyFile(file.actual, expected.get(file.path));
  }
  const existing = new Set(previous.map(file => file.path));
  let copied = 0;
  for (const file of selected) {
    if (existing.has(file.path)) continue;
    const target = inside(output, file.path);
    await ensureParents(output, file.path);
    const bytes = await verifyFile(file.actual, expected.get(file.path));
    // Exclusive creation refuses an existing file or final-component symlink.
    await writeFile(target, bytes, { flag: 'wx', mode: 0o644 });
    copied++;
  }
  const completed = await inventory(output, directories);
  assert.deepEqual(completed.map(file => file.path).sort(), [...expected.keys()].sort(), 'Output inventory differs');
  for (const file of completed) await verifyFile(file.actual, expected.get(file.path));
  console.log(JSON.stringify({ status: 'passed', files: completed.length, bytes: manifest.totalBytes, copiedFiles: copied, approvedManifestSha256, viteRebuilt: false, networkUsed: false, serverIncluded: false }, null, 2));
}

main().catch(error => {
  console.error('Static build refused: ' + error.message);
  process.exitCode = 1;
});
