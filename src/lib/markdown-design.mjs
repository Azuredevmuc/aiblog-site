// Gestaltung von Markdown-Inhalten zur Bauzeit (Style Guide, Teil III). Alles bleibt ohne JavaScript lesbar;
// Kopierknopf und Theme-Umschalter sind reine Verbesserungen und starten verborgen.
const text = node => !node ? '' : node.type === 'text' ? node.value : (node.children || []).map(text).join('');
const el = (tagName, properties = {}, children = []) => ({ type: 'element', tagName, properties, children });
const txt = value => ({ type: 'text', value });
const CALLOUTS = {
  NOTE: { label: 'Note', icon: 'M12 8h.01M11 12h1v5h1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z' },
  TIP: { label: 'Tip', icon: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z' },
  IMPORTANT: { label: 'Important', icon: 'M12 7v6M12 17h.01M4 4h16v13H8l-4 4V4Z' },
  WARNING: { label: 'Warning', icon: 'M12 9v4M12 17h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' },
  CAUTION: { label: 'Caution', icon: 'M8 3h8l5 5v8l-5 5H8l-5-5V8l5-5ZM12 8v5M12 16h.01' },
};
export const icon = path => el('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' }, [el('path', { d: path })]);

export function calloutParts(node) {
  const children = node.children || [];
  const first = children.find(child => child.type === 'element');
  if (!first || first.tagName !== 'p') return null;
  const match = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\r?\n?/i.exec(text(first));
  if (!match) return null;
  return { kind: match[1].toUpperCase(), first, marker: match[0].length };
}
function stripMarker(paragraph, length) {
  let remaining = length;
  const kids = [];
  for (const child of paragraph.children || []) {
    if (remaining > 0 && child.type === 'text') {
      const value = child.value.length <= remaining ? '' : child.value.slice(remaining);
      remaining -= Math.min(remaining, child.value.length);
      if (value) kids.push(txt(value));
    } else kids.push(child);
  }
  return kids;
}
export function designPlugin() {
  return {
    name: 'somewhat-else-markdown-design',
    element: {
      filter: ['blockquote', 'table', 'pre'],
      visit(node, ctx) {
        if (node.tagName === 'blockquote') {
          const parts = calloutParts(node);
          if (!parts) return;
          const spec = CALLOUTS[parts.kind];
          const body = [];
          for (const child of node.children || []) {
            if (child === parts.first) { const kids = stripMarker(child, parts.marker); if (kids.some(k => k.type !== 'text' || k.value.trim())) body.push(el('p', {}, kids)); }
            else if (child.type !== 'text' || child.value.trim()) body.push(child);
          }
          ctx.replaceNode(node, el('aside', { className: ['callout', 'callout-' + parts.kind.toLowerCase()], role: 'note', 'aria-label': spec.label }, [
            el('p', { className: ['callout-title'] }, [icon(spec.icon), el('span', {}, [txt(spec.label)])]),
            el('div', { className: ['callout-body'] }, body),
          ]));
        } else if (node.tagName === 'table') {
          ctx.replaceNode(node, el('div', { className: ['table-scroll'], role: 'region', 'aria-label': 'Scrollable table', tabindex: '0' }, [node]));
        } else if (node.tagName === 'pre') {
          const language = node.properties?.dataLanguage || node.properties?.['data-language'] || '';
          if (!language) return;
          ctx.replaceNode(node, el('div', { className: ['code-block'] }, [
            el('div', { className: ['code-head'] }, [
              el('span', { className: ['code-lang'] }, [txt(String(language))]),
              el('button', { type: 'button', className: ['copy-button'], hidden: true, 'data-copy': '' }, [txt('Copy')]),
            ]),
            node,
          ]));
        }
      },
    },
  };
}
