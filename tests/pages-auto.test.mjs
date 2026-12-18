import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const workflow = await readFile(new URL('../.github/workflows/pages-auto.yml', import.meta.url), 'utf8');

test('pages-auto löst genau für Artikel, Medien und Termine aus', () => {
  const block = workflow.match(/paths:\n((?:\s+- '.*'\n)+)/)?.[1] ?? '';
  const paths = [...block.matchAll(/- '(.*)'/g)].map(m => m[1]);
  assert.deepEqual(paths, ['src/content/articles/**', 'public/media/**', 'src/data/events.json']);
});

test('pages-auto lässt im Pfadschritt nur diese Dateien zu', () => {
  const guard = workflow.match(/\[\[ "\$file" =~ (.*?) \]\] \|\|/)?.[1] ?? '';
  assert.ok(guard.includes('src/content/articles/') && guard.includes('public/media/'), 'Artikel- und Medienregel fehlen');
  assert.ok(guard.includes('"$file" == "src/data/events.json"'), 'Exakte Terminregel fehlt');
});
