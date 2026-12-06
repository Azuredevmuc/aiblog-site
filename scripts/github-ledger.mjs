import { readFile, appendFile } from 'node:fs/promises';
import { checkApproval, emptyLedger, reserveRelease, finishRelease, validateLedger } from './release-lib.mjs';

const branch = 'release-state';
const filePath = 'release-metadata/ledger.json';
const repository = process.env.GITHUB_REPOSITORY;
const token = process.env.GH_TOKEN;
if (repository !== 'Azuredevmuc/aiblog-site' || !token) throw new Error('Authentifizierter Repository-Kontext fehlt.');
async function api(path, options = {}) {
  const response = await fetch(`https://api.github.com/repos/${repository}/${path}`, { ...options, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub Ledger API fehlgeschlagen: HTTP ${response.status}. Keine automatische Überschreibung.`);
  return response.status === 204 ? {} : response.json();
}
async function load() {
  const file = await api(`contents/${filePath}?ref=${branch}`);
  if (!file) return { ledger: emptyLedger(), sha: undefined };
  const ledger = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
  validateLedger(ledger);
  return { ledger, sha: file.sha };
}
async function save(ledger, sha, message) {
  const ref = await api(`git/ref/heads/${branch}`);
  if (!ref) {
    const main = await api('git/ref/heads/main');
    if (!main?.object?.sha) throw new Error('main-Branch fehlt.');
    await api('git/refs', { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: main.object.sha }) });
  }
  // Contents API sha is the compare-and-swap precondition. Conflicts fail closed.
  await api(`contents/${filePath}`, { method: 'PUT', body: JSON.stringify({ message, branch, content: Buffer.from(JSON.stringify(ledger, null, 2) + '\n').toString('base64'), ...(sha ? { sha } : {}) }) });
}
const mode = process.argv[2];
if (mode === 'reserve') {
  const manifest = JSON.parse(await readFile('.release/manifest.json', 'utf8'));
  const approval = checkApproval(manifest, { eventName: process.env.GITHUB_EVENT_NAME, actor: process.env.GITHUB_ACTOR, triggeringActor: process.env.GITHUB_TRIGGERING_ACTOR, repository, ref: process.env.GITHUB_REF, revision: process.env.APPROVED_SHA, digest: process.env.APPROVED_DIGEST });
  const current = await load();
  const result = reserveRelease(current.ledger, manifest, approval);
  if (!result.alreadyPublished) await save(result.ledger, current.sha, `Reserve release ${manifest.revision.slice(0, 12)}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `id=${result.id}\nalready_published=${result.alreadyPublished}\n`);
  console.log(result.alreadyPublished ? 'Diese exakte Fassung wurde bereits veröffentlicht; kein erneutes Deployment.' : 'Autorenfreigabe und Tageslimit geprüft; Release reserviert.');
} else if (mode === 'finish') {
  const current = await load();
  const ledger = finishRelease(current.ledger, process.env.RELEASE_ID);
  await save(ledger, current.sha, 'Record successful Pages release');
  console.log('Veröffentlichung im öffentlichen Veröffentlichungsprotokoll bestätigt.');
} else throw new Error('Erwartet: reserve oder finish.');
