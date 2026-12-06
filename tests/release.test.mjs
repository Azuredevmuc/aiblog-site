import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeManifest, checkApproval, reserveRelease, finishRelease, emptyLedger, berlinDate } from '../scripts/release-lib.mjs';

const revision = 'a'.repeat(40);
const digest = 'b'.repeat(64);
const manifest = (ids, rev = revision, hash = digest) => ({ revision: rev, digest: hash, articles: ids.map(id => ({ id, sha256: 'c'.repeat(64) })) });
const approve = m => ({ actor: 'Azuredevmuc', revision: m.revision, digest: m.digest });
const context = { repository: 'Azuredevmuc/aiblog-site', eventName: 'workflow_dispatch', actor: 'Azuredevmuc', triggeringActor: 'Azuredevmuc', ref: 'refs/heads/main', revision, digest };
const day = new Date('2026-12-06T12:00:00Z');

test('only explicit owner dispatch approves the exact source and bundle', () => {
  assert.equal(checkApproval(manifest([]), context).actor, 'Azuredevmuc');
  for (const mutation of [{ eventName: 'schedule' }, { actor: 'github-actions[bot]' }, { triggeringActor: 'other' }, { digest: 'c'.repeat(64) }, { revision: 'd'.repeat(40) }, { ref: 'refs/heads/other' }]) {
    assert.throws(() => checkApproval(manifest([]), { ...context, ...mutation }));
  }
});
test('Berlin calendar day includes timezone boundary', () => {
  assert.equal(berlinDate(new Date('2026-12-06T23:15:00Z')), '2026-12-07');
});
test('quota uses persistent reservations; duplicate retries and updates do not consume new slots', () => {
  const m = manifest(['one', 'two']);
  const reserved = reserveRelease(emptyLedger(), m, approve(m), day);
  assert.equal(reserveRelease(reserved.ledger, m, approve(m), day).ledger.releases.length, 1);
  const third = manifest(['one', 'two', 'three'], 'd'.repeat(40), 'e'.repeat(64));
  assert.throws(() => reserveRelease(reserved.ledger, third, approve(third), day), /Tageslimit/);
  const published = finishRelease(reserved.ledger, reserved.id, day);
  assert.equal(reserveRelease(published, m, approve(m), day).alreadyPublished, true);
  const update = manifest(['one', 'two'], 'f'.repeat(40), 'e'.repeat(64));
  assert.equal(reserveRelease(published, update, approve(update), day).ledger.releases.at(-1).newIds.length, 0);
  assert.throws(() => reserveRelease(published, update, approve(m), day), /Veraltete/);
});
test('failed reservation moved to next day is counted on that day', () => {
  const m = manifest(['one', 'two']);
  const reserved = reserveRelease(emptyLedger(), m, approve(m), day);
  const next = new Date('2026-12-07T12:00:00Z');
  const retry = reserveRelease(reserved.ledger, m, approve(m), next);
  assert.equal(retry.ledger.releases[0].day, '2026-12-07');
  const finished = finishRelease(reserved.ledger, reserved.id, next);
  assert.equal(finished.releases[0].day, '2026-12-07');
  assert.throws(() => finishRelease(reserved.ledger, reserved.id, new Date('2026-12-08T12:00:00Z')), /Reservierungszeit/);
});
test('draft route and private files are rejected; changing assets changes digest', async () => {
  const root = await mkdtemp(join(tmpdir(), 'aiblog-release-'));
  try {
    await mkdir(join(root, 'dist'), { recursive: true });
    await mkdir(join(root, 'src/content/articles'), { recursive: true });
    await writeFile(join(root, 'dist/index.html'), '<h1>Public</h1>');
    await writeFile(join(root, 'src/content/articles/draft.md'), '---\ntitle: Secret\nstatus: draft\n---\nPrivate draft');
    const first = await makeManifest(root, revision);
    assert.equal(first.articles.length, 0);
    await writeFile(join(root, 'dist/asset.svg'), '<svg/>');
    const second = await makeManifest(root, revision);
    assert.notEqual(first.digest, second.digest);
    await mkdir(join(root, 'dist/artikel/draft'), { recursive: true });
    await writeFile(join(root, 'dist/artikel/draft/index.html'), 'Oops');
    await assert.rejects(makeManifest(root, revision), /Entwurfsroute/);
    await rm(join(root, 'dist/artikel'), { recursive: true });
    await writeFile(join(root, 'dist/.env'), 'private');
    await assert.rejects(makeManifest(root, revision), /Private Datei/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('reservation protects both sides of Berlin midnight until success', () => {
  const first = manifest(['one', 'two']);
  const beforeMidnight = new Date('2026-12-06T22:59:00Z');
  const pending = reserveRelease(emptyLedger(), first, approve(first), beforeMidnight);
  const third = manifest(['three'], 'd'.repeat(40), 'e'.repeat(64));
  assert.throws(() => reserveRelease(pending.ledger, third, approve(third), new Date('2026-12-06T23:01:00Z')), /Tageslimit/);
  const complete = finishRelease(pending.ledger, pending.id, beforeMidnight);
  assert.doesNotThrow(() => reserveRelease(complete, third, approve(third), new Date('2026-12-06T23:01:00Z')));
});

test('manifest orders normalized paths identically across operating systems', async () => {
  const root = await mkdtemp(join(tmpdir(), 'aiblog-paths-'));
  try {
    await mkdir(join(root, 'dist/a'), { recursive: true });
    await mkdir(join(root, 'src/content/articles'), { recursive: true });
    for (const [path, content] of [['index.html','home'],['a/z.txt','nested'],['a-b.txt','sibling']]) await writeFile(join(root,'dist',path),content);
    const output = await makeManifest(root, revision);
    assert.deepEqual(output.files.map(file=>file.path), ['a-b.txt','a/z.txt','index.html']);
  } finally { await rm(root,{recursive:true,force:true}); }
});
