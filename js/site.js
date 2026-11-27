{
  const pieces = [
    { id: 'full-noir', cat: 'full', name: 'Le Genre de Truc', line: 'Full set 8x8', finish: 'Sombre, poli miroir', desc: "Réalisé pour Virtualgie et son clip Le Genre de Truc. Huit dents en haut, huit en bas, une teinte sombre qui garde tout l'éclat du métal poli." },
    { id: 'open-face', cat: 'full', name: 'Open Face', line: 'Full set ajouré avec crocs', finish: 'Argenté, poli miroir', desc: "Des contours ouverts sur les dents de devant pour laisser voir l'émail, des crocs allongés sur les côtés. Une pièce qui joue avec le vide." },
    { id: 'etoiles', cat: 'top', name: 'Étoiles', line: 'Top, étoiles ajourées', finish: 'Argenté, poli miroir', desc: "Trois étoiles découpées posées sur les dents du haut. Le métal dessine la forme, la dent reste visible au centre." },
    { id: 'crocs', cat: 'top', name: 'Crocs', line: 'Top 8, dents effilées', finish: 'Argenté, poli miroir', desc: "Chaque dent s'étire en pointe. Un profil de requin, fidèle au nom de la maison." },
    { id: 'lettrage', cat: 'top', name: 'Lettrage', line: 'Top, lettres en relief', finish: 'Argenté, poli miroir', desc: "Un prénom, un chiffre ou un mot sculpté en relief sur les dents du haut. Le dessin se fait avec vous avant la fabrication." },
    { id: 'canine-vampire', cat: 'canines', name: 'Canine Vampire', line: 'Paire de crocs', finish: 'Argenté, poli miroir', desc: "Deux canines prolongées en pointe. Discrètes au repos, saisissantes au premier sourire." },
    { id: 'canines-noires', cat: 'canines', name: 'Canines Noires', line: 'Paire de canines', finish: 'Sombre, livrée en écrin', desc: "La silhouette du croc dans une teinte sombre, présentée dans son écrin." }
  ];

  const grid = document.getElementById('grid');
  grid.innerHTML = pieces.map((p, i) => `
    <article class="piece${i === 0 ? ' big' : ''}" data-cat="${p.cat}" data-id="${p.id}" tabindex="0">
      <div class="meta"><span>(${String(i + 1).padStart(2, '0')})</span><span>${p.line}</span></div>
      <div class="media">
        <img src="media/${p.id}.jpg" alt="" loading="lazy">
        <video muted loop playsinline preload="none" poster="media/${p.id}.jpg" data-src="media/${p.id}.mp4"></video>
      </div>
      <h3>${p.name}</h3>
    </article>`).join('') + `
    <a class="custom" href="#commander">
      <span class="mini">( Votre pièce )</span>
      <h3>Une idée,<br>un dessin,<br>un mot.</h3>
      <p>Chaque création part de zéro et se construit avec vous. Demander un devis.</p>
    </a>`;

  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      const v = en.target;
      if (en.isIntersecting) {
        if (!v.src) v.src = v.dataset.src;
        v.play().catch(() => {});
      } else v.pause();
    }
  }, { threshold: 0.35 });
  grid.querySelectorAll('video').forEach((v) => io.observe(v));

  document.querySelectorAll('.words button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.words button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    const f = b.dataset.f;
    grid.querySelectorAll('.piece').forEach((el) => { el.hidden = !(f === 'all' || el.dataset.cat === f); });
    grid.classList.toggle('filtered', f !== 'all');
    grid.querySelectorAll('.piece').forEach((el) => el.classList.toggle('big', f === 'all' && el.dataset.id === 'full-noir'));
  }));

  const dlg = document.getElementById('piece');
  const dv = document.getElementById('dlg-video');
  const open = (id) => {
    const p = pieces.find((x) => x.id === id);
    if (!p) return;
    document.getElementById('dlg-name').textContent = p.name;
    document.getElementById('dlg-line').textContent = p.line;
    document.getElementById('dlg-desc').textContent = p.desc;
    document.getElementById('dlg-finish').textContent = p.finish;
    dv.poster = `media/${p.id}.jpg`;
    dv.src = `media/${p.id}.mp4`;
    dv.play().catch(() => {});
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  };
  const close = () => { dv.pause(); dlg.close ? dlg.close() : dlg.removeAttribute('open'); };
  grid.addEventListener('click', (e) => { const a = e.target.closest('.piece'); if (a) open(a.dataset.id); });
  grid.addEventListener('keydown', (e) => { const a = e.target.closest('.piece'); if (a && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(a.dataset.id); } });
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => open(b.dataset.open)));
  document.getElementById('dlg-close').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => dv.pause());

  const nav = document.getElementById('nav');
  const intro = document.getElementById('intro');
  const onScroll = () => nav.classList.toggle('solid', document.querySelector('.to-white').getBoundingClientRect().top < 40 && document.querySelector('.to-black').getBoundingClientRect().bottom > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const rev = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('in'); rev.unobserve(en.target); }
  }, { threshold: 0.12 });
  document.querySelectorAll('.statement, .idee-row, .piece, .blk, figure, .rows li, .huge, .giant, .facts').forEach((el) => { el.classList.add('rv'); rev.observe(el); });
}
