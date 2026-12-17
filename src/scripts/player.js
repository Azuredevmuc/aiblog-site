// Zugänglicher Audio-Player. Das Audio-Element entsteht erst beim ersten Abspielen. Es gibt höchstens eine aktive Wiedergabe.
const SPEEDS = [1, 1.25, 1.5, 1.75, 2, 0.75];
let active = null;
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`; };
const speedText = (s) => `${s.toFixed(s % 1 === 0 ? 1 : 2).replace(/0$/, '').replace('.', ',')}×`;

function setup(root) {
  const ui = root.querySelector('.player-ui');
  if (!ui) return;
  ui.hidden = false;
  const q = (s) => root.querySelector(s);
  const seek = q('.player-seek'), current = q('.player-current'), totalEl = q('.player-total'), status = q('.player-status');
  const play = q('.player-play'), speedBtn = q('.player-speed-button'), skips = [...root.querySelectorAll('.player-skip')];
  const title = root.dataset.title;
  let audio = null, speedIndex = 0, dragging = false;
  const planned = Number(root.dataset.duration) || 0;
  totalEl.textContent = planned ? fmt(planned) : '–:––';

  const total = () => (audio && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : planned);
  const paint = () => {
    const t = total(), c = audio ? audio.currentTime : 0;
    if (!dragging) seek.value = String(Math.floor(c));
    seek.max = String(Math.floor(t));
    seek.style.setProperty('--progress', t ? `${Math.min(100, (c / t) * 100)}%` : '0%');
    seek.setAttribute('aria-valuetext', `${fmt(c)} von ${t ? fmt(t) : 'unbekannt'}`);
    current.textContent = fmt(c);
    totalEl.textContent = t ? fmt(t) : '–:––';
  };
  const setPlaying = (on) => {
    root.classList.toggle('is-playing', on);
    play.setAttribute('aria-label', `${on ? 'Pause' : 'Abspielen'}: ${title}`);
  };
  const create = () => {
    audio = new Audio();
    audio.preload = 'none';
    audio.src = root.dataset.src;
    audio.playbackRate = SPEEDS[speedIndex];
    audio.addEventListener('playing', () => { if (active && active !== audio) active.pause(); active = audio; status.textContent = ''; setPlaying(true); skips.forEach(b => { b.disabled = false; }); seek.disabled = false; });
    audio.addEventListener('pause', () => setPlaying(false));
    audio.addEventListener('waiting', () => { status.textContent = 'Puffert …'; });
    audio.addEventListener('ended', () => { status.textContent = 'Folge beendet.'; setPlaying(false); });
    audio.addEventListener('error', () => { status.textContent = 'Die Folge konnte nicht geladen werden. Nutze den Link zur Audio-Datei unten.'; setPlaying(false); });
    audio.addEventListener('timeupdate', paint);
    audio.addEventListener('loadedmetadata', paint);
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Decode AI' });
  };

  play.addEventListener('click', () => {
    if (!audio) create();
    if (audio.paused) {
      status.textContent = 'Lädt …';
      audio.play().catch(() => { status.textContent = 'Die Folge konnte nicht abgespielt werden. Nutze den Link zur Audio-Datei unten.'; setPlaying(false); });
    } else audio.pause();
  });
  for (const b of skips) b.addEventListener('click', () => { if (audio) { audio.currentTime = Math.min(total() || Infinity, Math.max(0, audio.currentTime + Number(b.dataset.skip))); paint(); } });
  seek.addEventListener('input', () => { dragging = true; current.textContent = fmt(Number(seek.value)); seek.style.setProperty('--progress', total() ? `${(Number(seek.value) / total()) * 100}%` : '0%'); });
  seek.addEventListener('change', () => { dragging = false; if (audio) audio.currentTime = Number(seek.value); paint(); });
  speedBtn.addEventListener('click', () => {
    speedIndex = (speedIndex + 1) % SPEEDS.length;
    const text = speedText(SPEEDS[speedIndex]);
    speedBtn.textContent = text;
    speedBtn.setAttribute('aria-label', `Wiedergabegeschwindigkeit ${text}. Zum Ändern aktivieren.`);
    if (audio) audio.playbackRate = SPEEDS[speedIndex];
  });
  paint();
}
for (const root of document.querySelectorAll('[data-player]')) setup(root);
