{
  const intro = document.getElementById('intro');
  const video = document.getElementById('hero');
  const hud = document.querySelector('.hud');
  const curtain = document.querySelector('.curtain');
  const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
  const file = portrait ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
  fetch(file).then((r) => r.blob()).then((b) => { video.src = URL.createObjectURL(b); }).catch(() => { video.src = file; });

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  let target = 0, shown = 0, duration = 0, ready = false;
  const read = () => {
    const r = intro.getBoundingClientRect();
    target = clamp(-r.top / (r.height - innerHeight));
  };
  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', read);
  read();

  video.addEventListener('loadedmetadata', () => { duration = video.duration; ready = true; });
  const unlock = () => { video.play().then(() => video.pause()).catch(() => {}); };
  unlock();
  addEventListener('touchstart', unlock, { once: true, passive: true });

  const tick = () => {
    shown += (target - shown) * 0.12;
    if (ready) {
      const t = smooth(0, 0.85, shown) * (duration - 0.05);
      if (Math.abs(video.currentTime - t) > 1 / 30 && !video.seeking) video.currentTime = t;
    }
    const zoom = (portrait ? 1.75 : 1) + smooth(0.45, 1, shown) * (portrait ? 0.9 : 0.7);
    video.style.transform = `scale(${zoom})`;
    hud.style.opacity = String(1 - smooth(0.02, 0.15, shown));
    curtain.style.opacity = String(smooth(0.82, 1, shown));
    requestAnimationFrame(tick);
  };
  tick();
}
