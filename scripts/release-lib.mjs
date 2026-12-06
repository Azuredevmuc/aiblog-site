import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { resolve, relative, join } from 'node:path';

export const sha256 = value => createHash('sha256').update(value).digest('hex');
export const validRevision = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
export const validDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export function assert(condition, message) { if (!condition) throw new Error(message); }
export function berlinDate(now = new Date()) {
  const values = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(p => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    assert(!entry.isSymbolicLink(), `Symbolische Links sind im Release unzulässig: ${path}`);
    if (entry.isDirectory()) result.push(...await walk(path));
    else if (entry.isFile()) result.push(path);
    else throw new Error(`Unzulässiger Dateityp: ${path}`);
  }
  return result.sort();
}
function field(frontmatter, name) {
  const match = frontmatter.match(new RegExp('^' + name + ':\\s*(.*?)\\s*$', 'm'));
  return match?.[1].replace(/^(['"])(.*)\1$/, '$2');
}
export async function makeManifest(root, revision) {
  assert(validRevision(revision), 'Eine vollständige Commit-SHA ist erforderlich.');
  const dist = resolve(root, 'dist');
  const files = [];
  for (const file of await walk(dist)) {
    const path = relative(dist, file).replaceAll('\\', '/');
    assert(!/(^|\/)(?:editorial|logs|\.git|\.env(?:\..*)?|AGENTS\.md|release-ledger\.json)(\/|$)/i.test(path), `Private Datei im Build: ${path}`);
    const data = await readFile(file);
    files.push({ path, bytes: data.length, sha256: sha256(data) });
  }
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  assert(files.some(file => file.path === 'index.html'), 'dist/index.html fehlt.');
  const articles = [];
  const contentDir = join(root, 'src', 'content', 'articles');
  for (const path of await walk(contentDir)) {
    if (!/\.md$/i.test(path)) continue;
    const source = await readFile(path, 'utf8');
    const header = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
    assert(header !== undefined, `Frontmatter fehlt: ${path}`);
    const status = field(header, 'status');
    assert(['draft', 'published'].includes(status), `Ungültiger Artikelstatus: ${path}`);
    const id = relative(contentDir, path).replaceAll('\\', '/').replace(/\.md$/i, '');
    if (status === 'published') articles.push({ id, sha256: sha256(source) });
    else {
      const encodedId = encodeURI(id);
      assert(!files.some(file => file.path === `artikel/${id}/index.html` || file.path === `articles/${id}/index.html` || file.path === `artikel/${encodedId}/index.html`), `Entwurfsroute im Build: ${id}`);
      // Long distinctive paragraphs detect leaked draft bodies in feeds, exports and search indexes.
      const body = source.slice(source.indexOf('---', 3) + 3).trim();
      const marker = body.split(/\r?\n\s*\r?\n/).find(p => p.length > 100 && !p.startsWith('#'));
      if (marker) for (const output of files.filter(f => /\.(html|xml|json|md|txt)$/.test(f.path))) {
        const rendered = await readFile(join(dist, output.path), 'utf8');
        assert(!rendered.includes(marker), `Entwurfstext im Build: ${output.path}`);
      }
    }
  }
  articles.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const payload = { schemaVersion: 1, revision, files, articles };
  return { ...payload, digest: sha256(JSON.stringify(payload)) };
}
export function checkApproval(manifest, context) {
  assert(context.eventName === 'workflow_dispatch', 'Veröffentlichung erfordert eine manuelle Autorenaktion.');
  assert(context.repository === 'Azuredevmuc/aiblog-site', 'Unbekanntes Repository.');
  assert(context.actor?.toLowerCase() === 'azuredevmuc' && context.triggeringActor?.toLowerCase() === 'azuredevmuc', 'Nur Azuredevmuc darf freigeben.');
  assert(context.ref === 'refs/heads/main', 'Freigabe muss den vertrauenswürdigen main-Workflow verwenden.');
  assert(validRevision(context.revision) && context.revision === manifest.revision, 'Commit-SHA stimmt nicht mit der freigegebenen Fassung überein.');
  assert(validDigest(context.digest) && context.digest === manifest.digest, 'Digest stimmt nicht mit der freigegebenen Fassung überein.');
  return { actor: context.actor, revision: context.revision, digest: context.digest };
}
export function emptyLedger() { return { schemaVersion: 1, releases: [] }; }
export function validateLedger(ledger) {
  assert(ledger?.schemaVersion === 1 && Array.isArray(ledger.releases), 'Ungültiges Veröffentlichungsprotokoll.');
  for (const item of ledger.releases) assert(validRevision(item.revision) && validDigest(item.digest) && Array.isArray(item.articles) && Array.isArray(item.newIds) && /^\d{4}-\d{2}-\d{2}$/.test(item.day) && ['reserved', 'published'].includes(item.status), 'Beschädigter Ledger-Eintrag.');
}
export function reserveRelease(inputLedger, manifest, approval, now = new Date()) {
  validateLedger(inputLedger);
  assert(approval.revision === manifest.revision && approval.digest === manifest.digest, 'Veraltete Freigabe.');
  const ledger = structuredClone(inputLedger);
  const id = `${manifest.revision}:${manifest.digest}`;
  const existing = ledger.releases.find(item => item.id === id);
  if (existing?.status === 'published') return { ledger, id, alreadyPublished: true };
  const day = berlinDate(now);
  const publishedIds = new Set(ledger.releases.filter(item => item.status === 'published').flatMap(item => item.articles.map(article => article.id)));
  const newIds = manifest.articles.map(item => item.id).filter(articleId => !publishedIds.has(articleId));
  // Reserve both possible calendar days while deployment is in flight. This prevents a
  // deployment crossing midnight from escaping the daily quota. Finalization releases the extra day.
  const nextDay = new Date(Date.parse(day + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10);
  const reservedDays = [day, nextDay];
  for (const candidateDay of reservedDays) {
    const otherReservations = new Set(ledger.releases.filter(item => item.id !== id && (item.status === 'published' ? item.day === candidateDay : (item.reservedDays || [item.day]).includes(candidateDay))).flatMap(item => item.newIds));
    const total = new Set([...otherReservations, ...newIds]);
    assert(total.size <= 2, 'Tageslimit von zwei neuen Blogartikeln (Europe/Berlin) überschritten.');
  }
  const entry = { id, revision: manifest.revision, digest: manifest.digest, actor: approval.actor, articles: manifest.articles, newIds, day, reservedDays, status: 'reserved', reservedAt: now.toISOString() };
  if (existing) Object.assign(existing, entry);
  else ledger.releases.push(entry);
  return { ledger, id, alreadyPublished: false };
}
export function finishRelease(inputLedger, id, now = new Date()) {
  validateLedger(inputLedger);
  const ledger = structuredClone(inputLedger);
  const entry = ledger.releases.find(item => item.id === id);
  assert(entry, 'Unbekannte Reservierung.');
  assert((entry.reservedDays || [entry.day]).includes(berlinDate(now)) || entry.status === 'published', 'Reservierungszeit überschritten: manuelle Prüfung erforderlich.');
  if (entry.status !== 'published') entry.day = berlinDate(now);
  entry.status = 'published';
  entry.publishedAt ??= now.toISOString();
  return ledger;
}
