import fs from 'node:fs';
import path from 'node:path';
import AdmZip from 'adm-zip';

const distDir = path.resolve(import.meta.dirname, '../dist');
const outZip = path.resolve(import.meta.dirname, '../phishshield-extension.zip');
const webPublicZip = path.resolve(import.meta.dirname, '../../web/public/phishshield-extension.zip');

const zip = new AdmZip();
zip.addLocalFolder(distDir, 'dist');
zip.writeZip(outZip);

fs.mkdirSync(path.dirname(webPublicZip), { recursive: true });
fs.copyFileSync(outZip, webPublicZip);

console.log(`Created ${outZip} and copied to ${webPublicZip}`);
