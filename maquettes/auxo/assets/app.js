/* AUXO v2 · JS léger, sans framework */
(function () {
  var d = document, h = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cap = /[?&]capture/.test(location.search) || navigator.webdriver === true;
  if (cap) h.classList.add('capture');
  var statique = cap || reduce;

  /* ---------- révélations au défilement ---------- */
  var rv = [].slice.call(d.querySelectorAll('.rv'));
  if (statique || !('IntersectionObserver' in window)) {
    rv.forEach(function (e) { e.classList.add('vu'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (e) { io.observe(e); });
  }

  /* ---------- menu mobile ---------- */
  var btnMenu = d.getElementById('menu-btn');
  var menu = d.getElementById('menu-mob');
  if (btnMenu && menu) {
    var fermer = function () { menu.hidden = true; btnMenu.setAttribute('aria-expanded', 'false'); };
    btnMenu.addEventListener('click', function () {
      var ouvert = btnMenu.getAttribute('aria-expanded') === 'true';
      menu.hidden = ouvert;
      btnMenu.setAttribute('aria-expanded', ouvert ? 'false' : 'true');
    });
    [].slice.call(menu.querySelectorAll('a')).forEach(function (a) { a.addEventListener('click', fermer); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { fermer(); btnMenu.focus(); } });
  }

  /* ---------- sélecteur « Vous êtes… » ---------- */
  var tablist = d.querySelector('[role="tablist"]');
  if (tablist) {
    var tabs = [].slice.call(tablist.querySelectorAll('[role="tab"]'));
    var panneau = d.getElementById('panneau-metiers');
    var phrase = d.getElementById('phrase-pour');
    var grille = d.getElementById('cartes');
    var cartes = [].slice.call(grille.querySelectorAll('.carte[data-id]'));
    var rdv = [].slice.call(d.querySelectorAll('a[href^="mailto:oderocquigny@auxogp.fr?subject="]'));
    var textes = {
      particulier: "Pour votre patrimoine personnel, deux domaines vous concernent en priorité : l'immobilier et vos placements financiers.",
      dirigeant: "Vous dirigez une entreprise : la trésorerie de votre société et votre patrimoine personnel se regardent ensemble, par un seul interlocuteur."
    };
    var ordre = {
      particulier: ['immo', 'alloc', 'treso'],
      dirigeant: ['treso', 'immo', 'alloc']
    };
    var vedettes = {
      particulier: { immo: 'Pour vous', alloc: 'Pour vous' },
      dirigeant: { treso: 'Pour votre société', immo: 'Pour votre patrimoine', alloc: 'Pour votre patrimoine' }
    };
    var libelle = { particulier: 'Particulier', dirigeant: 'Dirigeant' };
    var choisir = function (t, focus, voulu) {
      var k = t.getAttribute('data-profil');
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.tabIndex = on ? 0 : -1;
      });
      panneau.setAttribute('aria-labelledby', t.id);
      phrase.textContent = textes[k];
      // réordonne réellement les nœuds du DOM
      ordre[k].forEach(function (id) {
        grille.appendChild(grille.querySelector('.carte[data-id="' + id + '"]'));
      });
      cartes.forEach(function (c) {
        var v = vedettes[k][c.getAttribute('data-id')];
        c.classList.toggle('vedette', !!v);
        c.querySelector('.etiq').textContent = v || '';
      });
      if (voulu) {
        var sujet = encodeURIComponent('Prise de rendez-vous · ' + libelle[k]);
        rdv.forEach(function (a) { a.setAttribute('href', 'mailto:oderocquigny@auxogp.fr?subject=' + sujet); });
      }
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { choisir(t, false, true); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') n = tabs[0];
        if (e.key === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); choisir(n, true, true); }
      });
    });
    choisir(tabs[0], false, false);
  }

  /* ---------- le fil doré ---------- */
  var svg = d.getElementById('fil');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var mode = d.body.getAttribute('data-fil');
  var traces = [];
  var noeuds = [];
  var tete = null, principal = null;

  var centre = function (el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 + window.pageXOffset, y: r.top + r.height / 2 + window.pageYOffset };
  };
  var haut = function (el) { return el.getBoundingClientRect().top + window.pageYOffset; };
  var bas = function (el) { return el.getBoundingClientRect().bottom + window.pageYOffset; };

  var chemin = function (pts) {
    var s = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], m = (a[1] + b[1]) / 2;
      s += ' C' + a[0].toFixed(1) + ' ' + m.toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + m.toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1);
    }
    return s;
  };
  var ajoute = function (pts, principalOui) {
    var dd = chemin(pts);
    var p1 = d.createElementNS(NS, 'path'); p1.setAttribute('d', dd); p1.setAttribute('class', 'piste');
    var p2 = d.createElementNS(NS, 'path'); p2.setAttribute('d', dd); p2.setAttribute('class', 'trace');
    svg.appendChild(p1); svg.appendChild(p2);
    var len = p2.getTotalLength();
    p2.style.strokeDasharray = len; p2.style.strokeDashoffset = len;
    var t = { trace: p2, len: len, y0: pts[0][1], y1: pts[pts.length - 1][1], f: 0 };
    traces.push(t);
    if (principalOui) principal = t;
  };

  var construire = function () {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    traces = []; noeuds = []; principal = null;
    var W = h.clientWidth, H = Math.max(d.body.scrollHeight, h.scrollHeight);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.style.height = H + 'px';
    var topEl = d.querySelector('.top');
    var y0 = bas(topEl) + 10;
    var rail = W < 760 ? 14 : 24;

    if (mode === 'index') {
      var nds = [].slice.call(d.querySelectorAll('[data-noeud]'));
      var fin = d.querySelector('[data-fin]');
      var pts;
      if (W >= 1200) {
        var gx = Math.max(40, Math.min(70, W * 0.04));
        var pq = d.getElementById('pourquoi'), me = d.getElementById('metier'),
            mt = d.getElementById('methode'), tr = d.getElementById('transparence'),
            re = d.getElementById('rencontre');
        var M = [W / 2, haut(mt) + 70];
        ajoute([[gx, y0 + 40], [gx + 14, haut(pq) + 160], [gx - 6, haut(me) + 200], [gx + 10, bas(me) - 120], M], false);
        ajoute([[W - gx, y0 + 260], [W - gx - 12, haut(pq) + 340], [W - gx + 4, haut(me) + 500], [W - gx - 8, bas(me) - 60], M], false);
        pts = [M];
        nds.forEach(function (n) { var c = centre(n); pts.push([c.x, c.y]); });
        pts.push([W - gx, bas(mt) + 50]);
        pts.push([W - gx - 6, bas(tr) - 110]);
        pts.push([gx, haut(re) + 70]);
        pts.push([gx + 8, bas(re) - 110]);
        if (fin) { var cf = centre(fin); pts.push([cf.x, cf.y]); }
        ajoute(pts, true);
      } else {
        pts = [[rail, y0 + 20]];
        var step = 520, sgn = 1;
        var lim = nds.length ? centre(nds[0]).y - 40 : H - 800;
        for (var y = y0 + 20 + step; y < lim; y += step) { pts.push([rail + 5 * sgn, y]); sgn = -sgn; }
        nds.forEach(function (n) { var c = centre(n); pts.push([rail, c.y]); });
        var endY = fin ? centre(fin).y : H - 300;
        var last = pts[pts.length - 1][1];
        for (var y2 = last + step; y2 < endY - 200; y2 += step) { pts.push([rail + 5 * sgn, y2]); sgn = -sgn; }
        pts.push([rail, endY]);
        ajoute(pts, true);
      }
      nds.forEach(function (n) { noeuds.push({ el: n, y: centre(n).y }); });
      if (fin) noeuds.push({ el: fin, y: centre(fin).y });
    } else {
      var ref = d.querySelector('[data-rail-ref]');
      var fn = d.querySelector('footer');
      var xr2 = Math.max(rail, ref ? ref.getBoundingClientRect().left - 40 : rail);
      var yEnd = haut(fn) - 40;
      var p = [[xr2, y0 + 10]], sg = 1;
      for (var yy = y0 + 520; yy < yEnd - 200; yy += 520) { p.push([xr2 + 6 * sg, yy]); sg = -sg; }
      p.push([xr2, yEnd]);
      ajoute(p, true);
    }
    tete = d.createElementNS(NS, 'circle');
    tete.setAttribute('r', 5); tete.setAttribute('class', 'tete');
    svg.appendChild(tete);
    maj();
  };

  var maj = function () {
    var vh = window.innerHeight, sy = window.pageYOffset;
    var head = sy + vh * 0.68;
    traces.forEach(function (t) {
      var f = statique ? 1 : Math.max(0, Math.min(1, (head - t.y0) / (t.y1 - t.y0)));
      t.f = f;
      t.trace.style.strokeDashoffset = t.len * (1 - f);
    });
    if (principal && tete) {
      var pt = principal.trace.getPointAtLength(principal.len * principal.f);
      tete.setAttribute('cx', pt.x); tete.setAttribute('cy', pt.y);
      tete.style.opacity = (principal.f > 0.002) ? 1 : 0;
    }
    noeuds.forEach(function (n) { n.el.classList.toggle('on', statique || head > n.y); });
  };

  var raf = 0;
  var surScroll = function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; maj(); }); };
  var largeur = h.clientWidth, tempo = 0;
  var surTaille = function () {
    if (h.clientWidth === largeur) return;   // changement de largeur seulement
    largeur = h.clientWidth;
    clearTimeout(tempo);
    tempo = setTimeout(construire, 150);
  };

  // une seule construction, après le chargement des polices
  var pret = (d.fonts && d.fonts.ready) ? d.fonts.ready : new Promise(function (r) { window.addEventListener('load', r); });
  pret.then(function () { requestAnimationFrame(construire); });
  window.addEventListener('scroll', surScroll, { passive: true });
  window.addEventListener('resize', surTaille);
})();
