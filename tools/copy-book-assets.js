import { access, copyFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = join(root, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.mjs');
const destination = join(root, 'app', 'pdf.worker.mjs');

try {
  await access(source);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
  console.log('Book assets: app/pdf.worker.mjs');
} catch (error) {
  console.error('Book assets: pdfjs-dist worker is missing. Run npm install first.');
  throw error;
}
