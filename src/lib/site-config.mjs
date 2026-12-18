// Einzige Stelle, an der Adresse und Unterpfad der Website gelesen werden (site.config.json).
// PUBLIC_SITE_URL und PUBLIC_BASE_PATH überschreiben nur für Tests und die private Vorschau der Factory.
import { readFileSync } from 'node:fs';

const fail = message => {
  throw new Error('site.config.json: ' + message);
};

export function normalizeSiteUrl(raw) {
  const value = String(raw ?? '').trim();
  let url;
  try {
    url = new URL(value);
  } catch {
    fail('siteUrl ist keine gültige Adresse: "' + value.slice(0, 80) + '"');
  }
  if (url.protocol !== 'https:') fail('siteUrl muss https verwenden.');
  if (url.pathname !== '/' || url.search || url.hash || url.username || url.password)
    fail('siteUrl darf nur aus Schema und Host bestehen; den Unterpfad trägt basePath.');
  return url.origin;
}

export function normalizeBasePath(raw) {
  const value = String(raw ?? '').trim();
  if (value === '/' || value === '') return '/';
  if (!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?$/.test(value)) fail('basePath muss "/" oder ein Pfad wie "/blog" sein.');
  return value.replace(/\/$/, '');
}

export function readSiteConfig({ env = process.env, file = new URL('../../site.config.json', import.meta.url) } = {}) {
  const config = JSON.parse(readFileSync(file, 'utf8'));
  if (config.schemaVersion !== 1) fail('Unbekannte schemaVersion.');
  const siteOverride = String(env.PUBLIC_SITE_URL ?? '').trim();
  const baseOverride = String(env.PUBLIC_BASE_PATH ?? '').trim();
  return {
    site: normalizeSiteUrl(siteOverride || config.siteUrl),
    base: normalizeBasePath(baseOverride || config.basePath)
  };
}
