import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);

export const serverRoot = path.resolve(currentDir, '..', '..');
export const projectRoot = path.resolve(serverRoot, '..');
export const uploadsDir = path.resolve(serverRoot, 'uploads');
export const clientDistDir = path.resolve(projectRoot, 'client', 'dist');
