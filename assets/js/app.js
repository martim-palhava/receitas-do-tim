/* =========================================================
   Receitas do Tim — app
   ========================================================= */
(() => {
  'use strict';

  // receitas importadas online ficam aqui até o Vercel publicar a versão nova do site
  const PEND_KEY = 'receitas-do-tim-pendentes';
  const pendentes = (() => {
    try {
      const ids = new Set((window.RECEITAS_IMPORTADAS || []).map((r) => r.id));
      const list = (JSON.parse(localStorage.getItem(PEND_KEY)) || []).filter((r) => r && r.id && !ids.has(r.id));
      localStorage.setItem(PEND_KEY, JSON.stringify(list));
      return list;
    } catch (e) { return []; }
  })();
  const R = [...pendentes, ...(window.RECEITAS_IMPORTADAS || []), ...(window.RECEITAS || [])];
  const D = window.DICAS || { temperaturas: [], outras: [] };
  const html = document.documentElement;
  const page = document.body.dataset.page;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap && window.ScrollTrigger && !reduce ? window.gsap : null;
  if (G) G.registerPlugin(window.ScrollTrigger);
  else { html.classList.add('no-anim'); html.classList.remove('is-entering'); }

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const img = (src, w = 1200) => (String(src).startsWith('photo-') ? `https://images.unsplash.com/${src}?auto=format&fit=crop&w=${w}&q=75` : src);
  const today = () => new Date().toISOString().slice(0, 10);
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const fmtDate = (d) => { const [y, m, dd] = String(d).split('-'); return `${+dd} ${MESES[+m - 1]} ${y}`; };
  const firstSentence = (s) => String(s).split(/\.\s/)[0].replace(/\.$/, '');
  const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';

  /* ---------- Guardar no browser ---------- */
  const KEY = 'receitas-do-tim';
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    set(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } },
    update(fn) { const d = this.get(); fn(d); return this.set(d); }
  };
  const bucket = (d, k, id, init) => { d[k] = d[k] || {}; if (d[k][id] === undefined) d[k][id] = init; return d[k][id]; };

  function withState(r) {
    const s = store.get();
    const estado = (s.estado && s.estado[r.id]) || r.estado;
    const extra = (s.vezes && s.vezes[r.id]) || [];
    return {
      ...r,
      estado,
      datas: [...extra, ...(r.datas || [])],
      vezes: (r.vezes || 0) + extra.length,
      baseLembretes: (r.lembretes || []).length,
      lembretes: [...(r.lembretes || []), ...((s.lembretes && s.lembretes[r.id]) || [])],
      fotosLocais: (s.fotos && s.fotos[r.id]) || []
    };
  }
  const apagadas = () => new Set(store.get().apagadas || []);
  const all = () => { const del = apagadas(); return R.filter((r) => !del.has(r.id)).map(withState); };
  const feitas = () => all().filter((r) => r.estado === 'feita');
  const quero = () => all().filter((r) => r.estado === 'quero');
  const byId = (id) => { const r = R.find((x) => x.id === id); return r ? withState(r) : null; };

  function markDone(id) {
    store.update((d) => { d.estado = d.estado || {}; d.estado[id] = 'feita'; bucket(d, 'vezes', id, []).unshift(today()); });
  }
  function undoDone(id) {
    store.update((d) => { if (d.estado) d.estado[id] = 'quero'; if (d.vezes && d.vezes[id]) d.vezes[id].shift(); });
  }

  function deleteRecipe(id) { store.update((d) => { d.apagadas = [...new Set([...(d.apagadas || []), id])]; }); }
  function restoreRecipe(id) { store.update((d) => { d.apagadas = (d.apagadas || []).filter((x) => x !== id); }); }

  /* ---------- Toast ---------- */
  const toastEl = $('.toast');
  let toastT;
  function toast(msg, action) {
    if (!toastEl) return;
    toastEl.innerHTML = `<span>${esc(msg)}</span>` + (action ? `<button type="button">${esc(action.label)}</button>` : '');
    if (action) $('button', toastEl).addEventListener('click', () => { action.fn(); toastEl.classList.remove('is-on'); });
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('is-on'), 5000);
  }

  /* ---------- Contadores ---------- */
  function counts() {
    const c = { feitas: feitas().length, quero: quero().length, dicas: D.outras.length + D.temperaturas.reduce((a, g) => a + g.linhas.length, 0) };
    $$('[data-count]').forEach((el) => { el.textContent = c[el.dataset.count]; });
  }

  /* Ingrediente: quantidade numa coluna, nome noutra */
  const QTY = /^((?:≈\s*)?[\d½¼¾⅓⅔][\d½¼¾⅓⅔.,/–-]*(?:\s*[½¼¾])?(?:\s*(?:kg|g|ml|cl|dl|L|c\.\s*(?:chá|sopa|café)|colher(?:es)? de (?:chá|sopa)|chávenas?|copos?|dentes?|latas?|pacotes?|fatias?|ramos?|folhas?)(?=\s))?)\s+(?:de\s+)?(.+)$/i;
  function ingrRow(x) {
    const m = String(x).match(QTY);
    return m
      ? `<li class="ingr"><span class="ingr__qty tnum" data-q="${esc(m[1])}">${esc(m[1])}</span><span class="ingr__name">${withQty(m[2])}</span></li>`
      : `<li class="ingr"><span class="ingr__qty"></span><span class="ingr__name">${withQty(x)}</span></li>`;
  }
  /* Multiplicar quantidades (½, ×2, ×3) */
  const FR = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875, '⅙': 1 / 6 };
  function parseNum(t) {
    const fr = t.match(/^(?:(\d+)\s)?(\d+)\/(\d+)$/); // 1/2, 2 1/2
    if (fr) return +fr[3] ? (fr[1] ? +fr[1] : 0) + fr[2] / fr[3] : null;
    const m = t.match(/^(\d+(?:[.,]\d+)?)?\s?([½¼¾⅓⅔⅛⅜⅝⅞⅙])?$/); if (!m || (!m[1] && !m[2])) return null;
    return (m[1] ? parseFloat(m[1].replace(',', '.')) : 0) + (m[2] ? FR[m[2]] : 0);
  }
  function fmtNum(v) {
    if (v >= 10) return String(Math.round(v));
    const w = Math.floor(v + 1e-9); const f = v - w;
    const parts = [[0, ''], [.125, '⅛'], [1 / 6, '⅙'], [.25, '¼'], [1 / 3, '⅓'], [.375, '⅜'], [.5, '½'], [.625, '⅝'], [2 / 3, '⅔'], [.75, '¾'], [.875, '⅞'], [1, '']];
    for (const [x, sym] of parts) if (Math.abs(f - x) < .02) return x === 1 ? String(w + 1) : (w ? `${w}${sym}` : (sym || '0'));
    return String(Math.round(v * 10) / 10).replace('.', ',');
  }
  const scaleQty = (q, k) => (k === 1 ? q : q.replace(/(?:\d+\s)?\d+\/\d+|\d+(?:[.,]\d+)?(?:\s?[½¼¾⅓⅔⅛⅜⅝⅞⅙])?|[½¼¾⅓⅔⅛⅜⅝⅞⅙]/g, (t) => { const v = parseNum(t); return v == null ? t : fmtNum(v * k); }));

  /* Quantidades dentro do texto: {113 g} ou {2 ovo|ovos} (singular|plural). Mudam com ½, ×2 e ×3. */
  const qtyText = (q, k) => scaleQty(q, k).replace(/(\S+)\|(\S+)/, (_, um, varios) => {
    const n = q.match(/^[\d.,/\s½¼¾⅓⅔⅛⅜⅝⅞⅙]+/);
    return ((n && parseNum(n[0].trim())) || 0) * k < 2 ? um : varios;
  });
  const withQty = (str) => esc(str).replace(/\{([^{}]+)\}/g, (_, q) => `<span class="qty tnum" data-q="${q}">${qtyText(q, 1)}</span>`);

  /* Lembrete: a parte antes dos dois pontos em destaque */
  function memoText(t) {
    const str = String(t).trim(); const i = str.indexOf(':');
    if (i > 0 && i < 70) return `<p><strong>${esc(str.slice(0, i))}</strong><span>${esc(str.slice(i + 1).trim().replace(/^./, (c) => c.toUpperCase()))}</span></p>`;
    return `<p><strong>${esc(str)}</strong></p>`;
  }

  /* Passos: as quantidades vão entre chavetas, por ex. 'Juntar {100 g} de açúcar'.
     '# Parte' ou '# Parte | nota' abre uma parte da receita (ex.: toffee, massa, forno).
     A numeração recomeça em cada parte; o índice guardado conta só os passos. */
  function stepsHtml(passos, feitos) {
    let i = 0; let n = 0;
    return passos.map((p) => {
      if (typeof p === 'string') {
        const [t, nota] = p.replace(/^#\s*/, '').split(/\s*\|\s*/);
        n = 0;
        return `<li class="step-part"><h3 class="step-part__t">${esc(t)}</h3>${nota ? `<p class="step-part__nota">${esc(nota)}</p>` : ''}</li>`;
      }
      const [t, d] = p; const k = i++; n += 1;
      return `<li class="step${feitos.has(k) ? ' is-done' : ''}">
                <label><span class="step__n">${n}</span><span class="step__t">${t ? `<strong>${esc(t)}</strong>` : ''}<span>${withQty(d)}</span></span>
                <input type="checkbox" data-step="${k}" ${feitos.has(k) ? 'checked' : ''}><span class="check__box">${CHECK}</span></label></li>`;
    }).join('');
  }

  /* ---------- Modelos ---------- */
  const checkbox = (id, label) => `<label class="check"><input type="checkbox" data-mark="${esc(id)}"><span class="check__box">${CHECK}</span><span>${label}</span></label>`;
  function card(r) {
        return `<article class="card" data-fade>
      <div class="media" data-reveal><img src="${img(r.foto, 900)}" alt="" loading="lazy"></div><span class="card__arrow" aria-hidden="true"><i>→</i><i>→</i></span>
      <div class="card__body"><h3 class="card__title"><a class="card__link" href="receita.html?id=${esc(r.id)}"><span>${esc(r.nome)}</span></a></h3><p class="card__meta">${esc(r.categoria)}<span aria-hidden="true">·</span>${esc(r.tempo)}</p></div>
    </article>`;
  }
  function queroCard(r) {
    return `<article class="card" data-id="${esc(r.id)}" data-fade>
      <div class="media" data-reveal><img src="${img(r.foto, 900)}" alt="" loading="lazy"></div><span class="card__arrow" aria-hidden="true"><i>→</i><i>→</i></span>
      <div class="card__body"><h3 class="card__title"><a class="card__link" href="receita.html?id=${esc(r.id)}"><span>${esc(r.nome)}</span></a></h3><p class="card__meta">${esc(r.categoria)}<span aria-hidden="true">·</span>${esc(r.tempo)}</p></div>
      <div class="card__foot"><span class="card__info">${esc(r.fonte)}</span>${checkbox(r.id, 'Já fiz')}</div>
    </article>`;
  }

  // fotos tuas, inteiras, para a galeria da home
  const HOME_FOTOS = ['fotos/bolachas-48-horas.jpg', 'fotos/brownies.jpg', 'fotos/brownies-humidos.jpg', 'fotos/bolachas-mistura.jpg'];
  /* ---------- Faixa de fotos (home e receita) ---------- */
  const SHAPES = ['tall', 'wide', 'square', 'tall', 'square', 'wide'];
  function makeStrip(el, photos, { label, add = false, onOpen, natural = false } = {}) {
    const addTile = add ? '<div class="strip__item strip__item--add"><button type="button" class="strip__img strip__add" data-add><span>Adicionar fotos</span><small>Arrasta ou escolhe</small></button></div>' : '';
    el.innerHTML = `<div class="strip__track" tabindex="0" aria-label="${esc(label)}">${addTile}${photos.map((x, i) => `<figure class="strip__item ${natural ? 'strip__item--natural' : `strip__item--${SHAPES[i % SHAPES.length]}`}">
        ${onOpen ? `<button type="button" class="strip__img strip__open" data-i="${i}" aria-label="Ver foto ${i + 1} maior">` : '<span class="strip__img">'}<img src="${esc(x.src)}" alt="${esc(x.alt)}" loading="lazy" draggable="false">${onOpen ? '</button>' : '</span>'}</figure>`).join('')}</div>
      <div class="strip__bar"><div class="strip__progress"><i></i></div><div class="strip__nav"><button type="button" data-dir="-1" aria-label="Fotos anteriores">←</button><button type="button" data-dir="1" aria-label="Fotos seguintes">→</button></div></div>`;
    const track = $('.strip__track', el); const bar = $('.strip__progress i', el); const btns = $$('.strip__nav button', el);
    const update = () => {
      const max = track.scrollWidth - track.clientWidth; const k = max > 0 ? track.scrollLeft / max : 0;
      const vis = track.scrollWidth ? track.clientWidth / track.scrollWidth : 1;
      bar.style.width = `${Math.max(vis, .08) * 100}%`; bar.style.transform = `translateX(${k * (1 / Math.max(vis, .08) - 1) * 100}%)`;
      btns[0].disabled = track.scrollLeft < 4; btns[1].disabled = track.scrollLeft > max - 4;
      $('.strip__bar', el).hidden = max <= 4;
    };
    track.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update); update();
    $$('img', track).forEach((im) => {
      const fit = () => { if (natural && im.naturalWidth) im.closest('.strip__img').style.setProperty('--ar', (im.naturalWidth / im.naturalHeight).toFixed(4)); update(); };
      if (im.complete) fit(); else im.addEventListener('load', fit, { once: true });
    });
    btns.forEach((b) => b.addEventListener('click', () => track.scrollBy({ left: +b.dataset.dir * track.clientWidth * .8, behavior: reduce ? 'auto' : 'smooth' })));
    // arrastar com o rato
    let down = false; let sx = 0; let sl = 0; let moved = false;
    track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; track.classList.add('is-drag'); });
    window.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; track.scrollLeft = sl - dx; });
    window.addEventListener('pointerup', () => { down = false; track.classList.toggle('is-drag', false); });
    track.addEventListener('click', (e) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
      const o = e.target.closest('[data-i]'); if (o && onOpen) onOpen(photos[+o.dataset.i]);
    }, true);
  }

  /* ---------- Home ---------- */
  function renderHome() {
    const f = $('#home-feitas');
    if (f) f.innerHTML = feitas().slice(0, 4).map(card).join('');
    const g = $('#home-galeria');
    if (g) {
      const st = store.get(); const items = []; const seen = new Set();
      // fotos tuas guardadas na pasta fotos/ (não as do Unsplash nem as de blogs)
      HOME_FOTOS.forEach((src) => { if (!seen.has(src)) { seen.add(src); items.push({ src, alt: '' }); } });
      if (items.length) makeStrip(g, items.slice(0, 24), { label: 'As minhas fotos', natural: true });
      else g.innerHTML = '<p class="empty">Ainda não juntaste fotos. Abre uma receita que já fizeste e carrega em Adicionar fotos.</p>';
    }
    const q = $('#home-quero');
    if (q) {
      const list = quero();
      q.innerHTML = list.length ? list.slice(0, 4).map(queroCard).join('') : '<p class="empty">Ainda não guardaste nada para fazer. <a href="adicionar.html">Adicionar por link</a></p>';
      $$('[data-mark]', q).forEach((cb) => cb.addEventListener('change', () => {
        const id = cb.dataset.mark; const r = byId(id); const el = cb.closest('.card');
        if (cb.checked) {
          markDone(id); el.classList.add('is-done');
          toast(`${r.nome} passou para Já fiz`, { label: 'Desfazer', fn: () => { undoDone(id); cb.checked = false; el.classList.remove('is-done'); counts(); } });
        } else { undoDone(id); el.classList.remove('is-done'); }
        counts();
      }));
    }
  }

  /* ---------- Já fiz ---------- */
  function renderFeitas() {
    const grid = $('#feitas-grid'); if (!grid) return;
    const cats = ['Todas', ...new Set(feitas().map((r) => r.categoria))];
    let cat = 'Todas'; let q = '';
    const filt = $('#filtros');
    filt.innerHTML = cats.map((c) => `<button type="button" class="chip" aria-pressed="${c === cat}">${esc(c)}</button>`).join('');
    const draw = () => {
      const list = feitas().filter((r) => (cat === 'Todas' || r.categoria === cat) && r.nome.toLowerCase().includes(q));
      grid.innerHTML = list.length ? list.map(card).join('') : '<p class="empty">Nenhuma receita encontrada.</p>';
      animateNew(grid);
    };
    filt.addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      cat = b.textContent; $$('.chip', filt).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw();
    });
    $('#procurar').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
    draw();
  }

  /* ---------- Quero fazer ---------- */
  function renderQuero() {
    const list = $('#quero-list'); if (!list) return;
    const moved = $('#moved'); const movedList = $('#moved-list');
    const done = [];
    // filtros por categoria e procura, como em Já fiz; as categorias acompanham a lista
    const filt = $('#filtros'); let cat = 'Todas'; let q = '';
    const drawFiltros = () => {
      if (!filt) return;
      const cats = ['Todas', ...new Set(quero().map((r) => r.categoria))];
      if (!cats.includes(cat)) cat = 'Todas';
      filt.innerHTML = cats.map((c) => `<button type="button" class="chip" aria-pressed="${c === cat}">${esc(c)}</button>`).join('');
    };
    const draw = () => {
      drawFiltros();
      const all = quero();
      const items = all.filter((r) => (cat === 'Todas' || r.categoria === cat) && r.nome.toLowerCase().includes(q));
      list.innerHTML = items.length ? items.map(queroCard).join('') : `<p class="empty">${all.length ? 'Nenhuma receita encontrada.' : 'Já fizeste todas. Guarda outra!'}</p>`;
      movedList.innerHTML = done.map((id) => { const r = byId(id); return `<div class="moved__item"><span>${esc(r.nome)} <span class="muted">· como correu?</span></span>
          <span style="display:flex;gap:8px;flex-wrap:wrap"><a class="pill pill--solid" href="receita.html?id=${esc(id)}">Juntar fotos e lembretes</a><button class="pill" type="button" data-undo="${esc(id)}">Desfazer</button></span></div>`; }).join('');
      moved.classList.toggle('is-on', done.length > 0);
      counts(); animateNew(list);
    };
    list.addEventListener('change', (e) => {
      const cb = e.target.closest('[data-mark]'); if (!cb) return;
      const id = cb.dataset.mark; const el = cb.closest('.card');
      markDone(id); done.unshift(id);
      if (G) G.to(el, { opacity: 0, scale: .94, duration: .45, ease: 'power2.in', onComplete: draw });
      else draw();
      toast(`${byId(id).nome} passou para Já fiz`);
    });
    if (filt) filt.addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      cat = b.textContent; draw();
    });
    const busca = $('#procurar');
    if (busca) busca.addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });
    movedList.addEventListener('click', (e) => {
      const b = e.target.closest('[data-undo]'); if (!b) return;
      undoDone(b.dataset.undo); done.splice(done.indexOf(b.dataset.undo), 1); draw();
    });
    draw();
  }

  /* ---------- Receita ---------- */
  function renderReceita() {
    const root = $('#receita'); if (!root) return;
    const id = new URLSearchParams(location.search).get('id') || 'brownies';
    const r = byId(id);
    if (!r) { root.innerHTML = '<section class="page-head wrap"><h1 class="display display--md">Não encontrei</h1><p class="lede">Esta receita não existe. <a href="index.html">Voltar ao início</a></p></section>'; return; }
    if (apagadas().has(id)) {
      root.innerHTML = `<section class="page-head wrap"><h1 class="display display--md">Receita apagada</h1><p class="lede">${esc(r.nome)} já não aparece no site.</p><div class="r-links"><button class="pill pill--solid" type="button" id="restore">Repor receita</button><a class="pill" href="index.html">Voltar ao início</a></div></section>`;
      $('#restore').addEventListener('click', () => { restoreRecipe(id); renderReceita(); initPageAnimations(); toast(`${r.nome} voltou ao site`); });
      return;
    }
    document.title = `${r.nome} — Receitas do Tim`;
    const feita = r.estado === 'feita';
    const s = store.get(); const passosFeitos = new Set((s.passos && s.passos[id]) || []);
    const facts = [['Tempo', r.tempo], ['Rende', r.porcoes], r.forno ? ['Forno', r.forno] : ['Categoria', r.categoria], r.repouso ? ['Repouso', r.repouso] : ['Fonte', r.fonte]];
    const nIngr = r.ingredientes.filter((x) => !x.startsWith('# ')).length;

    root.innerHTML = `
      <section class="r-hero wrap">
        <div class="page-head__kicker"><a href="${feita ? 'feitas.html' : 'quero-fazer.html'}">← ${feita ? 'Receitas que já fiz' : 'Receitas que quero fazer'}</a><span>${esc(r.categoria)} · ${esc(r.fonte)}</span></div>
        <div class="page-head__grid">
          <h1 class="display" data-lines><span class="line"><span>${esc(r.nome)}</span></span></h1>
        </div>
        ${(r.link || r.video) ? `<div class="r-links">${r.link ? `<a class="pill" href="${esc(r.link)}" target="_blank" rel="noopener">Receita original <span aria-hidden="true">↗</span><span class="sr-only">(abre noutra janela)</span></a>` : ''}${r.video ? `<a class="pill" href="${esc(r.video)}" target="_blank" rel="noopener">Ver vídeo no YouTube <span aria-hidden="true">↗</span><span class="sr-only">(abre noutra janela)</span></a>` : ''}</div>` : ''}
        <div class="r-facts tnum">${facts.map(([k, v]) => `<div><span class="label">${k}</span><strong${k === 'Rende' ? ` data-q="${esc(v || '')}"` : ''}>${esc(v || '—')}</strong></div>`).join('')}</div>
        <div class="media r-cover" data-reveal><img src="${img(r.foto, 2000)}" alt="${esc(r.nome)}"></div>
      </section>
      ${feita ? `<section class="section wrap" id="lembretes"><div class="memo" data-fade>
          <div class="memo__head">
            <h2>Lembretes</h2>
            <p>O que convém saber antes de voltar a fazer esta receita.</p>
            <form class="memo__form" id="notes-form"><label for="nova-nota" class="sr-only">Novo lembrete</label><input id="nova-nota" type="text" placeholder="Escreve um lembrete" autocomplete="off"><button type="submit">Adicionar</button></form>
          </div>
          <ul class="memo__list" id="notes-list"></ul>
        </div></section>`
        : `<section class="section wrap"><div class="box want-banner" data-fade><p>Ainda não fizeste esta.</p><button class="pill pill--solid" type="button" id="mark-done">Já fiz esta receita</button></div></section>`}
      <section class="section wrap" style="padding-top:0">
        <div class="r-body">
          <aside class="r-ingr"><div class="r-ingr__head"><div><h2>Ingredientes</h2><p class="label">${nIngr} ingredientes</p></div><div class="mult" role="group" aria-label="Quantidade da receita">${[.5, 1, 2, 3].map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === 1}"${k === .5 ? ' aria-label="Metade"' : ''}>${k === .5 ? '½' : `×${k}`}</button>`).join('')}</div></div><p class="mult__note" id="mult-note" hidden></p><ul>${r.ingredientes.map((x) => (x.startsWith('# ') ? `<li class="r-ingr__group">${esc(x.slice(2))}</li>` : ingrRow(x))).join('')}</ul></aside>
          <div class="r-steps">
            <div class="r-steps__head"><h2 class="display display--sm">Passo a passo</h2><button class="pill" type="button" id="reset">Recomeçar</button></div>
            <p class="mult__note" id="mult-note-steps" hidden></p>
            <div class="progress"><i id="progress-bar"></i></div>
            <p class="label" id="progress-label" aria-live="polite"></p>
            <ol id="steps">${stepsHtml(r.passos, passosFeitos)}</ol>
            <p class="finish" id="finish">Tudo feito. Bom apetite!</p>
          </div>
        </div>
      </section>
      ${feita ? `<section class="section wrap" id="galeria">
          <header class="sec-head">
                        <h2 class="display display--md" data-lines><span class="line"><span>Galeria</span></span></h2>
            <div class="sec-head__aside"><p>Fotos de cada vez que fizeste esta receita. Podes arrastá-las para aqui.</p><button class="pill" type="button" id="add-photo">Adicionar fotos</button><input type="file" id="photo-input" accept="image/*" multiple hidden></div>
          </header>
          <div class="strip" id="gallery"></div>
        </section>
        <section class="section wrap">
          <div class="box history-box">
            <div><h2>Quando fiz</h2>${r.datas.length ? `<div class="history">${r.datas.map((d) => `<span class="tag">${fmtDate(d)}</span>`).join('')}</div>` : '<p class="label">Ainda sem datas guardadas.</p>'}</div>
            <button class="pill pill--solid" type="button" id="again">Fiz outra vez hoje</button>
          </div>
        </section>` : ''}
      <section class="wrap r-end"><p>Já não precisas desta receita?</p><button class="r-del" type="button" id="del-recipe">Apagar receita</button></section>
      <dialog class="confirm" id="confirm-del" aria-labelledby="confirm-title">
        <h2 id="confirm-title">Apagar ${esc(r.nome)}?</h2>
        <p>Deixa de aparecer no site, com os passos, os lembretes e as fotos que juntaste. Logo a seguir ainda podes desfazer.</p>
        <div class="confirm__actions"><button class="pill" type="button" value="cancel" id="del-cancel">Cancelar</button><button class="pill pill--danger" type="button" id="del-ok">Apagar</button></div>
      </dialog>
      <dialog class="lightbox" id="lightbox"><button class="pill pill--solid" type="button" id="lb-close">Fechar</button><img alt=""></dialog>`;

    // apagar receita
    const dlg = $('#confirm-del');
    $('#del-recipe').addEventListener('click', () => (dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '')));
    $('#del-cancel').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    $('#del-ok').addEventListener('click', () => {
      deleteRecipe(id);
      try { sessionStorage.setItem('rt-del', JSON.stringify({ id, nome: r.nome })); } catch (err) { /* sem sessionStorage */ }
      location.href = feita ? 'feitas.html' : 'quero-fazer.html';
    });

    // quantidades ½ ×1 ×2 ×3
    $$('.mult button').forEach((b) => b.addEventListener('click', () => {
      const k = +b.dataset.k;
      $$('.mult button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      $$('[data-q]', root).forEach((el) => { el.textContent = qtyText(el.dataset.q, k) || '—'; });
      $$('.ingr__qty, .qty', root).forEach((el) => el.classList.toggle('is-scaled', k !== 1));
      const quanto = { 0.5: 'Quantidades a metade', 2: 'Quantidades a dobrar', 3: 'Quantidades a triplicar' }[k];
      const note = $('#mult-note'); note.hidden = k === 1;
      note.textContent = k === 1 ? '' : `${quanto}, também nos passos. Os tempos e as temperaturas ficam como estão.`;
      const note2 = $('#mult-note-steps'); note2.hidden = k === 1; note2.textContent = k === 1 ? '' : `${quanto}.`;
    }));

    // passos
    const steps = $$('#steps .step');
    const updateProgress = () => {
      const n = $$('#steps input:checked').length;
      $('#progress-bar').style.transform = `scaleX(${n / steps.length})`;
      $('#progress-label').textContent = `${n} de ${steps.length} passos`;
      $('#finish').classList.toggle('is-on', n === steps.length);
    };
    $('#steps').addEventListener('change', (e) => {
      const cb = e.target.closest('[data-step]'); if (!cb) return;
      cb.closest('.step').classList.toggle('is-done', cb.checked);
      store.update((d) => { d.passos = d.passos || {}; d.passos[id] = $$('#steps input').map((x, i) => (x.checked ? i : -1)).filter((i) => i >= 0); });
      updateProgress();
    });
    $('#reset').addEventListener('click', () => {
      $$('#steps input').forEach((x) => { x.checked = false; x.closest('.step').classList.remove('is-done'); });
      store.update((d) => { if (d.passos) d.passos[id] = []; }); updateProgress();
    });
    updateProgress();

    if (!feita) {
      $('#mark-done').addEventListener('click', () => { markDone(id); toast(`${r.nome} passou para Já fiz`); renderReceita(); initPageAnimations(); });
      return;
    }

    // lembretes
    const drawNotes = () => {
      const cur = byId(id);
      $('#notes-list').innerHTML = cur.lembretes.length ? cur.lembretes.map((t, i) => `<li class="memo__item">${memoText(t)}${i >= cur.baseLembretes ? `<button type="button" data-del="${i - cur.baseLembretes}">Apagar</button>` : ''}</li>`).join('') : '<li class="memo__empty">Ainda sem lembretes. Escreve o primeiro aqui ao lado.</li>';
    };
    $('#notes-form').addEventListener('submit', (e) => {
      e.preventDefault(); const inp = $('#nova-nota'); const v = inp.value.trim(); if (!v) return;
      store.update((d) => { bucket(d, 'lembretes', id, []).push(v); }); inp.value = ''; drawNotes();
    });
    $('#notes-list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-del]'); if (!b) return;
      store.update((d) => { d.lembretes[id].splice(+b.dataset.del, 1); }); drawNotes();
    });
    drawNotes();

    // galeria
    const lb = $('#lightbox');
    const drawGallery = () => {
      const cur = byId(id);
      const photos = [...cur.fotosLocais, ...(cur.galeria || []).map((src) => img(src, 1400))].map((src, i) => ({ src, alt: `${cur.nome}, foto ${i + 1}` }));
      makeStrip($('#gallery'), photos, { label: `Fotos de ${cur.nome}`, add: !photos.length, onOpen: (x) => { $('img', lb).src = x.src; lb.showModal(); } });
    };
    const input = $('#photo-input');
    const pick = () => input.click();
    $('#add-photo').addEventListener('click', pick);
    $('#gallery').addEventListener('click', (e) => { if (e.target.closest('[data-add]')) pick(); });
    $('#lb-close').addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    const addFiles = async (files) => {
      for (const f of files) {
        if (!f.type.startsWith('image/')) continue;
        const data = await shrink(f);
        const ok = store.update((d) => { bucket(d, 'fotos', id, []).unshift(data); });
        if (!ok) { toast('Sem espaço para mais fotos neste browser'); break; }
      }
      drawGallery();
    };
    input.addEventListener('change', () => { addFiles([...input.files]); input.value = ''; });
    const gal = $('#galeria');
    gal.addEventListener('dragover', (e) => { e.preventDefault(); });
    gal.addEventListener('drop', (e) => { e.preventDefault(); addFiles([...e.dataTransfer.files]); });
    drawGallery();

    $('#again').addEventListener('click', () => {
      store.update((d) => { bucket(d, 'vezes', id, []).unshift(today()); });
      toast('Boa! Fica registado.'); renderReceita(); initPageAnimations();
    });
  }

  function shrink(file) {
    return new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, 1400 / Math.max(im.width, im.height));
          const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', .8));
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  /* ---------- Dicas ---------- */
  function renderDicas() {
    const t = $('#temps');
    if (t) t.innerHTML = D.temperaturas.map((g) => `<div class="temp-group" data-fade><h3>${esc(g.grupo)}</h3>
      <table class="temp-table"><thead><tr><th scope="col" style="width:40%">Ponto / corte</th><th scope="col" style="width:25%">Interna</th><th scope="col" style="width:35%">Nota</th></tr></thead>
      <tbody>${g.linhas.map(([a, b, c]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join('')}</tbody></table></div>`).join('');
    const o = $('#outras');
    if (o) o.innerHTML = D.outras.map(([cat, tit, txt], i) => `<article class="tip-card" data-fade><span class="label">${esc(cat)}</span><h3>${esc(tit)}</h3><p>${esc(txt)}</p></article>`).join('');
  }

  /* ---------- Adicionar ---------- */
  /* Link: aceita com ou sem https://, e tira espaços e texto à volta */
  function cleanLink(raw) {
    let v = String(raw || '').trim();
    const found = v.match(/https?:\/\/\S+/i); if (found) v = found[0];
    v = v.replace(/[\s)>\]"'.,;]+$/, '');
    if (!/^https?:\/\//i.test(v)) v = `https://${v.replace(/^\/+/, '')}`;
    try { const u = new URL(v); if (!/\.[a-z]{2,}$/i.test(u.hostname)) return null; return u.href; } catch (e) { return null; }
  }
  // formulário da home: limpa o link antes de seguir
  const ctaForm = $('.cta__form[action]');
  if (ctaForm) {
    ctaForm.setAttribute('novalidate', '');
    ctaForm.addEventListener('submit', (e) => {
      const inp = $('input', ctaForm); const ok = cleanLink(inp.value);
      if (!ok) { e.preventDefault(); inp.focus(); ctaForm.classList.add('is-error'); const s2 = $('.cta__sources', ctaForm.parentNode); if (s2) s2.textContent = 'Isto não parece um link. Copia o endereço da receita e cola-o aqui.'; return; }
      inp.value = ok;
    });
    $('input', ctaForm).addEventListener('input', () => ctaForm.classList.remove('is-error'));
  }

  function renderAdicionar() {
    const form = $('#add-form'); if (!form) return;
    const input = $('#add-url'); const hint = $('#add-hint'); const label = $('#add-go-label'); const go = $('#add-go');
    const msg = $('#add-msg'); const out = $('#add-text'); const box = $('#add-result');
    const HINT = 'Blogs, YouTube, Instagram ou TikTok';
    let auto = false; let busy = false; let precisaSenha = false;
    // no site online (Vercel) a importação pede uma palavra-passe, guardada neste aparelho
    const KEY_KEY = 'receitas-do-tim-chave';
    const senhaBox = $('#add-senha-box'); const senhaIn = $('#add-senha'); const senhaHint = $('#add-senha-hint');
    const chave = () => (senhaIn && senhaIn.value.trim()) || localStorage.getItem(KEY_KEY) || '';
    const pedirSenha = (m) => {
      if (!senhaBox) return;
      senhaBox.hidden = false; senhaIn.value = ''; senhaIn.focus();
      senhaBox.querySelector('.cta__form').classList.add('is-error'); senhaHint.textContent = m;
    };
    if (senhaIn) senhaIn.addEventListener('input', () => senhaBox.querySelector('.cta__form').classList.remove('is-error'));
    const pre = new URLSearchParams(location.search).get('url');
    if (pre) input.value = pre;
    const show = (m, code) => { msg.textContent = m; out.textContent = code || ''; out.hidden = !code; box.classList.add('is-on'); };
    const copyRequest = async (url, dest) => {
      const text = `Adiciona esta receita ao meu site Receitas do Tim, em "${dest}": ${url}`;
      let copied = false;
      try { await navigator.clipboard.writeText(text); copied = true; } catch (err) {
        const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
        try { copied = document.execCommand('copy'); } catch (e2) { copied = false; } ta.remove();
      }
      show(copied ? 'Copiado. Agora cola-o no chat do Claude.' : 'Copia o pedido e cola-o no chat do Claude.', text);
    };
    const run = async () => {
      if (busy) return;
      const url = cleanLink(input.value);
      if (!url) {
        form.classList.add('is-error'); input.focus();
        hint.textContent = input.value.trim() ? 'Isto não parece um link. Copia o endereço da receita e cola-o aqui.' : 'Cola primeiro o link da receita.';
        return;
      }
      form.classList.remove('is-error'); hint.textContent = HINT; input.value = url;
      const vIn = $('#add-video'); const vHint = $('#add-video-hint'); const V_HINT = 'Aparece na receita, ao lado do link original.';
      let video = '';
      if (vIn && vIn.value.trim()) {
        video = cleanLink(vIn.value);
        if (!video || !/(^|\.)(youtube\.com|youtu\.be)$/i.test(new URL(video).hostname)) {
          vIn.closest('.cta__form').classList.add('is-error'); vIn.focus();
          vHint.textContent = 'Isto não parece um link do YouTube. Copia o endereço do vídeo e cola-o aqui.';
          return;
        }
        vIn.value = video;
      }
      if (vIn) { vIn.closest('.cta__form').classList.remove('is-error'); vHint.textContent = V_HINT; }
      const dest = $('input[name="destino"]:checked').value;
      if (!auto) { copyRequest(video ? `${url} (vídeo: ${video})` : url, dest); return; }
      if (precisaSenha && !chave()) { pedirSenha('Escreve a palavra-passe para importar.'); return; }
      busy = true; go.disabled = true; label.textContent = 'A ler a receita…'; show('A abrir a página e a ler a receita. Demora uns segundos.');
      try {
        const res = await fetch('/api/importar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url, destino: dest, video, senha: chave() }) });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          localStorage.removeItem(KEY_KEY); pedirSenha('Palavra-passe errada. Escreve-a outra vez.');
          busy = false; go.disabled = false; label.textContent = 'Importar receita'; box.classList.remove('is-on');
          return;
        }
        if (!res.ok) throw new Error(data.erro || 'Não consegui ler esta receita.');
        if (senhaIn && senhaIn.value) localStorage.setItem(KEY_KEY, senhaIn.value);
        if (data.item) {
          try {
            const list = (JSON.parse(localStorage.getItem(PEND_KEY)) || []).filter((r) => r.id !== data.item.id);
            localStorage.setItem(PEND_KEY, JSON.stringify([data.item, ...list]));
          } catch (e) { /* sem espaço: aparece quando o site atualizar */ }
        }
        show(data.nova ? `${data.nome} está no caderno. A abrir…` : `${data.nome} já estava no caderno. A abrir…`);
        setTimeout(() => { location.href = `receita.html?id=${encodeURIComponent(data.id)}`; }, 700);
      } catch (err) {
        busy = false; go.disabled = false; label.textContent = 'Importar receita';
        show(err.message);
        const again = document.createElement('button'); again.type = 'button'; again.className = 'add-fallback'; again.textContent = 'Copiar pedido para o chat';
        again.addEventListener('click', () => copyRequest(url, dest)); msg.appendChild(document.createTextNode(' ')); msg.appendChild(again);
      }
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
    fetch('/api/estado', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d || !d.ok) return;
      auto = true; label.textContent = 'Importar receita'; form.classList.add('is-auto');
      precisaSenha = !!d.senha;
      if (precisaSenha && !localStorage.getItem(KEY_KEY) && senhaBox) senhaBox.hidden = false;
      if (pre) run(); else input.focus();
    }).catch(() => { /* site aberto sem servidor.py: fica o modo de copiar */ });
  }

  /* ---------- Menu móvel ---------- */
  const menuBtn = $('.menu-btn'); const menu = $('.mobile-menu');
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => {
      const open = !menu.classList.contains('is-open');
      menu.classList.toggle('is-open', open); html.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', open); menuBtn.textContent = open ? 'Fechar' : 'Menu';
    });
  }

  /* =========================================================
     Animações
     ========================================================= */
  let lenis = null;
  function initSmooth() {
    if (!G || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', window.ScrollTrigger.update);
    G.ticker.add((t) => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }

  function animateNew(scope) {
    if (!G) return;
    // o que está na hero aparece logo ao abrir, a seguir ao título, sem esperar pelo scroll
    const heroFades = $$('.hero [data-fade]', scope).filter((el) => !el.dataset.done);
    if (heroFades.length) {
      heroFades.forEach((el) => { el.dataset.done = 1; });
      G.to(heroFades, { opacity: 1, y: 0, duration: 1, ease: 'power2.out', stagger: .07, delay: html.classList.contains('is-entering') ? .7 : .5 });
    }
    window.ScrollTrigger.batch($$('[data-fade]', scope).filter((el) => !el.dataset.done), {
      start: 'top 90%', once: true,
      onEnter: (b) => { b.forEach((el) => { el.dataset.done = 1; }); G.to(b, { opacity: 1, y: 0, duration: 1, ease: 'power2.out', stagger: .07 }); }
    });
    $$('[data-reveal]', scope).filter((el) => !el.dataset.done).forEach((el) => {
      el.dataset.done = 1;
      const im = $('img', el);
      // aparece devagar e assenta, sem cortinas nem saltos
      const tl = G.timeline({ scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power1.out' })
        .fromTo(im, { scale: 1.06 }, { scale: 1, duration: 2, ease: 'power2.out', clearProps: 'transform' }, 0);
    });
    window.ScrollTrigger.refresh();
  }

  function initPageAnimations() {
    if (!G) return;
    const ST = window.ScrollTrigger;

    // linhas de texto
    $$('[data-lines]').forEach((el) => {
      if (el.dataset.done) return; el.dataset.done = 1;
      const spans = $$('.line > span', el);
      const inHero = el.closest('.hero, .page-head, .r-hero');
      G.from(spans, { yPercent: 70, opacity: 0, duration: 1.2, ease: 'power3.out', stagger: .06, delay: inHero ? (html.classList.contains('is-entering') ? .35 : .15) : 0,
        scrollTrigger: inHero ? null : { trigger: el, start: 'top 88%', once: true } });
    });

    animateNew(document);

    // hero: a foto assenta devagar e desliza um pouco com o scroll
    const heroImg = $('.hero__bg img');
    if (heroImg && !heroImg.dataset.px) {
      heroImg.dataset.px = 1;
      G.fromTo(heroImg, { scale: 1.06 }, { scale: 1, duration: 2.4, ease: 'power2.out' });
      G.to(heroImg, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      G.to('.hero__content', { yPercent: -10, opacity: .4, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }

    // parallax
    $$('.media--parallax img').forEach((im) => {
      if (im.dataset.px) return; im.dataset.px = 1;
      G.fromTo(im, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: im.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    ST.refresh();
  }

  function initOnce() {
    if (!G) return;
    const ST = window.ScrollTrigger;
    const header = $('.site-header');
    ST.create({ start: 'top -120', onUpdate: (self) => header.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 400 && !html.classList.contains('menu-open')) });

    // entrada (cortina)
    if (html.classList.contains('is-entering')) {
      G.to('.curtain', { opacity: 0, duration: .6, ease: 'power1.out', delay: .05, onComplete: () => html.classList.remove('is-entering') });
    }

    // saída (cortina)
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname) || (url.pathname === location.pathname && url.search === location.search)) return;
      e.preventDefault();
      G.fromTo('.curtain', { opacity: 0 }, { opacity: 1, duration: .35, ease: 'power1.in', onComplete: () => { sessionStorage.setItem('rt-t', '1'); location.href = a.href; } });
    });
    window.addEventListener('pageshow', (e) => { if (e.persisted) G.set('.curtain', { opacity: 0 }); });

    window.addEventListener('load', () => ST.refresh());
  }

  /* ---------- Âncoras: descer com suavidade até à secção ---------- */
  function anchorTarget(hash) {
    if (!hash || hash === '#') return null;
    let el = null; try { el = document.querySelector(decodeURIComponent(hash)); } catch (err) { return null; }
    if (!el) return null;
    return el.closest('section, .sec-head') || el;
  }
  function goTo(hash, instant) {
    const el = anchorTarget(hash); if (!el) return false;
    const hdr = $('.site-header'); const off = (hdr ? hdr.offsetHeight : 0) + 16;
    const y = hash === '#conteudo' || hash === '#topo' ? 0 : Math.max(0, el.getBoundingClientRect().top + window.scrollY - off);
    if (lenis && !instant) lenis.scrollTo(y, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top: y, behavior: instant || reduce ? 'auto' : 'smooth' });
    return true;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
    if (goTo(url.hash)) { e.preventDefault(); history.replaceState(null, '', url.hash); }
  });
  // vindo de outra página com âncora (ex.: receita.html?id=…#galeria)
  if (location.hash) window.addEventListener('load', () => setTimeout(() => goTo(location.hash), 120));

  /* ---------- Cabeçalho sobre a hero ---------- */
  const heroEl = $('.hero');
  if (heroEl) {
    const hdr = $('.site-header');
    const onScroll = () => hdr.classList.toggle('is-solid', window.scrollY > heroEl.offsetHeight - 80);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* ---------- Arranque ---------- */
  counts();
  if (page === 'home') renderHome();
  (function afterDelete() {
    let info = null; try { info = JSON.parse(sessionStorage.getItem('rt-del')); sessionStorage.removeItem('rt-del'); } catch (err) { info = null; }
    if (!info) return;
    setTimeout(() => toast(`${info.nome} foi apagada`, { label: 'Desfazer', fn: () => { restoreRecipe(info.id); location.reload(); } }), 600);
  })();
  if (page === 'feitas') renderFeitas();
  if (page === 'quero') renderQuero();
  if (page === 'receita') renderReceita();
  if (page === 'dicas') renderDicas();
  if (page === 'adicionar') renderAdicionar();
  initSmooth();
  initOnce();
  initPageAnimations();
})();
