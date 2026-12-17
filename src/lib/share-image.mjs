// Teilbilder (Open Graph) werden beim Build aus den Seitendaten erzeugt: satori setzt Text als Pfade, sharp rastert zu PNG.
// Kein Netzwerkzugriff, deterministische Ausgabe. Größe 1200x630 (Verhältnis 1,91:1, passt für LinkedIn und X).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import sharp from 'sharp';

export const SHARE_WIDTH = 1200;
export const SHARE_HEIGHT = 630;
// Pfade relativ zum Projektordner (Build läuft dort); import.meta.url zeigt beim Astro-Build in ein Zwischenverzeichnis.
const font = file => readFileSync(path.join(process.cwd(), 'src/assets/share-fonts', file));
let fonts;
const loadFonts = () => fonts ??= [
  { name: 'Newsreader', data: font('newsreader-500.ttf'), weight: 500, style: 'normal' },
  { name: 'Newsreader', data: font('newsreader-500-italic.ttf'), weight: 500, style: 'italic' },
  { name: 'Inter', data: font('inter-400.ttf'), weight: 400, style: 'normal' },
  { name: 'Inter', data: font('inter-500.ttf'), weight: 500, style: 'normal' },
  { name: 'Plex', data: font('ibm-plex-mono-400.ttf'), weight: 400, style: 'normal' },
];
const COLOR = { bg: '#17241f', disc: '#233d35', text: '#f4f1ea', soft: '#a4b3a9', copper: '#d9906d', line: '#34473d', surface: '#20312a' };

const h = (type, style, children) => ({ type, props: { style: { display: 'flex', ...style }, children } });
const text = (style, children) => h('div', style, children);
let portrait;
async function portraitData() {
  portrait ??= 'data:image/jpeg;base64,' + (await sharp(path.join(process.cwd(), 'public/media/ralf-richter-800.webp'))
    .resize(340, 340, { fit: 'cover', position: 'top' }).jpeg({ quality: 88 }).toBuffer()).toString('base64');
  return portrait;
}

// Kürzt lange Titel an einer Wortgrenze und wählt die Schriftgröße nach Länge, damit nichts abgeschnitten wird.
export function fitTitle(title, limit = 110) {
  const t = title.replace(/\s+/g, ' ').trim();
  return t.length <= limit ? t : t.slice(0, limit).replace(/\s+\S*$/, '') + '…';
}
const titleSize = (t, withPortrait) => {
  const n = t.length;
  const base = n <= 30 ? 84 : n <= 55 ? 72 : n <= 80 ? 60 : 52;
  return withPortrait ? Math.min(base, 68) : base;
};
// Die letzten Wörter (Standard: eins) stehen kursiv in Kupfer, wie in der Marke. Jedes Wort ist ein eigenes Element,
// weil satori Leerzeichen zwischen Flex-Elementen verwirft.
const titleNodes = (t, accentWords = 1, size = 80) => {
  const words = t.split(' ');
  const from = words.length < 2 || accentWords === 0 ? words.length : words.length - (accentWords ?? 1);
  return words.map((w, i) => ({ type: 'span', props: { style: { marginRight: Math.round(size * 0.26), ...(i >= from ? { fontStyle: 'italic', color: COLOR.copper } : {}) }, children: w } }));
};

/**
 * card: { tag?, title, accentWords?, meta?: string[], portrait?: boolean, caption?: string }
 */
export async function renderShareImage(card) {
  const title = fitTitle(card.title);
  const usePortrait = Boolean(card.portrait);
  const size = titleSize(title, usePortrait);
  const left = h('div', { flexDirection: 'column', justifyContent: 'space-between', flex: 1, height: '100%', zIndex: 1, paddingRight: usePortrait ? 48 : 0 }, [
    h('div', { flexDirection: 'column' }, [
      text({ fontFamily: 'Plex', fontSize: 44, color: COLOR.text }, [{ type: 'span', props: { children: 'somewhat' } }, { type: 'span', props: { style: { color: COLOR.copper }, children: '[else]' } }]),
      ...(card.tag ? [text({ fontFamily: 'Plex', fontSize: 26, color: COLOR.copper, marginTop: 44, letterSpacing: 1.2, textTransform: 'uppercase' }, `[ ${card.tag} ]`)] : []),
      text({ fontFamily: 'Newsreader', fontWeight: 500, fontSize: size, lineHeight: 1.08, letterSpacing: -1, color: COLOR.text, marginTop: card.tag ? 20 : 48, flexWrap: 'wrap' }, titleNodes(title, title === card.title.replace(/\s+/g, ' ').trim() ? card.accentWords : 0, size)),
    ]),
    h('div', { flexDirection: 'column' }, [
      ...(card.meta ?? []).map(line => text({ fontFamily: 'Inter', fontSize: 28, lineHeight: 1.4, color: COLOR.soft }, line)),
      text({ fontFamily: 'Plex', fontSize: 22, color: COLOR.soft, marginTop: 22 }, card.footer ?? 'azuredevmuc.github.io/aiblog-site'),
    ]),
  ]);
  const children = [left];
  if (usePortrait) {
    children.push(h('div', { flexDirection: 'column', width: 340, border: `1px solid ${COLOR.line}`, borderRadius: 6, background: COLOR.surface, overflow: 'hidden', alignSelf: 'center', zIndex: 1 }, [
      { type: 'img', props: { src: await portraitData(), width: 340, height: 340, style: { width: 340, height: 340 } } },
      h('div', { flexDirection: 'column', padding: '14px 20px' }, [
        text({ fontFamily: 'Newsreader', fontWeight: 500, fontSize: 26, color: COLOR.text }, 'Ralf Richter'),
        text({ fontFamily: 'Plex', fontSize: 17, color: COLOR.soft, marginTop: 4 }, card.caption ?? 'Azure & AI Microsoft MVP'),
      ]),
    ]));
  }
  const tree = h('div', { boxSizing: 'border-box', width: SHARE_WIDTH, height: SHARE_HEIGHT, background: COLOR.bg, color: COLOR.text, padding: '64px 72px', position: 'relative', overflow: 'hidden', fontFamily: 'Inter' }, [
    h('div', { position: 'absolute', right: -200, bottom: -220, width: 560, height: 560, borderRadius: 280, background: COLOR.disc }, []),
    ...children,
  ]);
  const svg = await satori(tree, { width: SHARE_WIDTH, height: SHARE_HEIGHT, fonts: loadFonts() });
  return sharp(Buffer.from(svg)).png({ palette: true, compressionLevel: 9 }).toBuffer();
}
