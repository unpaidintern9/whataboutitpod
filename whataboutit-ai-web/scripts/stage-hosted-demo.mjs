import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { posix as path } from 'node:path';
import ts from 'typescript';

const root = new URL('../', import.meta.url);
const output = new URL('public/', root);
const browserServerModules = new Set([
  'dist/server/api/adapter.js',
  'dist/server/storage/demo-state.js',
  'dist/server/storage/lifecycle.js',
]);
const visited = new Set();

async function stage(file) {
  const target = new URL(file, output);
  await mkdir(new URL('./', target), { recursive: true });
  await copyFile(new URL(file, root), target);
}

async function stageModule(file) {
  if (!/^dist\/[a-zA-Z0-9_/-]+\.js$/.test(file) ||
      (file.startsWith('dist/server/') && !browserServerModules.has(file))) {
    throw new Error(`Module is outside the hosted demo boundary: ${file}`);
  }
  if (visited.has(file)) return;
  visited.add(file);
  const source = await readFile(new URL(file, root), 'utf8');
  for (const { fileName } of ts.preProcessFile(source, true).importedFiles) {
    if (!fileName.startsWith('./') && !fileName.startsWith('../')) {
      throw new Error(`Unsupported browser import in ${file}: ${fileName}`);
    }
    await stageModule(path.join(path.dirname(file), fileName));
  }
  await stage(file);
}

await rm(output, { recursive: true, force: true });
await stageModule('dist/app/main.js');
for (const file of [
  'index.html',
  'manifest.webmanifest',
  'brand/tokens/theme.css',
  'brand/assets/demo-icon-192.png',
  'brand/assets/demo-icon-512.png',
]) {
  await stage(file);
}
await writeFile(new URL('live-status.json', output), '{"enabled":false}\n');
