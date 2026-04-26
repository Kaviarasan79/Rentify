import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const clientSrc = path.join(projectRoot, 'client', 'src');
const serverSrc = path.join(projectRoot, 'server', 'src');

async function walk(dir, out = []) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full, out);
    } else if (/\.(js|jsx)$/.test(entry.name)) {
      out.push(full);
    }
  }

  return out;
}

async function validateSourceTree(root) {
  const files = await walk(root);
  for (const file of files) {
    const source = await fs.readFile(file, 'utf8');
    parse(source, {
      sourceType: 'module',
      plugins: file.endsWith('.jsx') ? ['jsx'] : []
    });
  }
  return files.length;
}

const clientFiles = await validateSourceTree(clientSrc);
const serverFiles = await validateSourceTree(serverSrc);

console.log(`Validated ${clientFiles + serverFiles} source files successfully.`);
console.log('Note: the workspace client still uses Vite for its own build script.');
