import fs from 'node:fs';
import path from 'node:path';

const rawOrigin = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const origin = rawOrigin.replace(/\/+$/, '');

const templatePath = path.resolve(import.meta.dirname, '../manifest.template.json');
const distDir = path.resolve(import.meta.dirname, '../dist');
fs.mkdirSync(distDir, { recursive: true });

const content = fs.readFileSync(templatePath, 'utf8').replaceAll('__APP_ORIGIN__', origin);
fs.writeFileSync(path.join(distDir, 'manifest.json'), content, 'utf8');
console.log(`Wrote dist/manifest.json with origin ${origin}`);
