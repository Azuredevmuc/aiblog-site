import test from 'node:test';
import assert from 'node:assert/strict';
import { checkTokens } from '../scripts/contrast.mjs';

test('Design-Token erfüllen WCAG AA in Hell und Dunkel', async () => {
  const { themes, failures } = await checkTokens();
  assert.ok(Object.keys(themes.light).length > 10, 'Light-Token wurden gelesen');
  assert.ok(Object.keys(themes.dark).length > 10, 'Dark-Token wurden gelesen');
  assert.deepEqual(failures, []);
});
