// Eigener, zugänglicher Audio-Player. Es gibt höchstens eine aktive Wiedergabe.
const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
let active = null;
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60; return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(r).padStart(2, '0')}`; };
const el = (tag, props = {}, text) => { const n = document.createElement(tag); Object.assign(n, props); if (text) n.textContent = text; return n; };

function build(root) {
  const start = root.querySelector('.player-start');
  start.hidden = false;
  start.addEventListener('click', () => { start.remove(); mount(root); }, { once: true });
}
function mount(root) {
  const audio = new Audio();
  audio.preload = 'none';
  audio.src = root.dataset.src;
  const title = root.dataset.title;
  root.classList.add('is-active');
  const status = el('p', { className: 'player-status meta', role: 'status' });
  const play = el('button', { type: 'button', className: 'player-play' }, 'Abspielen');
  play.setAttribute('aria-label', `Abspielen: ${title}`);
  const back = el('button', { type: 'button', className: 'player-skip' }, '−15 s'); back.setAttribute('aria-label', '15 Sekunden zurück');
  const fwd = el('button', { type: 'button', className: 'player-skip' }, '+30 s'); fwd.setAttribute('aria-label', '30 Sekunden vor');
  const seek = el('input', { type: 'range', min: '0', max: '0', step: '1', value: '0', className: 'player-seek' });
  seek.setAttribute('aria-label', 'Position in der Folge');
  const time = el('span', { className: 'player-time' }, '0:00 / –:––');
  const speedLabel = el('label', { className: 'player-speed' }, 'Tempo ');
  const speed = el('select'); for (const s of SPEEDS) speed.append(el('option', { value: String(s), selected: s === 1 }, `${String(s).replace('.', ',')}×`));
  speedLabel.append(speed);
  const controls = el('div', { className: 'player-controls' });
  controls.append(back, play, fwd, speedLabel);
  const row = el('div', { className: 'player-row' }); row.append(seek, time);
  root.prepend(controls, row, status);

  const update = () => {
    const d = Number.isFinite(audio.duration) ? audio.duration : 0;
    seek.max = String(Math.floor(d)); seek.value = String(Math.floor(audio.currentTime));
    seek.setAttribute('aria-valuetext', `${fmt(audio.currentTime)} von ${d ? fmt(d) : 'unbekannt'}`);
    time.textContent = `${fmt(audio.currentTime)} / ${d ? fmt(d) : '–:––'}`;
  };
  const setPlaying = (on) => { play.textContent = on ? 'Pause' : 'Abspielen'; play.setAttribute('aria-label', `${on ? 'Pause' : 'Abspielen'}: ${title}`); };
  play.addEventListener('click', () => {
    if (audio.paused) {
      if (active && active !== audio) active.pause();
      status.textContent = 'Lädt …';
      audio.play().catch(() => { status.textContent = 'Die Folge konnte nicht abgespielt werden. Nutze den Link zur Audio-Datei unten.'; setPlaying(false); });
    } else audio.pause();
  });
  back.addEventListener('click', () => { audio.currentTime = Math.max(0, audio.currentTime - 15); update(); });
  fwd.addEventListener('click', () => { audio.currentTime = Math.min(audio.duration || Infinity, audio.currentTime + 30); update(); });
  seek.addEventListener('input', () => { audio.currentTime = Number(seek.value); update(); });
  speed.addEventListener('change', () => { audio.playbackRate = Number(speed.value); });
  audio.addEventListener('playing', () => { active = audio; status.textContent = ''; setPlaying(true); });
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('waiting', () => { status.textContent = 'Puffert …'; });
  audio.addEventListener('ended', () => { status.textContent = 'Folge beendet.'; setPlaying(false); });
  audio.addEventListener('error', () => { status.textContent = 'Die Folge konnte nicht geladen werden. Nutze den Link zur Audio-Datei unten.'; setPlaying(false); });
  audio.addEventListener('timeupdate', update);
  audio.addEventListener('loadedmetadata', update);
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Decode AI' });
  play.focus();
  play.click();
}
for (const root of document.querySelectorAll('[data-player]')) build(root);
