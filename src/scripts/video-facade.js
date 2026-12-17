// Das Video wird erst nach einem Klick von YouTube (youtube-nocookie.com) geladen. Ohne JavaScript führt der Link zu YouTube.
const ID = /^[A-Za-z0-9_-]{11}$/;
for (const facade of document.querySelectorAll('.video-facade')) {
  facade.addEventListener('click', (event) => {
    const id = facade.dataset.videoId;
    if (!ID.test(id ?? '')) return;
    event.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    frame.title = facade.dataset.title || 'YouTube-Video';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.className = 'video-frame';
    facade.replaceWith(frame);
    frame.focus();
  });
}
