// Verbesserungen, die ohne JavaScript nicht fehlen: Alles Wesentliche (Text, Navigation, Farbschema laut System) funktioniert auch ohne.
const root = document.documentElement;
const status = document.getElementById('status');
const announce = message => { if (status) { status.textContent = ''; setTimeout(() => { status.textContent = message; }, 20); } };

// Theme: Light, Dark, Auto (System). Nur eine ausdrücklich gewählte Einstellung wird lokal gespeichert.
const group = document.querySelector('.theme-switch');
if (group) {
  const read = () => { try { const v = localStorage.getItem('theme'); return v === 'light' || v === 'dark' ? v : 'system'; } catch { return 'system'; } };
  const apply = choice => {
    if (choice === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', choice);
    try { if (choice === 'system') localStorage.removeItem('theme'); else localStorage.setItem('theme', choice); } catch { /* Speicher gesperrt: Auswahl gilt nur für diese Seite */ }
    for (const button of group.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.themeChoice === choice));
  };
  group.hidden = false;
  for (const button of group.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.themeChoice === read()));
  group.addEventListener('click', event => { const button = event.target.closest('button[data-theme-choice]'); if (button) { apply(button.dataset.themeChoice); announce('Theme: ' + button.textContent); } });
}

// Kopierknopf für Code. Ohne Zwischenablage bleibt er verborgen; der Code bleibt markier- und kopierbar.
if (navigator.clipboard) {
  for (const block of document.querySelectorAll('.code-block')) {
    const button = block.querySelector('[data-copy]');
    const code = block.querySelector('pre code');
    if (!button || !code) continue;
    button.hidden = false;
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(code.innerText.replace(/\n$/, '')); button.textContent = 'Copied'; announce('Code copied'); }
      catch { button.textContent = 'Copy failed'; announce('Copying failed. Select the code and copy it manually.'); }
      setTimeout(() => { button.textContent = 'Copy'; }, 2000);
    });
  }
}

// Permanente Ankerlinks an H2 und H3, sichtbar beim Überfahren und bei Tastaturfokus.
for (const heading of document.querySelectorAll('.prose h2[id], .prose h3[id]')) {
  const anchor = document.createElement('a');
  anchor.className = 'heading-anchor'; anchor.href = '#' + heading.id; anchor.textContent = '#'; anchor.setAttribute('aria-label', 'Link to this section');
  heading.append(anchor);
}

// Inhaltsverzeichnis: aktiven Abschnitt markieren, auf großen Bildschirmen immer geöffnet, auf kleinen eingeklappt.
const toc = document.querySelector('details.toc');
if (toc) {
  const wide = matchMedia('(min-width: 64rem)');
  const sync = () => { toc.open = wide.matches; };
  sync(); wide.addEventListener('change', sync);
  const links = new Map([...toc.querySelectorAll('a[href^="#"]')].map(a => [a.getAttribute('href').slice(1), a]));
  const headings = [...links.keys()].map(id => document.getElementById(id)).filter(Boolean);
  if ('IntersectionObserver' in window && headings.length) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        for (const a of links.values()) a.removeAttribute('aria-current');
        links.get(entry.target.id)?.setAttribute('aria-current', 'true');
      }
    }, { rootMargin: '-80px 0px -70% 0px' });
    headings.forEach(h => observer.observe(h));
  }
}
