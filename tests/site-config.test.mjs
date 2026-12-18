import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readSiteConfig, normalizeSiteUrl, normalizeBasePath } from '../src/lib/site-config.mjs';

test('Die eingecheckte Konfiguration liefert die öffentliche Adresse ohne Unterpfad', () => {
  assert.deepEqual(readSiteConfig({ env: {} }), { site: 'https://somewhatelse.de', base: '/' });
});

test('Werte werden getrimmt und vereinheitlicht; ungültige Werte brechen mit klarer Meldung ab', () => {
  assert.equal(normalizeSiteUrl(' https://somewhatelse.de/ '), 'https://somewhatelse.de');
  assert.equal(normalizeBasePath(' /blog/ '), '/blog');
  assert.equal(normalizeBasePath(''), '/');
  for (const bad of ['http://somewhatelse.de', 'https://somewhatelse.de/blog', 'https://somewhatelse.de/?x=1', 'kein-url'])
    assert.throws(() => normalizeSiteUrl(bad), /site\.config\.json: siteUrl/);
  for (const bad of ['blog', '/Blog', '/blog//x', '/../x']) assert.throws(() => normalizeBasePath(bad), /basePath/);
});

test('Umgebungswerte überschreiben nur, wenn sie gesetzt sind (Tests, Vorschau)', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'site-config-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'site.config.json');
  await writeFile(file, JSON.stringify({ schemaVersion: 1, siteUrl: 'https://somewhatelse.de', basePath: '/' }));
  assert.deepEqual(readSiteConfig({ file, env: { PUBLIC_SITE_URL: ' ', PUBLIC_BASE_PATH: '' } }), {
    site: 'https://somewhatelse.de',
    base: '/'
  });
  assert.deepEqual(readSiteConfig({ file, env: { PUBLIC_SITE_URL: 'https://example.test', PUBLIC_BASE_PATH: '/aiblog' } }), {
    site: 'https://example.test',
    base: '/aiblog'
  });
  await writeFile(file, JSON.stringify({ schemaVersion: 2, siteUrl: 'https://somewhatelse.de', basePath: '/' }));
  assert.throws(() => readSiteConfig({ file, env: {} }), /schemaVersion/);
});
