{
  const T = window.I18N;
  const pieces = window.PIECES;
  const products = window.PRODUCTS;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let lang = store.get('lola-lang') || 'fr';
  if (!T[lang]) lang = 'fr';
  const t = (k) => T[lang][k] || T.fr[k] || k;
  const pick = (v) => (typeof v === 'string' ? v : v[lang] || v.fr);
  let filter = 'all';
  let cart = [];
  try { cart = JSON.parse(store.get('lola-cart') || '[]').filter((c) => c.custom || products.some((p) => p.id === c.id)); } catch (e) { cart = []; }
  const info = (c) => (c.custom ? { name: c.custom.name, price: c.custom.price, img: c.custom.thumb || c.custom.img || 'media/photos/full-chrome.jpg', note: c.custom.note, sheet: c.custom.img, ref: c.custom.ref } : products.find((x) => x.id === c.id));

  const grid = $('#grid');
  const renderGrid = () => {
    grid.innerHTML = pieces.map((p, i) => `
      <article class="piece${i === 0 && filter === 'all' ? ' big' : ''}" data-cat="${p.cat}" data-id="${p.id}" tabindex="0"${filter === 'all' || filter === p.cat ? '' : ' hidden'}>
        <div class="meta"><span>(${String(i + 1).padStart(2, '0')})</span><span>${esc(pick(p.line))}</span></div>
        <div class="media">
          <img src="media/${p.id}.jpg" alt="" loading="lazy">
          ${p.img ? '' : `<video muted loop playsinline preload="none" poster="media/${p.id}.jpg" data-src="media/${p.id}.mp4"></video>`}
        </div>
        <h3>${esc(pick(p.name))}</h3>
      </article>`).join('') + `
      <a class="custom" href="#contact"${filter === 'all' ? '' : ' hidden'}>
        <span class="mini">${esc(t('custom.tag'))}</span>
        <h3>${esc(t('custom.h'))}</h3>
        <p>${esc(t('custom.p'))}<br><u>${esc(t('custom.cta'))}</u></p>
      </a>`;
    $$('video', grid).forEach((v) => vio.observe(v));
  };

  const vio = new IntersectionObserver((entries) => {
    for (const en of entries) {
      const v = en.target;
      if (en.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
    }
  }, { threshold: 0.35 });

  const renderProducts = () => {
    $('#products').innerHTML = products.map((p) => {
      const inCart = cart.some((c) => c.id === p.id);
      return `
      <article class="product">
        <div class="product-img"><img src="${p.img}" alt="" loading="lazy"></div>
        <div class="product-body">
          <h3>${esc(pick(p.name))}</h3>
          <p>${esc(pick(p.desc))}</p>
        </div>
        <div class="product-foot">
          <span class="mini${p.price ? ' price' : ''}">${esc(p.buy ? (p.price ? `${p.price} €` : t('shop.price')) : t('shop.onquote'))}</span>
          ${p.buy
            ? `<button class="btn${inCart ? ' ghost' : ''}" data-add="${p.id}">${esc(inCart ? t('shop.added') : t('shop.add'))}</button>`
            : `<a class="btn ghost" href="#contact">${esc(t('shop.quote'))}</a>`}
        </div>
      </article>`;
    }).join('');
  };

  const renderCart = () => {
    const n = cart.reduce((s, c) => s + c.qty, 0);
    $('#cart-count').textContent = n;
    $('#cart-empty').hidden = n > 0;
    $('#cart-list').innerHTML = cart.map((c) => {
      const p = info(c);
      return `
      <li>
        <img src="${p.img && (p.img.startsWith('media/') || p.img.startsWith('data:image/')) ? p.img : ''}" alt="">
        <div><b>${esc(pick(p.name))}</b><span class="mini">${esc(p.price ? `${p.price} €` : t('shop.price'))}</span>${p.note ? `<span class="mini note-line">${esc(p.note)}</span>` : ''}${p.sheet && p.sheet.startsWith('data:image/') ? `<a class="mini sheet-link" href="${p.sheet}" download="fiche-${esc(p.ref || 'grill')}.jpg">${esc(t('cr.dl'))}</a>` : ''}</div>
        <div class="qty">
          <button data-dec="${c.id}" aria-label="moins">&minus;</button>
          <span>${c.qty}</span>
          <button data-inc="${c.id}" aria-label="plus">+</button>
        </div>
        <button class="rm mini" data-rm="${c.id}">${esc(t('cart.remove'))}</button>
      </li>`;
    }).join('');
    const sum = cart.reduce((s, c) => s + (info(c).price || 0) * c.qty, 0);
    const unknown = cart.some((c) => !info(c).price);
    $('#cart-sum').textContent = !n ? t('cart.totalv') : `${sum} €${unknown ? ' ' + t('cart.more') : ''}`;
    store.set('lola-cart', JSON.stringify(cart));
  };

  const renderSelect = () => {
    const sel = $('#form-piece');
    const cur = sel.value;
    sel.innerHTML = [...pieces.map((p) => `<option value="${p.id}">${esc(pick(p.name))}</option>`),
      ...products.filter((p) => p.buy).map((p) => `<option value="${p.id}">${esc(pick(p.name))}</option>`),
      `<option value="autre">${esc(t('form.other'))}</option>`].join('');
    if (cur) sel.value = cur;
  };

  const applyLang = (l) => {
    lang = l;
    store.set('lola-lang', l);
    document.documentElement.lang = l;
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === l));
    renderGrid();
    renderProducts();
    renderCart();
    renderSelect();
    const st = $('#form-state');
    if (st.dataset.key) st.textContent = t(st.dataset.key);
    window.dispatchEvent(new Event('lola:lang'));
  };
  window.lolaT = t;
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { applyLang(b.dataset.lang); closeMenu(); }));

  $$('.words button').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.f;
    $$('.words button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    renderGrid();
  }));

  const toast = $('#toast');
  let toastTimer;
  const notify = (msg) => {
    toast.textContent = msg;
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), 2600);
  };

  const drawer = $('#cart');
  const scrim = $('#scrim');
  const openCart = () => { drawer.hidden = false; scrim.hidden = false; requestAnimationFrame(() => { drawer.classList.add('on'); scrim.classList.add('on'); }); };
  const closeCart = () => { drawer.classList.remove('on'); scrim.classList.remove('on'); setTimeout(() => { drawer.hidden = true; scrim.hidden = true; }, 350); };
  $('#cart-open').addEventListener('click', openCart);
  $('#cart-close').addEventListener('click', closeCart);
  $('#cart-contact').addEventListener('click', closeCart);
  scrim.addEventListener('click', closeCart);

  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) {
      const id = add.dataset.add;
      const row = cart.find((c) => c.id === id);
      if (row) row.qty += 1; else cart.push({ id, qty: 1 });
      renderCart(); renderProducts(); openCart();
      return;
    }
    const inc = e.target.closest('[data-inc]');
    const dec = e.target.closest('[data-dec]');
    const rm = e.target.closest('[data-rm]');
    if (inc || dec || rm) {
      const id = (inc || dec || rm).dataset.inc || (inc || dec || rm).dataset.dec || (inc || dec || rm).dataset.rm;
      const row = cart.find((c) => c.id === id);
      if (row) {
        if (inc) row.qty += 1;
        if (dec) row.qty -= 1;
        if (rm || row.qty < 1) cart = cart.filter((c) => c.id !== id);
      }
      renderCart(); renderProducts();
      return;
    }
    const demo = e.target.closest('[data-demo]');
    if (demo) { e.preventDefault(); notify(t('ch.soon')); }
  });

  const menu = $('#menu');
  const openMenu = () => { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('on')); document.body.style.overflow = 'hidden'; };
  const closeMenu = () => { if (menu.hidden) return; menu.classList.remove('on'); document.body.style.overflow = ''; setTimeout(() => { menu.hidden = true; }, 350); };
  $('#menu-open').addEventListener('click', openMenu);
  $('#menu-close').addEventListener('click', closeMenu);
  $$('#menu nav a').forEach((a) => a.addEventListener('click', closeMenu));

  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeCart(); closeMenu(); } });

  $('#form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const st = $('#form-state');
    if (!f.name.value.trim() || !f.reach.value.trim()) {
      st.dataset.key = 'form.missing';
      st.textContent = t('form.missing');
      st.classList.add('warn');
      (f.name.value.trim() ? f.reach : f.name).focus();
      return;
    }
    st.classList.remove('warn');
    st.dataset.key = 'form.ok';
    st.textContent = t('form.ok');
    f.reset();
  });

  const dlg = $('#piece');
  const dv = $('#dlg-video');
  const openPiece = (id) => {
    const p = pieces.find((x) => x.id === id);
    if (!p) return;
    $('#dlg-name').textContent = pick(p.name);
    $('#dlg-line').textContent = pick(p.line);
    $('#dlg-desc').textContent = pick(p.desc);
    $('#dlg-finish').textContent = pick(p.finish);
    $('#form-piece').value = p.id;
    dv.poster = `media/${p.id}.jpg`;
    document.querySelector('.dlg-media').style.backgroundImage = p.img ? `url(media/${p.id}.jpg)` : '';
    if (p.img) { dv.removeAttribute('src'); dv.load(); } else { dv.src = `media/${p.id}.mp4`; dv.play().catch(() => {}); }
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  };
  const closePiece = () => { dv.pause(); if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
  grid.addEventListener('click', (e) => { const a = e.target.closest('.piece'); if (a) openPiece(a.dataset.id); });
  grid.addEventListener('keydown', (e) => { const a = e.target.closest('.piece'); if (a && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPiece(a.dataset.id); } });
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => openPiece(b.dataset.open)));
  $('#dlg-close').addEventListener('click', closePiece);
  $('#dlg-cta').addEventListener('click', closePiece);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closePiece(); });
  dlg.addEventListener('close', () => dv.pause());

  window.lolaToast = notify;
  window.lolaAddCustom = (item) => {
    cart.push({ id: `cfg${Date.now()}`, qty: 1, custom: item });
    renderCart(); openCart();
  };

  applyLang(lang);

  const cr = $('#createur');
  if (cr) {
    const lazy = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        lazy.disconnect();
        import('./configurator.js?v=202612032232').catch(() => { cr.classList.add('no3d'); });
      }
    }, { rootMargin: '600px 0px' });
    lazy.observe(cr);
  }

  const rev = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('in'); rev.unobserve(en.target); }
  }, { threshold: 0.12 });
  $$('.statement, .idee-row, .blk, figure, .rows li, .huge, .channels, .form, .facts, .products, .price-col, .ba-text, .ecrin-text').forEach((el) => { el.classList.add('rv'); rev.observe(el); });
}
