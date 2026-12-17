// Prüft die Farbpaare der Design-Token gegen WCAG 2.2 AA (Style Guide, Abschnitt 48).
import { readFile } from 'node:fs/promises';
const channel = value => { const v = value / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
export function ratio(a, b) { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); }
export function parseBlock(css, selector) {
  const start = css.indexOf(selector + ' {');
  if (start < 0) throw new Error('Token-Block fehlt: ' + selector);
  const end = css.indexOf('\n}', start);
  const body = css.slice(start, end);
  return Object.fromEntries([...body.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(m => [m[1], m[2].toLowerCase()]));
}
// Paare: [Vordergrund, Hintergrund, Mindestkontrast, Beschreibung]
export const PAIRS = [
  ['text', 'bg', 4.5, 'Fließtext'], ['text', 'surface', 4.5, 'Text auf Fläche'], ['text', 'surface-subtle', 4.5, 'Text auf dezenter Fläche'],
  ['text-secondary', 'bg', 4.5, 'Sekundärtext'], ['text-secondary', 'surface', 4.5, 'Sekundärtext auf Fläche'], ['text-secondary', 'surface-subtle', 4.5, 'Sekundärtext auf dezenter Fläche'],
  ['accent', 'bg', 4.5, 'Link'], ['accent', 'surface', 4.5, 'Link auf Fläche'], ['accent', 'surface-subtle', 4.5, 'Link auf dezenter Fläche'], ['accent', 'code-bg', 4.5, 'Link auf Code-Fläche'],
  ['accent-hover', 'bg', 4.5, 'Link beim Überfahren'], ['accent-visited', 'bg', 4.5, 'Besuchter Link'],
  ['accent-contrast', 'accent', 4.5, 'Text auf Primärknopf'],
  ['accent-decorative', 'bg', 3, 'Dekorativer Akzent (nur Großes und Nicht-Text)'],
  ['border', 'bg', 1.1, 'Trennlinie (dekorativ)'],
  ['info', 'bg', 4.5, 'Information'], ['success', 'bg', 4.5, 'Erfolg'], ['warning', 'bg', 4.5, 'Warnung'], ['error', 'bg', 4.5, 'Fehler'],
  ['info', 'surface', 4.5, 'Information auf Fläche'], ['success', 'surface', 4.5, 'Erfolg auf Fläche'], ['warning', 'surface', 4.5, 'Warnung auf Fläche'], ['error', 'surface', 4.5, 'Fehler auf Fläche'],
  ['text', 'selection', 4.5, 'Markierter Text'],
];
export async function checkTokens(path = new URL('../src/styles/tokens.css', import.meta.url)) {
  const css = await readFile(path, 'utf8');
  const themes = { light: parseBlock(css, ":root, :root[data-theme='light']"), dark: parseBlock(css, ":root[data-theme='dark']"), darkSystem: parseBlock(css, "  :root:not([data-theme='light'])") };
  const failures = [];
  for (const key of new Set([...Object.keys(themes.dark), ...Object.keys(themes.darkSystem)])) if (themes.dark[key] !== themes.darkSystem[key]) failures.push(`dark und System-dark weichen ab: --${key}`);
  for (const theme of ['light', 'dark']) for (const [fg, bg, min, label] of PAIRS) {
    const a = themes[theme][fg], b = themes[theme][bg];
    if (!a || !b) { failures.push(`${theme}: Token fehlt für ${fg}/${bg}`); continue; }
    const value = ratio(a, b);
    if (value < min) failures.push(`${theme}: ${label} (${fg} ${a} auf ${bg} ${b}) hat ${value.toFixed(2)}:1, nötig ${min}:1`);
  }
  return { themes, failures };
}
if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  const { failures } = await checkTokens();
  if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; } else console.log('Kontrast der Design-Token geprüft.');
}
