import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const FORBIDDEN_PERMISSIONS = [
  'tabs',
  'activeTab',
  'scripting',
  'webRequest',
  'webRequestBlocking',
  'cookies',
  'history',
  '<all_urls>',
  'http://*/*',
  'https://*/*',
];

describe('Chrome Extension MV3 Manifest Security', () => {
  it('contains only minimal permissions and no forbidden permissions or content scripts', () => {
    const templatePath = path.resolve(import.meta.dirname, '../manifest.template.json');
    const manifest = JSON.parse(fs.readFileSync(templatePath, 'utf8'));

    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions).toEqual(['storage', 'contextMenus']);
    expect(manifest.content_scripts).toBeUndefined();

    for (const perm of FORBIDDEN_PERMISSIONS) {
      expect(manifest.permissions).not.toContain(perm);
      expect(manifest.host_permissions).not.toContain(perm);
    }

    expect(manifest.host_permissions).toHaveLength(1);
    expect(manifest.content_security_policy.extension_pages).toContain("script-src 'self'");
    expect(manifest.content_security_policy.extension_pages).not.toContain('unsafe-eval');
  });
});
