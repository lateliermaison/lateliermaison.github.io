/* L'Atelier Maison : comportement des pages (24/10/2026).
   - pastilles <-> articles (le numéro touché montre l'aperçu de son article, un seul à la fois), flèche flottante « revenir à l'image » ;
   - passage d'un look à l'autre au doigt, façon carrousel : le look voisin apparaît pendant qu'on glisse, sans rechargement ;
   - ouverture hors de l'appli Pinterest (Safari) et des liens Amazon dans l'appli Amazon ;
   - clics sur « Voir sur Amazon » comptés dans GoatCounter (événements, 26/10/2026) ;
   - nos appareils exclus des statistiques par …/#ne-pas-compter, sans bascule (27/10/2026). */
(function () {
  var UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && 'ontouchend' in document);
  var PINTEREST = /Pinterest/i.test(UA), ANDROID = /Android/i.test(UA);
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cache = {};
  // 24/12/2026 : améliorations allumées dans config.json -> "experience" (voir build.py)
  var EXP = ' ' + (document.documentElement.getAttribute('data-exp') || '') + ' ';
  function exp(nom) { return EXP.indexOf(' ' + nom + ' ') >= 0; }

  /* ---------- Nos propres appareils : exclus des statistiques (27/10/2026) ----------
     Le réglage de GoatCounter « #toggle-goatcounter » BASCULE à chaque chargement : si Safari recharge l'onglet
     (souvent sur iPhone au retour de l'appli Amazon) ou si on rouvre l'adresse, le comptage se rallume.
     Ici, une adresse qui ne bascule pas : …/#ne-pas-compter exclut l'appareil (même clé « skipgc » que GoatCounter,
     donc pages vues ET clics) ; …/#compter le réactive. Le # est retiré de l'adresse aussitôt : recharger ne change rien.
     Sur un appareil exclu, une petite ligne en bas de page le confirme (invisible pour les visiteurs). */
  function exclu() { try { return localStorage.getItem('skipgc') === 't'; } catch (e) { return false; } }
  function reglageComptage() {
    var h = location.hash;
    try {
      if (h === '#ne-pas-compter' || h === '#toggle-goatcounter') localStorage.setItem('skipgc', 't');
      else if (h === '#compter') localStorage.removeItem('skipgc');
      else return false;
      history.replaceState(history.state, '', location.pathname + location.search);
    } catch (e) {}
    return true;
  }
  reglageComptage();
  function temoinExclu() {
    var pied = document.querySelector('.pied .wrap');
    if (!pied) return;
    var t = pied.querySelector('.temoin-exclu');
    if (!exclu()) { if (t) t.remove(); return; }
    if (t) return;
    var p = document.createElement('p');
    p.className = 'temoin-exclu';
    // pour nous seulement : on voit aussi si l'appareil demande moins d'animations et sa version d'iOS (09/11/2026)
    var ios = (UA.match(/OS (\d+)_(\d+)/) || []), diag = [];
    if (RM) diag.push('animations réduites (Réglages > Accessibilité > Mouvement)');
    if (ios[1] && IOS) diag.push('iOS ' + ios[1] + '.' + ios[2]);
    p.textContent = 'Cet appareil n\u2019est pas compté dans les statistiques.' + (diag.length ? ' · ' + diag.join(' · ') : '');
    pied.appendChild(p);
  }
  // adresse modifiée sans rechargement (on ajoute #ne-pas-compter à la page déjà ouverte)
  addEventListener('hashchange', function () { if (reglageComptage()) temoinExclu(); });

  /* ---------- Sortir de l'appli Pinterest ---------- */
  // Ouvrir une adresse hors de l'appli Pinterest : iPhone/iPad -> navigateur du téléphone (Safari), Android -> navigateur par défaut.
  function versNavigateur(url) {
    if (ANDROID) return 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;S.browser_fallback_url=' + encodeURIComponent(url) + ';end';
    return 'x-safari-' + url;
  }
  function bandeauPinterest() {
    if (!PINTEREST || !(IOS || ANDROID) || document.querySelector('.bandeau-safari')) return;
    var d = document.createElement('div');
    d.className = 'bandeau-safari';
    d.innerHTML = '<span>Acheter sur l\u2019appli Amazon\u00a0?</span>' +
      '<a class="bandeau-safari-btn" href="' + versNavigateur(location.href) + '">Ouvrir dans le navigateur</a>';
    document.body.insertBefore(d, document.body.firstChild);
  }

  /* ---------- Liens Amazon ---------- */
  function liensAmazon(racine) {
    if (!IOS && !ANDROID) return;
    racine.querySelectorAll('a[href*="amazon."]').forEach(function (a) {
      if (a.dataset.pret) return; a.dataset.pret = '1';
      if (IOS) a.removeAttribute('target');  // dans Safari, un lien amazon.fr ouvre l'appli Amazon si elle est installée
      if (!PINTEREST) return;
      // Dans l'appli Pinterest : ouvrir directement la fiche Amazon hors de Pinterest (choix d'AIRKATE, 24/10/2026) ;
      // sur Android, l'appli Amazon s'ouvre si elle est installée, sinon le navigateur.
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        location.href = versNavigateur(a.href);
      });
    });
  }

  /* ---------- Clics vers Amazon comptés dans GoatCounter (anonyme, sans cookie ; 26/10/2026) ----------
     Chaque bouton « Voir sur Amazon » porte data-gc="amazon/look-015/03" : GoatCounter l'affiche comme un événement.
     Nos appareils (#ne-pas-compter) ne sont jamais comptés. */
  function compterClic(a) {
    var gc = window.goatcounter;
    if (!gc || !a.dataset.gc || exclu()) return;  // nos appareils (#ne-pas-compter) : jamais comptés
    try {
      if (gc.filter && gc.filter()) return;  // suivi désactivé dans ce navigateur, robot, aperçu local…
      var v = { path: a.dataset.gc, title: a.dataset.gcTitre || a.textContent, event: true };
      var u = gc.url && gc.url(v);
      if (u && navigator.sendBeacon) navigator.sendBeacon(u);  // part même si la page change tout de suite
      else if (gc.count) gc.count(v);
    } catch (e) {}
  }
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[data-gc]');
    if (a) compterClic(a);
  }, true);

  function arriveeAmazon(main) {
    var m = /[?&]amazon=(\d+)/.exec(location.search);
    if (!m || PINTEREST) return;
    var li = main.querySelector('#article-' + m[1]);
    if (!li) return;
    li.classList.add('actif');
    var note = document.createElement('p'); note.className = 'note-amazon';
    note.textContent = 'Touchez \u00ab Voir le prix sur Amazon \u00bb pour l\u2019ouvrir dans l\u2019appli Amazon.';
    var bas = li.querySelector('.article-bas'); if (bas) bas.appendChild(note);
    setTimeout(function () { li.scrollIntoView({ block: 'center' }); }, 60);
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }

  /* ---------- Flèche flottante ---------- */
  var haut = null, obs = null;
  function fleche(main) {
    var visuel = main.querySelector('.look-visuel');
    if (!haut) {
      haut = document.createElement('button');
      haut.className = 'haut'; haut.type = 'button'; haut.setAttribute('aria-label', 'Revenir à l’image du look'); haut.innerHTML = '&#8593;';
      haut.addEventListener('click', function () { var v = document.querySelector('main .look-visuel'); if (v) v.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); });
      document.body.appendChild(haut);
    }
    haut.classList.remove('visible');
    if (obs) obs.disconnect();
    if (!visuel || !('IntersectionObserver' in window)) return;
    obs = new IntersectionObserver(function (es) { haut.classList.toggle('visible', !es[0].isIntersecting && es[0].boundingClientRect.top < 0); });
    obs.observe(visuel);
  }

  /* ---------- Pastilles et article en cours (05/12/2026, demande d'AIRKATE) ----------
     Un seul article « en cours » à la fois, le même partout : son numéro marron dans la liste, sa ligne surlignée
     et sa pastille sur l'image. Il change quand on défile (l'article au milieu de l'écran), quand la souris passe
     sur un article (pas besoin de cliquer), quand on touche un article ou une pastille. */
  var suivreDefilement = function () {};
  function pastilles(main) {
    var bloqueJusqua = 0, survole = null;
    function choisir(n) {
      var li = main.querySelector('#article-' + n), p = main.querySelector('.pastille[data-n="' + n + '"]');
      main.querySelectorAll('.pastille.actif, .article.actif').forEach(function (x) { if (x !== li && x !== p) x.classList.remove('actif'); });
      if (p) p.classList.add('actif');
      if (li) li.classList.add('actif');
      return li;
    }
    // le défilement choisit l'article du milieu, sauf pendant un survol à la souris ou juste après un choix
    suivreDefilement = function (li) {
      if (!li || survole || ficheOuverte() || Date.now() < bloqueJusqua) return;
      choisir(li.dataset.n);
    };
    main.querySelectorAll('.pastille').forEach(function (b) {
      b.addEventListener('click', function () {
        var li = choisir(b.dataset.n);
        bloqueJusqua = Date.now() + 1200;  // le temps que la page arrive sur l'article
        if (li && fichePossible()) { ouvrirFiche(main, +b.dataset.n, choisir); return; }
        if (li) li.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
      });
    });
    main.querySelectorAll('.article').forEach(function (li) {
      // toucher ou cliquer un article : il est choisi (sans faire défiler la page) ; le bouton Amazon garde son rôle
      li.addEventListener('click', function (ev) {
        if (ev.target.closest('a, button')) return;
        choisir(li.dataset.n); bloqueJusqua = Date.now() + 800;
      });
      li.addEventListener('pointerenter', function (ev) {
        if (ev.pointerType !== 'mouse') return;
        survole = li; choisir(li.dataset.n);
      });
      li.addEventListener('pointerleave', function (ev) {
        if (ev.pointerType === 'mouse' && survole === li) survole = null;
      });
      li.addEventListener('focusin', function () { choisir(li.dataset.n); bloqueJusqua = Date.now() + 800; });
    });
  }

  /* ---------- Aperçus des articles (test du 03/12/2026, version simple) ----------
     Toujours affichés ; chacun apparaît en fondu quand il entre à l'écran et disparaît quand il en sort.
     Ceux déjà à l'écran au chargement sont montrés tout de suite (pas de clignotement). */
  var obsApercus = null, obsLecture = null;
  function apercus(main) {
    if (obsApercus) { obsApercus.disconnect(); obsApercus = null; }
    if (obsLecture) { obsLecture.disconnect(); obsLecture = null; }
    var liste = main.querySelectorAll('.apercu');
    if (!liste.length || !('IntersectionObserver' in window)) return;
    var h = window.innerHeight || document.documentElement.clientHeight;
    liste.forEach(function (f) { var r = f.getBoundingClientRect(); if (r.top < h && r.bottom > 0) f.classList.add('vu'); });
    document.documentElement.classList.add('apercus-fondu');
    obsApercus = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('vu', e.isIntersecting); });
    }, { threshold: 0.2 });
    liste.forEach(function (f) { obsApercus.observe(f); });
    // l'article au milieu de l'écran devient l'article en cours (numéro marron, ligne surlignée, pastille sur l'image)
    var arts = main.querySelectorAll('.article[data-n]');
    var dedans = [];
    obsLecture = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var i = dedans.indexOf(e.target);
        if (e.isIntersecting && i < 0) dedans.push(e.target); else if (!e.isIntersecting && i >= 0) dedans.splice(i, 1);
      });
      // un seul article en cours : celui qui passe sur la ligne du milieu de l'écran
      var y = (window.innerHeight || 0) * .475, choisi = null;
      dedans.forEach(function (li) { var r = li.getBoundingClientRect(); if (!choisi || (r.top <= y && r.bottom >= y)) choisi = li; });
      suivreDefilement(choisi);
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    arts.forEach(function (li) { obsLecture.observe(li); });
  }

  /* ---------- Carrousel entre looks ---------- */
  function charger(url) {
    if (!url) return Promise.resolve(null);
    if (!cache[url]) cache[url] = fetch(url).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      var doc = new DOMParser().parseFromString(t, 'text/html'), m = doc.querySelector('main');
      if (!m) throw 0;
      // images légères : seulement la grande image (avant : aussi tous les aperçus des deux looks voisins)
      m.querySelectorAll(exp('images_legeres') ? '.scene img' : 'img').forEach(function (i) { var x = new Image(); x.src = new URL(i.getAttribute('src'), new URL(url, location.href)).href; });
      return { titre: doc.title, main: m };
    }).catch(function () { delete cache[url]; return null; });
    return cache[url];
  }
  function voisins() { var a = document.querySelector('main .look'); return a ? { g: a.dataset.prec || '', d: a.dataset.suiv || '' } : { g: '', d: '' }; }
  function prechargerVoisins() { var v = voisins(); charger(v.g); charger(v.d); }

  var carrouselPret = false;
  function carrousel() {
    if (!document.querySelector('main .look') || carrouselPret) return;
    carrouselPret = true;  // test 15 : la page d'un look peut arriver plusieurs fois sans rechargement → écouteurs posés une fois
    var x0 = null, y0 = 0, dx = 0, mode = null, W = innerWidth, fantome = null, page = null, enCours = false, hautFantome = 0;
    function bouger(els, v, anim) { els.forEach(function (el) { if (!el) return; el.style.transition = anim ? 'transform .26s cubic-bezier(.2,.7,.2,1)' : 'none'; el.style.transform = v === null ? '' : 'translateX(' + v + 'px)'; }); }
    function actuels() { return [document.querySelector('main .look')]; }
    function creerFantome(sens) {
      var v = voisins(), url = sens < 0 ? v.d : v.g;
      if (!url) return;
      charger(url).then(function (p) {
        if (!p || mode !== 'h' || fantome) return;
        page = { url: url, p: p, sens: sens };
        var look = document.querySelector('main .look'), nouveau = p.main.querySelector('.look');
        if (!look || !nouveau) return;
        hautFantome = Math.max(look.getBoundingClientRect().top, 0);
        fantome = document.createElement('div'); fantome.className = 'fantome';
        fantome.style.top = hautFantome + 'px';
        var w = document.createElement('div'); w.className = 'wrap'; w.appendChild(nouveau.cloneNode(true));
        fantome.appendChild(w);
        document.body.appendChild(fantome);
        bouger([fantome], (sens < 0 ? W : -W) + dx, false);
      });
    }
    document.addEventListener('touchstart', function (ev) {
      if (enCours || ev.touches.length !== 1 || !document.querySelector('main .look')) { x0 = null; return; }
      x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; dx = 0; mode = null; W = innerWidth;
    }, { passive: true });
    document.addEventListener('touchmove', function (ev) {
      if (x0 === null) return;
      var mx = ev.touches[0].clientX - x0, my = ev.touches[0].clientY - y0;
      if (!mode) { if (Math.abs(mx) < 8 && Math.abs(my) < 8) return; mode = Math.abs(mx) > Math.abs(my) * 1.2 ? 'h' : 'v'; }
      if (mode !== 'h') return;
      var v = voisins(), cible = mx < 0 ? v.d : v.g;
      dx = cible ? mx : mx * .25;
      if (page && Math.sign(dx) !== Math.sign(page.sens) && dx !== 0) { if (fantome) fantome.remove(); fantome = null; page = null; }
      if (cible && !fantome) creerFantome(mx < 0 ? -1 : 1);
      bouger(actuels(), dx, false);
      if (fantome && page) bouger([fantome], (page.sens < 0 ? W : -W) + dx, false);
    }, { passive: true });
    function fin() {
      if (x0 === null) return; x0 = null;
      if (mode !== 'h') return;
      if (fantome && page && Math.abs(dx) > W * .2) {
        enCours = true;
        bouger(actuels(), page.sens < 0 ? -W : W, true);
        bouger([fantome], 0, true);
        var pp = page;
        setTimeout(function () { basculer(pp); }, 270);
      } else if (!fantome && Math.abs(dx) > W * .2 && (dx < 0 ? voisins().d : voisins().g)) {
        location.href = dx < 0 ? voisins().d : voisins().g;  // page voisine pas encore chargée : navigation classique
      } else {
        bouger(actuels(), 0, true);
        if (fantome) { var f = fantome, s = page ? page.sens : -1; bouger([f], s < 0 ? W : -W, true); setTimeout(function () { f.remove(); }, 280); }
        fantome = null; page = null;
        setTimeout(function () { bouger(actuels(), null, false); }, 280);
      }
    }
    function basculer(pp) {
      var ancien = document.querySelector('main'), neuf = pp.p.main.cloneNode(true), y = window.scrollY;
      ancien.parentNode.replaceChild(neuf, ancien);
      document.title = pp.p.titre;
      try { history.pushState({ look: pp.url }, '', pp.url); } catch (e) {}
      var nl = neuf.querySelector('.look');
      // même position à l'écran que la page qui vient d'arriver en glissant : rien ne saute
      if (hautFantome > 0 || !nl) window.scrollTo(0, y);
      else window.scrollTo(0, nl.getBoundingClientRect().top + window.scrollY);
      if (fantome) fantome.remove(); fantome = null; page = null; enCours = false;
      initPage(neuf); noterLook();
      if (!exclu() && window.goatcounter && window.goatcounter.count) try { window.goatcounter.count({ path: location.pathname }); } catch (e) {}
    }
    document.addEventListener('touchend', fin);
    document.addEventListener('touchcancel', fin);
    // bouton retour : géré par la navigation douce (navigationDouce), qui recharge la page quand elle ne sait pas faire
  }

  /* Passer d'un look à l'autre dans la pièce choisie (31/10/2026).
     Venu de l'accueil filtré sur « Noël », l'adresse garde ?piece=noel : les flèches et le glissement
     restent dans les looks de Noël, dans l'ordre de l'accueil. Sans pièce : tous les looks. */
  function pieceChoisie() { try { return new URLSearchParams(location.search).get('piece') || ''; } catch (e) { return ''; } }
  function adapterNavigation(main) {
    var look = main.querySelector('.look'), src = main.querySelector('#looks-ordre');
    if (!look || !src) return;
    var d; try { d = JSON.parse(src.textContent); } catch (e) { return; }
    var cat = pieceChoisie();
    if (!cat || !d.noms || !d.noms[cat]) return;
    var liste = d.looks.filter(function (l) { return l.cats.indexOf(cat) >= 0; });
    var id = location.pathname.split('/').pop().replace(/\.html$/, '');
    var i = -1; liste.forEach(function (l, k) { if (l.id === id) i = k; });
    if (i < 0) return;
    var q = '?piece=' + encodeURIComponent(cat), prec = liste[i - 1], suiv = liste[i + 1];
    look.dataset.prec = prec ? prec.id + '.html' + q : '';
    look.dataset.suiv = suiv ? suiv.id + '.html' + q : '';
    var nav = main.querySelector('.nav-looks');
    if (nav) nav.classList.add('avec-piece');
    if (!nav) { nav = document.createElement('nav'); nav.classList.add('avec-piece'); nav.className = 'nav-looks'; nav.setAttribute('aria-label', 'Autres looks'); var ap = main.querySelector('.note-look'); ap.parentNode.insertBefore(nav, ap); }
    nav.innerHTML = (prec ? '<a class="nav-prec" href="' + prec.id + '.html' + q + '" rel="prev">&#8249; Look n°' + prec.numero + '</a>' : '<span></span>')
      + '<span class="nav-piece">' + d.noms[cat] + ', ' + (i + 1) + ' sur ' + liste.length + '</span>'
      + (suiv ? '<a class="nav-suiv" href="' + suiv.id + '.html' + q + '" rel="next">Look n°' + suiv.numero + ' &#8250;</a>' : '<span></span>');
    var r = main.querySelector('.retour');
    if (r) { r.href = '../index.html' + q + '#les-looks'; r.textContent = 'Tous les looks ' + d.noms[cat]; }
    var astuce = main.querySelector('.astuce-glisser');
    if (astuce && !prec && !suiv) astuce.remove();
  }

  // arrivée depuis la recherche sur un article : …/look-010.html#article-3 -> l'article est choisi et montré
  function choisirArticle(main, n) {
    main.querySelectorAll('.pastille.actif, .article.actif').forEach(function (x) { x.classList.remove('actif'); });
    main.querySelectorAll('.pastille[data-n="' + n + '"], #article-' + n).forEach(function (x) { x.classList.add('actif'); });
  }
  function arriveeArticle(main) {
    var m = /^#article-(\d+)$/.exec(location.hash);
    if (!m) return;
    var p = main.querySelector('.pastille[data-n="' + m[1] + '"]'), li = main.querySelector('#article-' + m[1]);
    if (p && li && fichePossible()) setTimeout(function () { choisirArticle(main, m[1]); li.scrollIntoView({ block: 'center' }); }, 80);
    else if (p) setTimeout(function () { p.click(); }, 80);
    else if (li) setTimeout(function () { li.click(); li.scrollIntoView({ block: 'center' }); }, 80);
  }

  /* Numéros qui se touchent (test 16) : on les écarte juste assez l'un de l'autre, à partir de leur place d'origine,
     selon leur taille réelle à l'écran (recalculé quand l'écran change de taille). */
  function espacerPastilles(main) {
    var sc = main.querySelector('.scene'), ps = sc ? [].slice.call(sc.querySelectorAll('.pastille')) : [];
    if (!ps.length) return;
    function faire() {
      var W = sc.offsetWidth, H = sc.offsetHeight, t = ps[0].offsetWidth;
      if (!W || !H || !t) return;
      var pts = ps.map(function (b) {
        if (!b.dataset.x) { b.dataset.x = parseFloat(b.style.left); b.dataset.y = parseFloat(b.style.top); }
        return { x: b.dataset.x / 100 * W, y: b.dataset.y / 100 * H };
      });
      var min = t * 1.12, m = t / 2 + 3;
      for (var passe = 0; passe < 8; passe++) {
        for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) {
          var dx = pts[j].x - pts[i].x, dy = pts[j].y - pts[i].y, dd = Math.sqrt(dx * dx + dy * dy) || .01;
          if (dd < min) { var k = (min - dd) / 2 / dd; pts[i].x -= dx * k; pts[i].y -= dy * k; pts[j].x += dx * k; pts[j].y += dy * k; }
        }
        pts.forEach(function (q) { q.x = Math.max(m, Math.min(W - m, q.x)); q.y = Math.max(m, Math.min(H - m, q.y)); });
      }
      ps.forEach(function (b, i) { b.style.left = (pts[i].x / W * 100).toFixed(2) + '%'; b.style.top = (pts[i].y / H * 100).toFixed(2) + '%'; });
    }
    faire();
    var im = sc.querySelector('img'); if (im && !im.complete) im.addEventListener('load', faire, { once: true });
    if (!main._espace) { main._espace = true; var tm = null; window.addEventListener('resize', function () { if (main.isConnected) { clearTimeout(tm); tm = setTimeout(faire, 120); } }); }
  }

  /* ---------- Image au calme (21/11/2026) ----------
     Demande d'AIRKATE : voir l'image sans les numéros, sans ajouter de clic. Les numéros apparaissent à l'arrivée
     (on comprend qu'ils existent), puis se replient en petits points discrets ; l'image reste propre.
     Dès qu'on touche, survole ou fait glisser l'image, ou qu'on parcourt la liste, les numéros reviennent.
     Un point se touche directement : sa zone de toucher garde la taille du numéro. */
  function imageCalme(main) {
    var sc = main.querySelector('.scene'); if (!sc || !sc.querySelector('.pastille')) return;
    var minuteur = null, survol = false;
    function calmer(apres) { clearTimeout(minuteur); minuteur = setTimeout(function () { if (!survol && !sc.contains(document.activeElement)) sc.classList.add('calme'); }, apres); }
    function reveiller(duree) { sc.classList.remove('calme'); calmer(duree || 3200); }
    calmer(RM ? 1800 : 2600);
    sc.addEventListener('pointerdown', function () { reveiller(3600); });
    sc.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') { survol = true; reveiller(); } });
    sc.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') { survol = false; calmer(900); } });
    sc.addEventListener('focusin', function () { reveiller(); });
    sc.addEventListener('focusout', function () { calmer(1500); });
    var liste = main.querySelector('.articles');
    if (liste) ['mouseover', 'focusin', 'click'].forEach(function (t) { liste.addEventListener(t, function () { if (sc.classList.contains('calme') || t !== 'mouseover') reveiller(2600); }); });
  }

  /* ---------- Bouton « Partager » (30/11/2026, test 2026-11-30_bouton_partager) ----------
     Un site ne peut pas poser tout seul l'autocollant Lien d'Instagram (vérifié dans la documentation de Meta) :
     « Story » envoie l'IMAGE SEULE au menu de partage du téléphone (Instagram y propose « Story ») et copie l'adresse
     du look, à coller dans l'autocollant Lien. Snapchat, WhatsApp, Messages, Facebook, e-mail : le lien part tout seul.
     L'image est chargée dès l'ouverture du panneau : Safari refuse le partage si le fichier arrive après le toucher.
     Le visiteur choisit le style de l'image (articles, carte, affiche) ; son choix est retenu. */
  var PARTAGE = null;
  var TACTILE = IOS || /Android/i.test(UA) || !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function compterEvenement(chemin, titre) {
    var gc = window.goatcounter;
    if (!gc || exclu()) return;
    try {
      if (gc.filter && gc.filter()) return;
      var v = { path: chemin, title: titre, event: true }, u = gc.url && gc.url(v);
      if (u && navigator.sendBeacon) navigator.sendBeacon(u); else if (gc.count) gc.count(v);
    } catch (e) {}
  }
  function copierTexte(t) {
    try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).catch(function () { copieAncienne(t); }); return true; } } catch (e) {}
    return copieAncienne(t);
  }
  function copieAncienne(t) {
    var z = document.createElement('textarea'); z.value = t; z.setAttribute('readonly', ''); z.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(z); z.select(); z.setSelectionRange(0, t.length);
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} z.remove(); return ok;
  }
  var ICONES = {
    story: '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2.2 3.2"/><path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 8.5v7M8.5 12h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    snapchat: '<path d="M12 3.8c2.7 0 4.6 2 4.6 4.7v2.2l1.6-.5c.5-.1.9.4.6.8-.4.6-1.3.9-2 1.2.5 1.6 1.9 2.9 3.5 3.4-.5.8-1.7.9-2.6 1.1l-.4 1.2c-1-.2-2.1-.1-3.1.6-.8.5-1.4.8-2.2.8s-1.4-.3-2.2-.8c-1-.7-2.1-.8-3.1-.6l-.4-1.2c-.9-.2-2.1-.3-2.6-1.1 1.6-.5 3-1.8 3.5-3.4-.7-.3-1.6-.6-2-1.2-.3-.4.1-.9.6-.8l1.6.5V8.5c0-2.7 1.9-4.7 4.6-4.7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    whatsapp: '<path d="M4.5 19.5l1.1-3.6A8 8 0 1 1 8.6 19l-4.1.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.3 8.6c.3 2.6 2.4 4.9 5.1 5.4l.9-1.2 1.7.8-.3 1.3c-3.6.4-7.7-3.3-8.3-6.9l1.2-.5.9 1.6z" fill="currentColor"/>',
    envoyer: '<path d="M4 6.5h16v10H9l-5 3.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="8.5" cy="11.5" r="1" fill="currentColor"/><circle cx="12" cy="11.5" r="1" fill="currentColor"/><circle cx="15.5" cy="11.5" r="1" fill="currentColor"/>',
    facebook: '<path d="M13.5 20.5v-7h2.4l.4-2.8h-2.8V9c0-.8.3-1.4 1.4-1.4h1.5V5.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.6 1.3-3.6 3.7v2h-2.4v2.8h2.4v7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    email: '<rect x="3.5" y="5.5" width="17" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    copier: '<path d="M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    image: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' + ICONES[n] + '</svg>'; }
  function panneauPartage() {
    if (PARTAGE) return PARTAGE;
    var fond = document.createElement('div'); fond.className = 'partage-fond'; fond.hidden = true;
    var d = document.createElement('div'); d.className = 'partage'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'partage-titre');
    d.innerHTML = '<div class="partage-poignee" aria-hidden="true"></div>'
      + '<div class="partage-tete"><div><h2 id="partage-titre">Partager ce look</h2><p class="partage-look"></p></div>'
      + '<button type="button" class="partage-fermer" aria-label="Fermer"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>'
      + '<p class="tel partage-etiquette" id="partage-choix">Image de la story</p>'
      + '<div class="tel partage-styles" role="radiogroup" aria-labelledby="partage-choix"></div>'
      + '<button type="button" class="tel partage-story">' + ic('story') + '<span><b>Partager en story</b><small>Instagram, TikTok, Snapchat… · lien copié</small></span></button>'
      + '<div class="partage-canaux">'
      + '<a class="tel partage-canal" data-canal="snapchat" target="_blank" rel="noopener">' + ic('snapchat') + '<span>Snapchat</span></a>'
      + '<a class="partage-canal" data-canal="whatsapp" target="_blank" rel="noopener">' + ic('whatsapp') + '<span>WhatsApp</span></a>'
      + '<button type="button" class="partage-canal" data-canal="envoyer">' + ic('envoyer') + '<span>Envoyer</span></button>'
      + '<a class="partage-canal" data-canal="facebook" target="_blank" rel="noopener">' + ic('facebook') + '<span>Facebook</span></a>'
      + '<a class="partage-canal" data-canal="email">' + ic('email') + '<span>E-mail</span></a>'
      + '<button type="button" class="partage-canal" data-canal="copier">' + ic('copier') + '<span>Copier le lien</span></button>'
      + '<button type="button" class="tel partage-canal" data-canal="image">' + ic('image') + '<span>Enregistrer l’image</span></button>'
      + '</div>'
      + '<p class="tel partage-astuce">Application absente ? Touchez <b>Plus</b>.<br>Pour le lien : autocollant <b>Lien</b>, puis <b>Coller</b>.</p>';
    var toast = document.createElement('div'); toast.className = 'partage-toast'; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(fond); document.body.appendChild(d); document.body.appendChild(toast);
    var P = { d: d, fond: fond, toast: toast, data: null, style: '', fichiers: {}, opener: null, minuteur: 0 };
    function montrer(t, ms) {
      toast.textContent = t; toast.classList.add('visible'); clearTimeout(P.minuteur);
      P.minuteur = setTimeout(function () { toast.classList.remove('visible'); }, ms || 3200);
    }
    function srcStyle(s) { return '../assets/img/stories/' + P.data.id + '-' + s + '.jpg'; }
    function nomFichier() { return 'lateliermaison-look-' + P.data.num + '-' + P.style + '.jpg'; }
    function precharger(s) {
      var cle = P.data.id + '-' + s;
      if (P.fichiers[cle]) return P.fichiers[cle];
      P.fichiers[cle] = fetch(srcStyle(s)).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
        .then(function (b) { var f = null; try { f = new File([b], 'lateliermaison-look-' + P.data.num + '-' + s + '.jpg', { type: 'image/jpeg' }); } catch (e) {} return { blob: b, file: f }; })
        .catch(function () { delete P.fichiers[cle]; return null; });
      return P.fichiers[cle];
    }
    function pret() {
      var bouton = d.querySelector('.partage-story');
      bouton.classList.add('charge'); bouton.setAttribute('aria-busy', 'true');
      precharger(P.style).then(function (x) { P.pret = x; bouton.classList.remove('charge'); bouton.removeAttribute('aria-busy'); });
    }
    function choisirStyle(s) {
      P.style = s; P.pret = null; try { localStorage.setItem('am_style_story', s); } catch (e) {}
      d.querySelectorAll('.partage-style').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.style === s ? 'true' : 'false'); b.tabIndex = b.dataset.style === s ? 0 : -1; });
      pret();
    }
    function telecharger(x) {
      if (!x) return;
      var u = URL.createObjectURL(x.blob), a = document.createElement('a');
      a.href = u; a.download = nomFichier(); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    }
    function compter(canal) { compterEvenement('partage/' + P.data.id + '/' + canal, 'Partage · ' + P.data.titre + ' · ' + canal); }
    function fermer() {
      d.classList.remove('ouvert'); fond.classList.remove('ouvert');
      setTimeout(function () { d.hidden = true; fond.hidden = true; }, RM ? 0 : 260);
      document.documentElement.classList.remove('partage-actif');
      if (P.opener) try { P.opener.focus({ preventScroll: true }); } catch (e) {}
    }
    P.ouvrir = function (btn) {
      var ds = btn.dataset;
      P.data = { id: ds.partage, url: ds.url, titre: ds.titre, num: ds.num, nb: ds.nb };
      P.opener = btn;
      d.querySelector('.partage-look').textContent = 'Look n°' + ds.num + ' · ' + ds.titre;
      var styles = (ds.styles || 'articles:Articles').split(',').map(function (x) { var k = x.split(':'); return { s: k[0], n: k[1] || k[0] }; });
      var g = d.querySelector('.partage-styles');
      g.innerHTML = styles.map(function (x) {
        return '<button type="button" role="radio" class="partage-style" data-style="' + x.s + '" aria-label="Image ' + x.n + '"><img src="' + srcStyle(x.s) + '" alt="" width="108" height="192" decoding="async"><span>' + x.n + '</span></button>';
      }).join('');
      g.querySelectorAll('.partage-style').forEach(function (b) { b.addEventListener('click', function () { choisirStyle(b.dataset.style); }); });
      // Sur ordinateur, pas de story : seulement le lien (copier, Messages/AirDrop, WhatsApp, Facebook, e-mail) ; rien n'est préchargé
      d.classList.toggle('ordinateur', !TACTILE);
      if (TACTILE) {
        var garde = ''; try { garde = localStorage.getItem('am_style_story') || ''; } catch (e) {}
        choisirStyle(styles.some(function (x) { return x.s === garde; }) ? garde : styles[0].s);
      }
      var url = P.data.url, texte = 'Look n°' + P.data.num + ' · ' + P.data.titre + ' : les ' + P.data.nb + ' articles pour le recréer';
      d.querySelector('[data-canal="snapchat"]').href = 'https://www.snapchat.com/share?link=' + encodeURIComponent(url);
      d.querySelector('[data-canal="whatsapp"]').href = 'https://wa.me/?text=' + encodeURIComponent(texte + ' ' + url);
      d.querySelector('[data-canal="facebook"]').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
      d.querySelector('[data-canal="email"]').href = 'mailto:?subject=' + encodeURIComponent(texte) + '&body=' + encodeURIComponent(texte + '\n\n' + url);
      d.querySelector('[data-canal="envoyer"]').hidden = !navigator.share;
      d.querySelector('[data-canal="email"]').hidden = TACTILE && !!navigator.share;
      fond.hidden = false; d.hidden = false;
      document.documentElement.classList.add('partage-actif');
      requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add('ouvert'); fond.classList.add('ouvert'); }); });
      setTimeout(function () { var c = d.querySelector(TACTILE ? '.partage-style[aria-checked="true"]' : '[data-canal="copier"]'); if (c) c.focus({ preventScroll: true }); }, RM ? 0 : 120);
      compter('ouverture');
    };
    d.querySelector('.partage-fermer').addEventListener('click', fermer);
    fond.addEventListener('click', fermer);
    document.addEventListener('keydown', function (ev) {
      if (d.hidden) return;
      if (ev.key === 'Escape') { ev.preventDefault(); fermer(); return; }
      if ((ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && ev.target.classList && ev.target.classList.contains('partage-style')) {
        var bs = [].slice.call(d.querySelectorAll('.partage-style')), i = bs.indexOf(ev.target) + (ev.key === 'ArrowRight' ? 1 : -1);
        var b = bs[(i + bs.length) % bs.length]; b.click(); b.focus(); ev.preventDefault();
      }
      if (ev.key === 'Tab') {  // le focus reste dans le panneau
        var f = [].slice.call(d.querySelectorAll('button:not([hidden]):not([tabindex="-1"]),a[href]:not([hidden])')).filter(function (x) { return x.offsetParent; });
        if (!f.length) return;
        if (ev.shiftKey && document.activeElement === f[0]) { f[f.length - 1].focus(); ev.preventDefault(); }
        else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); ev.preventDefault(); }
      }
    });
    // glisser vers le bas pour fermer (téléphone)
    var y0 = null;
    d.addEventListener('touchstart', function (ev) { y0 = d.scrollTop <= 0 ? ev.touches[0].clientY : null; }, { passive: true });
    d.addEventListener('touchmove', function (ev) { if (y0 === null) return; var dy = ev.touches[0].clientY - y0; if (dy > 0) d.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    d.addEventListener('touchend', function (ev) {
      if (y0 === null) return; var dy = (ev.changedTouches[0].clientY - y0); d.style.transform = ''; y0 = null;
      if (dy > 90) fermer();
    });
    d.querySelector('.partage-story').addEventListener('click', function () {
      var x = P.pret, url = P.data.url;
      if (!x) { montrer('Un instant, l’image se prépare…'); return; }
      copierTexte(url);
      var f = x.file;
      if (f && navigator.canShare && navigator.share && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f] }).then(function () {
          montrer('Lien copié : autocollant « Lien », puis « Coller ».', 7000);
        }).catch(function (err) { if (!err || err.name !== 'AbortError') { telecharger(x); montrer('Image enregistrée et lien copié.', 5000); } });
        montrer('Lien copié : autocollant « Lien », puis « Coller ».', 9000);
      } else {
        telecharger(x);
        montrer('Image enregistrée et lien copié : publiez-la en story, puis ajoutez l’autocollant « Lien ».', 7000);
      }
      compter('story-' + P.style);
    });
    d.querySelectorAll('.partage-canal').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        var c = b.dataset.canal;
        if (c === 'copier') { copierTexte(P.data.url); montrer('Lien copié'); }
        else if (c === 'image') { if (P.pret) { telecharger(P.pret); montrer('Image enregistrée'); } else montrer('Un instant, l’image se prépare…'); }
        else if (c === 'envoyer') {
          ev.preventDefault();
          navigator.share({ title: P.data.titre, text: 'Look n°' + P.data.num + ' · ' + P.data.titre, url: P.data.url }).catch(function () {});
        }
        compter(c);
      });
    });
    PARTAGE = P; return P;
  }
  function partage(main) {
    main.querySelectorAll('[data-partage]').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); panneauPartage().ouvrir(b); });
    });
  }

  /* ---------- Fiche de l'article sur l'image (24/12/2026, « façon Apple ») ----------
     Téléphone et tablette en portrait : toucher un numéro ouvre une fiche en bas de l'écran, l'image reste visible et
     s'approche doucement de l'article. On passe d'un article à l'autre en glissant la fiche (ou avec les flèches), on la
     ferme en la tirant vers le bas, avec la croix ou Échap. Les autres numéros restent touchables.
     Ordinateur, tablette et téléphone en paysage : rien ne change (l'image est déjà à côté de la liste). */
  var FICHE = null;
  function ficheOuverte() { return !!(FICHE && FICHE.ouverte); }
  function fichePossible() {
    return exp('fiche') && !!window.matchMedia && matchMedia('(max-width: 899px)').matches
      && !matchMedia('(orientation: landscape) and (max-height: 520px) and (min-width: 560px)').matches;
  }
  function creerFiche() {
    var el = document.createElement('section');
    el.className = 'fiche'; el.hidden = true; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Article du look');
    var CH = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="', FIN = '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    el.innerHTML = '<div class="fiche-poignee" aria-hidden="true"></div><div class="fiche-haut"><p class="fiche-compte"></p>'
      + '<button type="button" class="fiche-rond" data-pas="-1" aria-label="Article précédent">' + CH + 'M14.5 6 8.5 12l6 6' + FIN + '</button>'
      + '<button type="button" class="fiche-rond" data-pas="1" aria-label="Article suivant">' + CH + 'M9.5 6l6 6-6 6' + FIN + '</button>'
      + '<button type="button" class="fiche-rond fiche-fermer" aria-label="Fermer la fiche">' + CH + 'M7 7l10 10M17 7 7 17' + FIN + '</button></div>'
      + '<div class="fiche-corps" aria-live="polite"></div>';
    document.body.appendChild(el);
    var tout = document.createElement('button'); tout.type = 'button'; tout.className = 'fiche-tout'; tout.hidden = true;
    tout.innerHTML = CH + 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5' + FIN + '<span>Voir toute l\u2019image</span>';
    tout.addEventListener('click', function () { fermerFiche(true); }); document.body.appendChild(tout);
    document.addEventListener('click', function (ev) {
      if (f.ouverte && ev.target.closest && ev.target.closest('.scene') && !ev.target.closest('button, a')) fermerFiche(true);
    });
    var f = FICHE = { tout: tout, el: el, corps: el.querySelector('.fiche-corps'), compte: el.querySelector('.fiche-compte'), ouverte: false, n: 0, main: null, choisir: null, obs: null };
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.pas) allerFiche(+b.dataset.pas); else if (b.classList.contains('fiche-fermer')) fermerFiche(true);
      else if (b.classList.contains('fiche-suite')) { var d = f.corps.querySelector('.fiche-detail'); d.classList.add('entier'); b.remove(); placerDecor(); }
    });
    document.addEventListener('keydown', function (ev) {
      if (!f.ouverte || document.documentElement.classList.contains('menu-actif') || document.documentElement.classList.contains('partage-actif')) return;
      if (ev.key === 'Escape') fermerFiche(true);
      else if (ev.key === 'ArrowRight' && el.contains(document.activeElement)) { ev.preventDefault(); allerFiche(1); }
      else if (ev.key === 'ArrowLeft' && el.contains(document.activeElement)) { ev.preventDefault(); allerFiche(-1); }
    });
    // gestes : la fiche suit le doigt ; le glissement ne change pas de look (écouteurs de la page arrêtés ici)
    var g = null;
    el.addEventListener('touchstart', function (ev) { ev.stopPropagation(); if (ev.touches.length !== 1) { g = null; return; } var t = ev.touches[0]; g = { x: t.clientX, y: t.clientY, t: Date.now(), dx: 0, dy: 0, m: null }; }, { passive: true });
    el.addEventListener('touchmove', function (ev) {
      ev.stopPropagation(); if (!g) return;
      var t = ev.touches[0]; g.dx = t.clientX - g.x; g.dy = t.clientY - g.y;
      if (!g.m) { if (Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8) return; g.m = Math.abs(g.dx) > Math.abs(g.dy) ? 'h' : 'v'; el.classList.add('tire'); }
      if (ev.cancelable) ev.preventDefault();
      if (g.m === 'v') el.style.transform = 'translateY(' + (g.dy > 0 ? g.dy : g.dy * .12) + 'px)';
      else { f.corps.style.transform = 'translateX(' + g.dx * .9 + 'px)'; f.corps.style.opacity = String(Math.max(.25, 1 - Math.abs(g.dx) / 260)); }
    }, { passive: false });
    function lacher(ev) {
      ev.stopPropagation(); if (!g) return;
      var h = g; g = null; el.classList.remove('tire');
      if (!h.m) return;
      var ms = Math.max(1, Date.now() - h.t);
      if (h.m === 'v') { el.style.transform = ''; if (h.dy > 90 || (h.dy > 24 && h.dy / ms > .3)) fermerFiche(true); return; }
      if (Math.abs(h.dx) > 60 || (Math.abs(h.dx) > 20 && Math.abs(h.dx) / ms > .45)) allerFiche(h.dx < 0 ? 1 : -1);
      else { f.corps.style.transform = ''; f.corps.style.opacity = ''; }
    }
    el.addEventListener('touchend', lacher); el.addEventListener('touchcancel', lacher);
    addEventListener('resize', function () { if (!f.ouverte) return; if (fichePossible()) placerDecor(); else fermerFiche(false); });
    return f;
  }
  function remplirFiche(sens) {
    var f = FICHE, li = f.main.querySelector('#article-' + f.n), nb = f.main.querySelectorAll('.article').length;
    if (!li) return;
    f.compte.textContent = 'Article ' + f.n + ' sur ' + nb;
    var im = li.querySelector('.apercu img'), fig = li.querySelector('.apercu'), bas = li.querySelector('.article-bas').cloneNode(true), proche = bas.querySelector('.etiquette-proche');
    var c = document.createElement('div'); c.className = 'fiche-article';
    c.innerHTML = '<div class="fiche-tete">' + (im ? '<div class="fiche-image"><img alt=""></div>' : '') + '<div class="fiche-titres"><h2></h2></div></div><p class="fiche-detail"></p>';
    if (im) { var i2 = c.querySelector('img'); i2.src = im.src; i2.alt = im.alt; if (fig.style.background) c.querySelector('.fiche-image').style.background = fig.style.background; }
    c.querySelector('h2').textContent = li.querySelector('h2').textContent;
    c.querySelector('.fiche-detail').textContent = li.querySelector('.article-txt p').textContent;
    if (proche) c.querySelector('.fiche-titres').appendChild(proche);
    bas.className = 'fiche-actions';
    [].forEach.call(bas.querySelectorAll('.note-amazon'), function (x) { x.remove(); });
    [].forEach.call(bas.querySelectorAll('[data-pret]'), function (x) { x.removeAttribute('data-pret'); });  // les liens copiés sont préparés à nouveau (appli Pinterest)
    c.appendChild(bas);
    f.corps.style.transform = ''; f.corps.style.opacity = '';
    f.corps.replaceChildren(c); liensAmazon(c); majCoeurs();
    var d = c.querySelector('.fiche-detail');
    if (d.scrollHeight > d.clientHeight + 4) { var s = document.createElement('button'); s.type = 'button'; s.className = 'fiche-suite'; s.textContent = 'Lire la suite'; d.after(s); }
    if (sens && c.animate) c.animate(RM ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateX(' + sens * 36 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.23, 1, .32, 1)' });
  }
  function placerDecor() {  // l'article touché vient au milieu de la partie visible de l'image, au-dessus de la fiche
    var f = FICHE, sc = f.main.querySelector('.scene'), d = sc && sc.querySelector('.decor'), p = sc && sc.querySelector('.pastille[data-n="' + f.n + '"]');
    if (!d) return;
    var W = sc.offsetWidth, H = sc.offsetHeight, z = exp('zoom') && !RM ? 1.35 : 1;
    var x = (p ? parseFloat(p.style.left) : 50) / 100 * W, y = (p ? parseFloat(p.style.top) : 50) / 100 * H;
    function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }
    var tx = borne(W / 2 - x * z, W - W * z, 0), ty = borne(H / 2 - y * z, H - H * z, 0);
    d.style.transform = z > 1 ? 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + z + ')' : '';
    f.tout.style.bottom = f.el.offsetHeight + 12 + 'px';
    var libre = innerHeight - f.el.offsetHeight, haut = sc.getBoundingClientRect().top + scrollY;
    // l'image reste au maximum à l'écran ; on ne descend que si l'article serait caché par la fiche
    var but = Math.max(0, Math.min(haut - 12, haut + H - libre + 12), Math.min(haut + H - libre + 12, haut + ty + y * z - libre * .62));
    but = Math.max(but, haut + ty + y * z - libre + 92);  // petit écran : le numéro choisi reste au-dessus du bouton « Voir toute l'image »
    if (Math.abs(but - scrollY) > 6) scrollTo({ top: but, behavior: RM ? 'auto' : 'smooth' });
  }
  function ouvrirFiche(main, n, choisir) {
    var f = FICHE || creerFiche(), deja = f.ouverte, avant = f.n;
    f.main = main; f.n = n; f.choisir = choisir;
    f.el.hidden = false; f.tout.hidden = false; f.el.style.transform = '';
    remplirFiche(deja ? (n === avant ? 0 : n > avant ? 1 : -1) : 0);
    if (!deja) {
      f.ouverte = true; void f.el.offsetWidth; f.el.classList.add('ouverte'); document.documentElement.classList.add('fiche-active');
      f.el.focus({ preventScroll: true });
      // on quitte l'image en faisant défiler la page : la fiche se range toute seule
      if (window.IntersectionObserver) { f.obs = new IntersectionObserver(function (es) { if (!es[es.length - 1].isIntersecting) fermerFiche(false); }, { threshold: .12 }); f.obs.observe(main.querySelector('.scene')); }
    }
    placerDecor();
  }
  function allerFiche(pas) {
    var f = FICHE, nb = f.main.querySelectorAll('.article').length;
    f.n = ((f.n - 1 + pas + nb) % nb) + 1;
    if (f.choisir) f.choisir(f.n);
    remplirFiche(pas); placerDecor();
  }
  function montrerImage(main) {  // l'image entière revient au milieu de l'écran, sous le bandeau
    var sc = main && main.querySelector('.scene'), e = document.querySelector('.entete'); if (!sc) return;
    var h = e ? e.offsetHeight : 0, haut = sc.getBoundingClientRect().top + scrollY, but = Math.max(0, haut - h - Math.max(10, (innerHeight - h - sc.offsetHeight) / 2));
    if (Math.abs(but - scrollY) > 6) scrollTo({ top: but, behavior: RM ? 'auto' : 'smooth' });
  }
  function fermerFiche(rendreFocus) {
    var f = FICHE; if (!f || !f.ouverte) return;
    f.ouverte = false; if (f.obs) f.obs.disconnect();
    f.el.classList.remove('ouverte'); f.el.style.transform = ''; document.documentElement.classList.remove('fiche-active');
    var d = f.main && f.main.querySelector('.decor'); if (d) d.style.transform = '';
    var p = f.main && f.main.querySelector('.pastille[data-n="' + f.n + '"]');
    if (rendreFocus && p && p.isConnected) p.focus({ preventScroll: true });
    if (rendreFocus) montrerImage(f.main);
    setTimeout(function () { if (!f.ouverte) { f.el.hidden = true; f.tout.hidden = true; } }, 360);
  }

  /* ---------- Mes envies (24/12/2026) ----------
     Looks et articles gardés d'un cœur. La liste reste sur l'appareil (localStorage « am_envies »), rien n'est envoyé.
     Elle ne contient que des numéros (« look-016 », « look-016/3 ») : noms, images et liens viennent d'envies.json, toujours à jour. */
  function lireEnvies() { try { var v = JSON.parse(localStorage.getItem('am_envies') || '[]'); return Array.isArray(v) ? v.filter(function (x) { return /^look-\d{3}(\/\d+)?$/.test(x); }) : []; } catch (e) { return []; } }
  function ecrireEnvies(l) { try { localStorage.setItem('am_envies', JSON.stringify(l.slice(0, 300))); return true; } catch (e) { return false; } }
  function majCoeurs() {
    var l = lireEnvies();
    document.querySelectorAll('[data-envie]').forEach(function (b) {
      var oui = l.indexOf(b.dataset.envie) >= 0, s = b.querySelector('span');
      b.setAttribute('aria-pressed', oui ? 'true' : 'false');
      if (s) s.textContent = oui ? 'Dans mes envies' : 'Garder ce look';
    });
    document.querySelectorAll('[data-envies-nb]').forEach(function (n) { n.hidden = !l.length; n.textContent = l.length; });
    var m = document.querySelector('.menu-bouton'); if (m) m.classList.toggle('a-des-envies', l.length > 0);
    var h = document.querySelector('.envies-entete'); if (h) h.setAttribute('aria-label', 'Mes envies' + (l.length ? ' (' + l.length + ')' : ''));
  }
  var toastEnvies = null, toastMinuteur = null;
  function direEnvies(texte, action, faire) {
    if (!toastEnvies) { toastEnvies = document.createElement('div'); toastEnvies.className = 'toast-envies'; toastEnvies.setAttribute('role', 'status'); document.body.appendChild(toastEnvies); }
    toastEnvies.textContent = texte;
    if (action) {
      var b = document.createElement(typeof faire === 'string' ? 'a' : 'button'); b.textContent = action;
      if (typeof faire === 'string') b.href = faire; else { b.type = 'button'; b.addEventListener('click', function () { faire(); toastEnvies.classList.remove('visible'); }); }
      toastEnvies.appendChild(b);
    }
    void toastEnvies.offsetWidth; toastEnvies.classList.add('visible');
    clearTimeout(toastMinuteur); toastMinuteur = setTimeout(function () { toastEnvies.classList.remove('visible'); }, 4200);
  }
  function envies() {
    if (!exp('envies')) return;
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-envie]'); if (!b) return;
      ev.preventDefault();
      var l = lireEnvies(), k = b.dataset.envie, i = l.indexOf(k);
      if (i >= 0) l.splice(i, 1); else l.unshift(k);
      if (!ecrireEnvies(l)) { direEnvies('Votre navigateur ne permet pas de garder une liste.'); return; }
      majCoeurs();
      var svg = b.querySelector('.coeur');
      if (i < 0 && !RM && svg && svg.animate) svg.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.22)', offset: .45 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3, 0, .2, 1)' });
      if (document.getElementById('envies')) { dessinerEnvies(); if (i >= 0) direEnvies('Retiré de vos envies.', 'Annuler', function () { ecrireEnvies([k].concat(lireEnvies())); majCoeurs(); dessinerEnvies(); }); }
      else if (i < 0) direEnvies('Ajouté à vos envies.', 'Voir', new URL(RACINE + 'mes-envies.html', location.href).href);
    });
    addEventListener('storage', function (ev) { if (ev.key === 'am_envies') { majCoeurs(); dessinerEnvies(); } });
    addEventListener('pageshow', function (ev) { if (ev.persisted) { majCoeurs(); dessinerEnvies(); } });
    majCoeurs(); dessinerEnvies();
  }
  var DONNEES_ENVIES = null;
  function codeEnvies(l) { return l.map(function (k) { return k.slice(5).replace('/', '-'); }).join('.'); }  // look-016/3 -> 016-3
  function listeRecue() {
    var m = /^#liste=([\d.-]+)$/.exec(location.hash); if (!m) return null;
    return m[1].split('.').filter(function (x) { return /^\d{3}(-\d+)?$/.test(x); }).map(function (x) { return 'look-' + x.replace('-', '/'); });
  }
  function confirmerEffacer(nl, na, oui) {
    var q = 'Voulez-vous vraiment effacer toute votre liste ?', quoi = [];
    if (nl) quoi.push(nl + (nl > 1 ? ' looks' : ' look')); if (na) quoi.push(na + (na > 1 ? ' articles' : ' article'));
    var d = document.createElement('dialog');
    if (!d.showModal) { if (confirm(q)) oui(); return; }
    d.className = 'question'; d.setAttribute('aria-labelledby', 'question-titre'); d.setAttribute('aria-describedby', 'question-texte');
    d.innerHTML = '<h2 id="question-titre">' + q + '</h2><p id="question-texte">' + quoi.join(' et ') + (nl + na > 1 ? ' vont disparaître' : ' va disparaître') + ' de vos envies.</p>'
      + '<div class="question-choix"><button type="button" class="question-non">Garder ma liste</button><button type="button" class="question-oui">Oui, tout effacer</button></div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (ev) {
      if (ev.target === d || ev.target.closest('.question-non')) d.close();
      else if (ev.target.closest('.question-oui')) { d.close(); oui(); }
    });
    d.tabIndex = -1; d.showModal(); d.focus();  // pas de cadre doré sur un bouton au toucher ; Tab va au premier bouton
  }
  function dessinerEnvies() {
    var page = document.getElementById('envies'); if (!page) return;
    var boite = page.querySelector('.envies-contenu'), intro = page.querySelector('.envies-intro');
    if (!DONNEES_ENVIES) DONNEES_ENVIES = fetch(RACINE + 'envies.json').then(function (r) { if (!r.ok) throw 0; return r.json(); });
    DONNEES_ENVIES.then(function (D) {
      var recue = listeRecue(), l = (recue || lireEnvies()).filter(function (k) { var p = k.split('/'); return D[p[0]] && (!p[1] || D[p[0]].articles[p[1] - 1]); });
      var looks = l.filter(function (k) { return k.indexOf('/') < 0; }), arts = l.filter(function (k) { return k.indexOf('/') > 0; }), h = '';
      var E = echapper, COEUR = '<svg class="coeur" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
      function coeur(k, nom, cl) { return '<button type="button" class="' + cl + '" data-envie="' + k + '" aria-pressed="false" aria-label="Garder dans mes envies : ' + E(nom) + '">' + COEUR + '</button>'; }
      page.querySelector('h1').textContent = recue ? 'Votre liste d\u2019envies' : 'Mes envies';
      intro.textContent = recue ? 'Ajoutez-la à vos envies pour la garder sur cet appareil.' : 'Vos looks et articles préférés, gardés sur cet appareil.';
      if (!l.length) {
        intro.hidden = true;
        h = '<div class="envies-vide">' + COEUR + '<p>Touchez le cœur d\u2019un look ou d\u2019un article : il vous attendra ici.</p><a class="bouton" href="index.html#les-looks">Choisir un look</a></div>';
      } else {
        intro.hidden = false;
        h = '<p class="envies-actions">' + (recue ? '<button type="button" class="bouton" data-garder-liste>Ajouter à mes envies</button>'
          : '<button type="button" class="bouton" data-envoyer-liste>Envoyer ma liste</button><button type="button" class="envies-effacer" data-effacer-liste>Tout effacer</button>') + '</p>';
        if (looks.length) h += '<h2>' + looks.length + (looks.length > 1 ? ' looks' : ' look') + '</h2><div class="grille">' + looks.map(function (k) {
          var x = D[k]; return '<div class="envies-look"><a class="carte" href="looks/' + k + '.html"><figure><img src="' + E(x.img) + '" alt="' + E(x.alt) + '" width="540" height="810" loading="lazy"></figure><h3>' + E(x.titre) + '</h3><p>' + x.articles.length + ' articles</p></a><div class="envies-coin">' + coeur(k, x.titre, 'coeur-rond') + '</div></div>';
        }).join('') + '</div>';
        if (arts.length) h += '<h2>' + arts.length + (arts.length > 1 ? ' articles' : ' article') + '</h2><ul class="envies-articles">' + arts.map(function (k) {
          var p = k.split('/'), x = D[p[0]], a = x.articles[p[1] - 1], n2 = ('0' + p[1]).slice(-2);
          return '<li>' + (a.img ? '<img src="assets/img/apercus/' + p[0] + '-' + n2 + '.jpg" alt="" loading="lazy">' : '<span></span>') + '<div><h3>' + E(a.nom) + '</h3><p><a href="looks/' + p[0] + '.html#article-' + p[1] + '">' + E(x.titre) + '</a>' + (a.proche ? '<br><em>Article proche de celui de l\u2019image</em>' : '') + '</p><div class="envies-liens">'
            + a.liens.map(function (y, i) { return '<a class="bouton" href="' + E(y[1]) + '" rel="sponsored nofollow noopener" target="_blank" data-gc="amazon/' + p[0] + '/' + n2 + (a.multi ? '-' + (i + 1) : '') + '" data-gc-titre="' + E(x.titre + ' · n°' + p[1] + ' ' + a.nom + (a.multi ? ' (' + y[0] + ')' : '')) + '">' + E(y[0]) + '</a>'; }).join('')
            + '</div></div>' + coeur(k, a.nom, 'coeur-article') + '</li>';
        }).join('') + '</ul>';
      }
      if (l.length && !recue) h += '<section class="envies-garder"><h2>Retrouver ma liste plus tard</h2><p>Elle reste sur cet appareil, sans compte. Pour l\u2019avoir partout, gardez votre lien\u00a0: il contient toute la liste du moment.</p><p class="envies-actions"><a class="bouton" data-mail-liste href="#">Me l\u2019envoyer par e-mail</a><button type="button" class="envies-effacer" data-copier-liste>Copier mon lien</button></p></section>';
      boite.innerHTML = h; majCoeurs(); liensAmazon(boite);
      var lien = location.href.split('#')[0].split('?')[0] + '#liste=' + codeEnvies(l), mail = boite.querySelector('[data-mail-liste]'), cop = boite.querySelector('[data-copier-liste]');
      if (mail) mail.href = 'mailto:?subject=' + encodeURIComponent('Mes envies déco, L\u2019Atelier Maison') + '&body=' + encodeURIComponent('Ma liste d\u2019envies :\n' + lien + '\n\nOuvrez ce lien puis touchez « Ajouter à mes envies ».');
      function copierLien() { direEnvies(copierTexte(lien) === false ? 'Copie impossible sur ce navigateur.' : 'Lien de votre liste copié.'); }
      if (cop) cop.addEventListener('click', copierLien);
      var env = boite.querySelector('[data-envoyer-liste]'), eff = boite.querySelector('[data-effacer-liste]'), gar = boite.querySelector('[data-garder-liste]');
      if (env) env.addEventListener('click', function () {
        if (TACTILE && navigator.share) navigator.share({ title: 'Mes envies déco', url: lien }).catch(function () {});
        else copierLien();
      });
      if (eff) eff.addEventListener('click', function () {
        confirmerEffacer(looks.length, arts.length, function () { var av = lireEnvies(); ecrireEnvies([]); majCoeurs(); dessinerEnvies(); direEnvies('Liste effacée.', 'Annuler', function () { ecrireEnvies(av); majCoeurs(); dessinerEnvies(); }); });
      });
      if (gar) gar.addEventListener('click', function () { var a = lireEnvies(); ecrireEnvies(a.concat(l.filter(function (k) { return a.indexOf(k) < 0; }))); history.replaceState(null, '', location.pathname); majCoeurs(); dessinerEnvies(); direEnvies('Liste ajoutée à vos envies.'); });
    }).catch(function () { DONNEES_ENVIES = null; boite.innerHTML = '<p>La liste ne s\u2019est pas chargée. Vérifiez votre connexion, puis rechargez la page.</p>'; });
  }

  function initPage(main) {
    fermerFiche(false); if (exp('envies')) majCoeurs();
    partage(main); adapterNavigation(main); pastilles(main); apercus(main); espacerPastilles(main); imageCalme(main); fleche(main); liensAmazon(main); arriveeAmazon(main); arriveeArticle(main); prechargerVoisins();
    // « Tous les looks » : l'accueil se placera sur la carte de ce look (10/11/2026)
    var r = main.querySelector('.retour');
    if (r) r.addEventListener('click', function () {
      try {
        sessionStorage.setItem('am_revenir', location.pathname.split('/').pop().replace(/\.html$/, ''));
        r.href = r.href.replace('#les-looks', '');  // l'accueil se place lui-même sur la carte (sans saut vers #les-looks)
      } catch (e) {}
    });
    // test 12 (10/11/2026) : l'image du look ne « vole » que vers un autre look ou vers sa carte (« Tous les looks »).
    // Vers le logo, le menu, etc., elle reste dans la page qui s'efface : plus d'image fantôme par-dessus l'accueil.
    var sc = main.querySelector('.scene');
    if (sc) {
      window.addEventListener('pageswap', function (ev) {
        if (!ev.viewTransition) return;
        var dest = ev.activation && ev.activation.entry ? ev.activation.entry.url || '' : '', garder = /\/looks\/[^\/?#]+\.html/.test(dest);
        try { if (sessionStorage.getItem('am_revenir')) garder = true; } catch (e) {}
        if (!garder) sc.style.viewTransitionName = 'none';
      });
      window.addEventListener('pageshow', function () { sc.style.viewTransitionName = ''; });
    }
  }


  /* Accueil : filtres par pièce et tri (31/10/2026). Adresse : index.html?piece=salon&tri=anciens */
  var appliquerFiltre = null, filtrerRecherche = null;

  /* Barre des pièces sur une seule ligne (05/11/2026) : fondu sur les bords et flèches (ordinateur) quand ça déborde ;
     la loupe de la barre apparaît quand le champ de recherche du haut n'est plus visible. */
  function rail() {
    var r = document.querySelector('.filtres-rail'); if (!r) return;
    var l = r.querySelector('.filtres-liste'), g = r.querySelector('.filtres-fleche.gauche'), d = r.querySelector('.filtres-fleche.droite');
    function maj() {
      var max = l.scrollWidth - l.clientWidth, x = l.scrollLeft;
      var bg = max > 2 && x > 2, bd = max > 2 && x < max - 2;
      r.classList.toggle('deborde-g', bg); r.classList.toggle('deborde-d', bd);
      if (g) g.hidden = !bg; if (d) d.hidden = !bd;
    }
    function pousser(s) { l.scrollBy({ left: s * Math.max(160, l.clientWidth * .6), behavior: RM ? 'auto' : 'smooth' }); }
    if (g) g.addEventListener('click', function () { pousser(-1); });
    if (d) d.addEventListener('click', function () { pousser(1); });
    l.addEventListener('scroll', maj, { passive: true }); addEventListener('resize', maj); maj();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(maj);
    var barre = document.querySelector('.filtres'), champ = document.querySelector('.accueil-recherche'), loupe = document.querySelector('.filtres-loupe');
    if (barre && champ && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { var v = !es[0].isIntersecting; barre.classList.toggle('colle', v); if (loupe) loupe.tabIndex = v ? 0 : -1; }).observe(champ);
    }
    if (loupe) loupe.addEventListener('click', function () { ouvrirRecherche(); });
  }
  function filtres() {
    var grille = document.getElementById('grille');
    if (!grille) return;
    var cartes = Array.prototype.slice.call(grille.querySelectorAll('.carte'));
    var liens = Array.prototype.slice.call(document.querySelectorAll('.filtre'));
    var tri = document.getElementById('tri');
    var compte = document.getElementById('compte');
    var barre = document.querySelector('.filtres'), minuteur = null, DUREE = 550, COURBE = 'cubic-bezier(.33,1,.68,1)';
    // défilement doux, à la même vitesse et avec la même courbe que la grille : la page ne « saute » jamais
    /* 21/11/2026 : durée selon la distance (700 à 1 100 ms) et courbe douce au départ comme à l'arrivée,
       pour que la page glisse lentement jusqu'à la barre des pièces, sans effet « flash ». Un geste de l'utilisateur l'arrête. */
    var defilEnCours = 0;
    function defiler(cible) {
      var y0 = window.scrollY, d = cible - y0, t0 = null, duree = Math.max(700, Math.min(1100, 520 + Math.abs(d) * 0.55)), jeton = ++defilEnCours;
      function stop() { defilEnCours++; window.removeEventListener('wheel', stop); window.removeEventListener('touchstart', stop); }
      window.addEventListener('wheel', stop, { passive: true }); window.addEventListener('touchstart', stop, { passive: true });
      function pas(t) {
        if (jeton !== defilEnCours) return;
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / duree), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        if (k >= 1) stop();
        window.scrollTo(0, y0 + d * e);
        if (k < 1) requestAnimationFrame(pas);
      }
      requestAnimationFrame(pas);
    }
    function nettoyer() {
      clearTimeout(minuteur);
      grille.style.height = ''; grille.style.transition = ''; grille.style.opacity = '';
      cartes.forEach(function (c) { c.style.transition = ''; c.style.transform = ''; c.style.opacity = ''; });
    }
    // 21/11/2026 : un clic sur une pièce amène la barre des pièces tout en haut de l'écran, que l'on soit au-dessus ou en dessous
    function cibleBarre() { var h = document.querySelector('.filtres-infos') || grille; return Math.max(0, h.getBoundingClientRect().top + window.scrollY - barre.offsetHeight - 8); }
    function allerALaBarre() { if (!barre) return; var c = cibleBarre(); if (Math.abs(window.scrollY - c) > 4) { if (RM) window.scrollTo(0, c); else defiler(c); } }
    /* Change de pièce sans saut : les cartes qui restent glissent à leur nouvelle place, les nouvelles apparaissent
       en fondu, la hauteur de la grille suit en douceur et la page remonte doucement au début de la liste. */
    function changer(cat, ordre, montrer) {
      if (!window.Map) { appliquer(cat, ordre); if (montrer && barre) grille.scrollIntoView(); return; }
      if (RM) {  // mouvement réduit : la liste change en fondu, sans glisser
        nettoyer();
        grille.style.transition = 'opacity .18s ease'; grille.style.opacity = '0';
        minuteur = setTimeout(function () {
          appliquer(cat, ordre);
          if (barre) { var h0 = document.querySelector('.filtres-infos') || grille, c0 = h0.getBoundingClientRect().top + window.scrollY - barre.offsetHeight - 8;
            if (window.scrollY > c0 + 4 || montrer) window.scrollTo(0, c0); }
          grille.style.transition = 'opacity .3s ease'; grille.style.opacity = '';
          minuteur = setTimeout(function () { grille.style.transition = ''; }, 320);
        }, 190);
        return;
      }
      nettoyer();
      var avant = new Map();
      cartes.forEach(function (c) { if (!c.hidden) avant.set(c, c.getBoundingClientRect()); });
      var hAvant = grille.offsetHeight;
      appliquer(cat, ordre);
      var hApres = grille.offsetHeight;
      var visibles = cartes.filter(function (c) { return !c.hidden; });
      visibles.forEach(function (c, k) {
        var a = avant.get(c), b = c.getBoundingClientRect();
        c.style.transition = 'none';
        if (a) c.style.transform = 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)';
        else { c.style.opacity = '0'; c.style.transform = 'translateY(18px)'; }
      });
      grille.style.height = hAvant + 'px';
      void grille.offsetHeight;
      var nouvelles = 0;
      visibles.forEach(function (c) {
        var retard = avant.has(c) ? 0 : 60 + Math.min(nouvelles++, 5) * 45;
        c.style.transition = 'transform ' + DUREE + 'ms ' + COURBE + ' ' + retard + 'ms, opacity .4s ease ' + retard + 'ms';
        c.style.transform = ''; c.style.opacity = '';
      });
      grille.style.transition = 'height ' + DUREE + 'ms ' + COURBE;
      grille.style.height = hApres + 'px';
      minuteur = setTimeout(nettoyer, DUREE + 400);
      // si on était descendu dans la liste, on remonte doucement à son début (juste sous la barre des pièces)
      if (barre) {
        var haut = document.querySelector('.filtres-infos') || grille;
        var cible = haut.getBoundingClientRect().top + window.scrollY - barre.offsetHeight - 8;
        if (window.scrollY > cible + 4 || (montrer && Math.abs(window.scrollY - cible) > 4)) defiler(cible);
      }
    }
    var annuler = document.querySelector('.recherche-annuler'), rechercheIds = null, rechercheTexte = '';
    // filtre par couleur (24/12/2026) : se combine avec la pièce ; retoucher la couleur choisie l'enlève
    var couleur = '', ronds = [].slice.call(document.querySelectorAll('.couleur')), sansCouleur = document.querySelector('.couleur-enlever');
    if (sansCouleur) sansCouleur.addEventListener('click', function () { var b = ronds.filter(function (x) { return x.dataset.couleur === couleur; })[0]; couleur = ''; changer(catActive(), null); if (b) b.focus({ preventScroll: true }); });
    function dansPiece(c, cat) { return cat === 'recherche' ? rechercheIds.indexOf(c.dataset.id) >= 0 : cat === 'tous' || (' ' + c.dataset.cats + ' ').indexOf(' ' + cat + ' ') >= 0; }
    function deCouleur(c, k) { return !k || (' ' + (c.dataset.couleurs || '') + ' ').indexOf(' ' + k + ' ') >= 0; }
    function catActive() { if (rechercheIds) return 'recherche'; var a = document.querySelector('.filtre[aria-current]'); return a ? a.dataset.cat : 'tous'; }
    ronds.forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') === 'true') return; couleur = couleur === b.dataset.couleur ? '' : b.dataset.couleur; changer(catActive(), null); }); });
    function appliquer(cat, ordre, garderAdresse) {
      cat = cat || 'tous'; ordre = ordre || (tri ? tri.value : 'recents');
      if (cat !== 'recherche') { rechercheIds = null; rechercheTexte = ''; }
      if (tri) tri.value = ordre;
      cartes.sort(function (a, b) {
        var x = (a.dataset.date || '') + String(1000 + +a.dataset.num), y = (b.dataset.date || '') + String(1000 + +b.dataset.num);
        if (ordre !== 'anciens' && exp('noel_apres_fetes')) return a.dataset.rang - b.dataset.rang;  // ordre de build.py (Noël à la fin hors saison)
        return ordre === 'anciens' ? (x < y ? -1 : 1) : (x < y ? 1 : -1);
      });
      var n = 0;
      // la couleur choisie n'existe pas dans la nouvelle pièce : on l'enlève, jamais de page vide
      if (couleur && !cartes.some(function (c) { return dansPiece(c, cat) && deCouleur(c, couleur); })) couleur = '';
      var nomCouleur = '';
      ronds.forEach(function (b) {
        var k = b.dataset.couleur, nb = cartes.filter(function (c) { return dansPiece(c, cat) && deCouleur(c, k); }).length, oui = k === couleur;
        b.setAttribute('aria-pressed', oui ? 'true' : 'false'); if (nb) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
        b.setAttribute('aria-label', b.dataset.nom + ', ' + nb + (nb > 1 ? ' looks' : ' look'));
        if (oui) nomCouleur = b.dataset.nom;
      });
      if (sansCouleur) { sansCouleur.hidden = !nomCouleur; sansCouleur.querySelector('span').textContent = nomCouleur; sansCouleur.setAttribute('aria-label', 'Enlever la couleur ' + nomCouleur.toLowerCase()); }
      cartes.forEach(function (c) {
        var ok = dansPiece(c, cat) && deCouleur(c, couleur);
        c.hidden = !ok; if (ok) n++;
        if (c.dataset.href) c.setAttribute('href', c.dataset.href + (cat === 'tous' || cat === 'recherche' ? '' : '?piece=' + cat));
        grille.appendChild(c);
      });
      liens.forEach(function (a) {
        if (a.dataset.cat === cat) {
          a.setAttribute('aria-current', 'true');
          var l = a.parentNode;
          if (l.scrollWidth > l.clientWidth) {
            var x = a.offsetLeft - (l.clientWidth - a.offsetWidth) / 2;  // la pièce choisie se place au milieu de la barre
            if (l.scrollTo) l.scrollTo({ left: x, behavior: garderAdresse || RM ? 'auto' : 'smooth' }); else l.scrollLeft = x;
          }
        }
        else a.removeAttribute('aria-current');
      });
      document.querySelectorAll('.menu-liste a').forEach(function (a) { if (a.dataset.cat === cat) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (compte) compte.textContent = n + (n > 1 ? ' looks' : ' look') + (cat === 'recherche' ? ' pour \u00ab\u00a0' + rechercheTexte + '\u00a0\u00bb' : '');
      if (annuler) annuler.hidden = cat !== 'recherche';
      if (!garderAdresse && history.replaceState) {
        var q = [];
        if (cat === 'recherche') q.push('q=' + encodeURIComponent(rechercheTexte));
        else if (cat !== 'tous') q.push('piece=' + cat);
        if (couleur) q.push('couleur=' + couleur);
        if (ordre !== 'recents') q.push('tri=' + ordre);
        history.replaceState(history.state, '', location.pathname + (q.length ? '?' + q.join('&') : ''));
      }
    }
    appliquerFiltre = changer;
    // résultat d'une recherche affiché dans la grille (« Voir les 3 looks pour « rose » »)
    filtrerRecherche = function (ids, texte, garderAdresse) {
      rechercheIds = ids; rechercheTexte = texte;
      if (garderAdresse) appliquer('recherche', null, true); else changer('recherche', null, true);
    };
    if (annuler) annuler.addEventListener('click', function () { couleur = ''; changer('tous'); var c = document.querySelector('.accueil-recherche input'); if (c) { c.value = ''; c.dispatchEvent(new Event('input')); } });
    var p = new URLSearchParams(location.search);
    grille.addEventListener('click', function (ev) {
      var c = ev.target.closest && ev.target.closest('.carte');
      if (!c || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
      grille.querySelectorAll('.carte figure').forEach(function (f) { f.style.viewTransitionName = ''; });
      var f = c.querySelector('figure'); if (f) f.style.viewTransitionName = 'image-look';
    });
    window.addEventListener('pageshow', function () { grille.querySelectorAll('.carte figure').forEach(function (f) { f.style.viewTransitionName = ''; }); });
    // test 14 (10/11/2026) : les pages des looks proches de l'écran sont préchargées (la page seule, ~25 ko : la grande
    // image est déjà celle de la carte). Au toucher d'une carte, sa page part tout de suite. Rien si l'économie de
    // données est demandée ou la connexion très lente.
    var dejaCharge = {}, cnx = navigator.connection || {}, econome = cnx.saveData || /2g/.test(cnx.effectiveType || '');
    var imageDemandee = {};
    function prechargerCarte(c, grande) {
      var u = c && c.href;
      if (u && grande && exp('images_legeres') && !imageDemandee[u]) {  // la grande image part dès le toucher de la carte
        imageDemandee[u] = true; var g0 = c.querySelector('img'); if (g0) { var y0 = new Image(); y0.src = g0.src; }
      }
      if (!u || dejaCharge[u]) return;
      dejaCharge[u] = true;
      try { fetch(u, { credentials: 'same-origin' }).catch(function () {}); } catch (e) {}
    }
    function carteDe(ev) { return ev.target.closest && ev.target.closest('.carte'); }
    grille.addEventListener('touchstart', function (ev) { prechargerCarte(carteDe(ev), true); }, { passive: true });
    grille.addEventListener('pointerdown', function (ev) { prechargerCarte(carteDe(ev), true); });
    grille.addEventListener('mouseover', function (ev) { prechargerCarte(carteDe(ev), true); });
    if (!econome && 'IntersectionObserver' in window) {
      var plus_tard = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
      var obs = new IntersectionObserver(function (es) {
        es.forEach(function (x) { if (x.isIntersecting && !x.target.hidden) plus_tard(function () { prechargerCarte(x.target); }); });
      }, { rootMargin: '200px 0px' });
      grille.querySelectorAll('.carte').forEach(function (c) { obs.observe(c); });
    }
    var depart = p.get('piece') || 'tous';
    if (!liens.some(function (a) { return a.dataset.cat === depart; })) depart = 'tous';
    if (ronds.some(function (b) { return b.dataset.couleur === p.get('couleur'); })) couleur = p.get('couleur');
    appliquer(depart, p.get('tri') === 'anciens' ? 'anciens' : 'recents', true);
    rail();
    // retour depuis un look (« Tous les looks », 10/11/2026) : on revient sur la grille, à la carte du look qu'on regardait
    var revenir = null; try { revenir = sessionStorage.getItem('am_revenir'); sessionStorage.removeItem('am_revenir'); } catch (e) {}
    if (revenir || location.hash === '#les-looks') {
      var carteVue = revenir ? grille.querySelector('.carte[data-id="' + revenir + '"]') : null;
      if (carteVue && carteVue.hidden) carteVue = null;
      if (carteVue) {
        var fig = carteVue.querySelector('figure'), imC = fig && fig.querySelector('img');
        if (imC) imC.loading = 'eager';
        carteVue.scrollIntoView({ block: 'center' });
        // la pièce et la position sont déjà réglées avant l'affichage par le petit script placé après la grille (build.py)
      } else { var sl = document.getElementById('les-looks'); if (sl) sl.scrollIntoView({ block: 'start' }); }
    }
    liens.forEach(function (a) {
      a.addEventListener('click', function (ev) { ev.preventDefault(); if (a.getAttribute('aria-current')) { allerALaBarre(); return; } changer(a.dataset.cat, null, true); });
    });
    if (tri) tri.addEventListener('change', function () {
      var actif = document.querySelector('.filtre[aria-current]');
      changer(actif ? actif.dataset.cat : 'tous', tri.value);
    });
  }

  /* Bouton Menu : panneau des catégories (31/10/2026) */
  function menuSite() {
    var bouton = document.querySelector('.menu-bouton'), m = document.getElementById('menu');
    if (!bouton || !m) return;
    var panneau = m.querySelector('.menu-panneau'), avant = null;
    function ouvrir() {
      avant = document.activeElement;
      m.hidden = false;
      void m.offsetWidth;
      m.classList.add('ouvert');
      bouton.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('menu-actif');
      var f = m.querySelector('.menu-fermer'); if (f) f.focus();
    }
    function fermer(rendreFocus) {
      if (m.hidden) return;
      m.classList.remove('ouvert');
      bouton.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('menu-actif');
      setTimeout(function () { if (!m.classList.contains('ouvert')) m.hidden = true; }, RM ? 0 : 320);
      if (rendreFocus !== false && avant && avant.focus) avant.focus();
    }
    bouton.addEventListener('click', ouvrir);
    m.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-fermer]')) { fermer(); return; }
      var a = ev.target.closest('.menu-liste a');
      if (a && appliquerFiltre && document.getElementById('grille')) {
        ev.preventDefault(); fermer(false); appliquerFiltre(a.dataset.cat, null, true);
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (m.hidden) return;
      if (ev.key === 'Escape') { fermer(); return; }
      if (ev.key === 'Tab') {
        var f = panneau.querySelectorAll('a, button');
        if (!f.length) return;
        var premier = f[0], dernier = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === premier) { ev.preventDefault(); dernier.focus(); }
        else if (!ev.shiftKey && document.activeElement === dernier) { ev.preventDefault(); premier.focus(); }
      }
    });
  }


  /* ---------- Recherche intelligente (05/11/2026) ----------
     Cherche dans les pièces, les looks et leurs articles. Tolère les fautes de frappe (« balkon », « sale de bin »),
     les accents oubliés, les pluriels et les mots du quotidien (« sdb », « sapin », « hall », « canapé »…).
     Suggestions au fil de la frappe, flèches du clavier + Entrée, Échap pour fermer, ⌘K / Ctrl K ou « / » pour chercher.
     Index : recherche.json (généré par build.py), chargé seulement quand on cherche. */
  var RACINE = document.documentElement.getAttribute('data-racine') || '';
  var INDEX = null, indexPromesse = null;
  var VIDES = ' de la le les et du des d l a au aux un une pour en avec sur ce cet cette mon ma mes ton ta tes son sa ses look looks article articles deco idee idees style ambiance chez moi toi pas tres plus ';
  function norm(t) {
    return String(t || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function racineMot(m) { return m.length > 3 ? m.replace(/(eaux|aux)$/, 'al').replace(/[sx]$/, '') : m; }
  function mots(t) {
    return norm(t).split(' ').filter(function (m) { return m && VIDES.indexOf(' ' + m + ' ') < 0; }).map(racineMot);
  }
  // distance d'édition (avec inversion de deux lettres), arrêt rapide au-delà de max
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      var mini = max + 1;
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        if (d[i][j] < mini) mini = d[i][j];
      }
      if (mini > max) return max + 1;
    }
    return d[a.length][b.length];
  }
  // ressemblance entre un mot tapé et un mot de l'index : 1 = identique, 0 = rien à voir
  function ressemblance(q, t) {
    if (q === t) return 1;
    if (q.length >= 2 && t.indexOf(q) === 0) return q.length >= 3 ? .9 : .75;  // début de mot (on est en train de taper)
    // fautes tolérées : 1 pour les mots courts (« bin » -> « bain »), 2 ou 3 pour les longs ;
    // au-delà d'une faute, la première lettre doit être la bonne (« balkon » ne doit pas donner « salon »)
    var max = q.length <= 2 ? 0 : q.length <= 5 ? 1 : q.length <= 8 ? 2 : 3;
    if (!max || (q.length === 3 && (t.length < 4 || t[0] !== q[0]))) return 0;
    var dd = distance(q, t, max);
    if ((dd > 1 || q.length <= 5) && dd > 0 && t[0] !== q[0] && !(dd === 1 && q.length === t.length && q[0] === t[1] && q[1] === t[0])) return 0;
    if (dd <= max) return .86 - .12 * dd;
    if (q.length >= 4 && t.length > q.length) {  // début de mot avec une faute (« balk » -> « balcon »)
      dd = distance(q, t.slice(0, q.length), 1);
      if (dd <= 1) return .62;
    }
    return 0;
  }
  function preparer(d) {
    function champ(liste) { var out = []; liste.forEach(function (x) { mots(x[0]).forEach(function (m) { out.push([m, x[1]]); }); }); return out; }
    var pieces = {};
    d.pieces.forEach(function (p) {
      pieces[p.id] = p;
      p._m = champ([[p.nom, 3]].concat(p.alias.map(function (a) { return [a, 2.6]; })));
      p._phrases = [norm(p.nom)].concat(p.alias.map(norm));
    });
    d.looks.forEach(function (l) {
      var f = [[l.titre, 3], [l.piece, 2.4], [l.intro, .9]];
      l.cats.forEach(function (c) { if (pieces[c]) f = f.concat(pieces[c].alias.map(function (a) { return [a, 1.8]; })); });
      l.articles.forEach(function (a) { f.push([a, 1.3]); });
      l._m = champ(f);
      l._articles = l.articles.map(function (a, k) { return { nom: a, n: k + 1, look: l, _m: champ([[a, 3], [l.titre, .4]]) }; });
    });
    d._vocab = {};
    function vocab(liste) { liste.forEach(function (x) { d._vocab[x[0]] = 1; }); }
    d.pieces.forEach(function (p) { vocab(p._m); }); d.looks.forEach(function (l) { vocab(l._m); });
    return d;
  }
  function charger_index() {
    if (!indexPromesse) indexPromesse = fetch(RACINE + 'recherche.json').then(function (r) { return r.json(); })
      .then(function (d) { INDEX = preparer(d); return INDEX; }).catch(function () { indexPromesse = null; return null; });
    return indexPromesse;
  }
  // note d'un élément pour les mots tapés : tous les mots doivent trouver quelque chose (sinon note réduite)
  function noter(m, q) {
    var total = 0, trouves = 0;
    q.forEach(function (w) {
      var best = 0;
      m.forEach(function (x) { var r = ressemblance(w, x[0]); if (r) { r *= x[1]; if (r > best) best = r; } });
      if (best) trouves++;
      total += best;
    });
    if (!trouves) return 0;
    return trouves === q.length ? total : total * .35 * trouves / q.length;
  }
  // « Tu voulais dire… » : on remplace chaque mot mal tapé par le mot le plus proche de l'index
  function correction(texte) {
    var change = false, out = norm(texte).split(' ').map(function (brut) {
      if (VIDES.indexOf(' ' + brut + ' ') >= 0) return brut;
      var w = racineMot(brut);
      if (INDEX._vocab[w] || w.length < 4) return brut;
      var best = null, bs = 0;
      for (var v in INDEX._vocab) { var r = ressemblance(w, v); if (r > bs && r < .9) { bs = r; best = v; } }
      if (best && bs >= .62 && best.indexOf(w) !== 0) { change = true; return best; }
      return brut;
    });
    return change ? out.join(' ') : '';
  }
  function chercher(texte) {
    var q = mots(texte), nt = norm(texte), phrase = '';
    if (!q.length) return null;
    var pieces = INDEX.pieces.map(function (p) {
      var sc = noter(p._m, q);
      // la phrase entière ressemble au nom de la pièce (« sale de bin », « salle a mange »)
      if (p._phrases.some(function (ph) {
        if (!ph) return false;
        if (nt === ph || (nt.length >= 4 && ph.indexOf(nt) === 0)) return true;
        if (ph.indexOf(' ') > 0 && nt.length >= 6 && distance(nt, ph, Math.floor(ph.length / 5)) <= Math.floor(ph.length / 5)) { phrase = p.nom.toLowerCase(); return true; }
        return false;
      })) sc += 4;
      return { p: p, sc: sc };
    }).filter(function (x) { return x.sc >= 2.2; }).sort(function (a, b) { return b.sc - a.sc; });
    var exacte = INDEX.pieces.filter(function (p) { return p._phrases.indexOf(nt) >= 0; })[0];
    var looks = INDEX.looks.map(function (l) { return { l: l, sc: noter(l._m, q) }; })
      .filter(function (x) { return x.sc >= 1.6 * q.length && (!exacte || x.l.cats.indexOf(exacte.id) >= 0); }).sort(function (a, b) { return b.sc - a.sc || (a.l.date < b.l.date ? 1 : -1); });
    // thème connu (« sapin », « sapin de Noël »…) : la liste des looks vient des règles du site (build.py), pas d'un mot isolé
    var theme = (INDEX.themes || []).filter(function (t) { return t.alias.indexOf(nt) >= 0; })[0];
    if (theme) looks = theme.ids.map(function (id) {
      var l = INDEX.looks.filter(function (x) { return x.id === id; })[0];
      return l ? { l: l, sc: noter(l._m, q) || 1 } : null;
    }).filter(Boolean).sort(function (a, b) { return b.sc - a.sc || (a.l.date < b.l.date ? 1 : -1); });
    var articles = [];
    INDEX.looks.forEach(function (l) { l._articles.forEach(function (a) { var sc = noter(a._m, q); if (sc >= 2.4 * q.length) articles.push({ a: a, sc: sc }); }); });
    articles.sort(function (a, b) { return b.sc - a.sc; });
    var res = { pieces: pieces.slice(0, 3), looks: looks, articles: articles.slice(0, 5), q: q, correction: phrase || correction(texte) };
    // une phrase (3 mots utiles ou plus), ou 2 mots qui ne donnent rien : on lit la description (21/11/2026)
    if (!theme && (q.length >= 3 || (q.length >= 2 && !looks.length) || q.some(function (w) { return FLOUS.indexOf(' ' + w + ' ') >= 0; }))) {
      var dsc = decrire(texte, res.pieces);
      if (dsc && dsc.looks.length) { res.looks = dsc.looks; res.correction = ''; res.articles = res.articles.slice(0, 2); res.pieces = []; res.description = dsc; }
    }
    return res;
  }
  /* ---------- Recherche par description (21/11/2026) ----------
     « salle de bain avec douche à l'italienne avec des trucs verts » : on repère la pièce, puis chaque idée
     (une couleur et ses nuances, un objet et ses synonymes) ; chaque look gagne des points pour les idées qu'il contient.
     Les mots qui ne veulent rien dire pour la recherche (« trucs », « genre », « j'aimerais »…) sont ignorés.
     On montre toujours ce qui a été compris, et les looks les plus proches même s'il n'y a pas de look exact. */
  var FLOUS = ' truc machin chose genre quelque plein beaucoup envie voudrai voudrais veux veut cherche aime aimerai aimerais bien joli jolie sympa beau belle avoir il y ai je j qui que dans comme peu tout tou toute faire fait mettre met quoi un une est c ca cela ou avec ';
  var NUANCES = {
    'vert': 'vert verte sauge olive eucalyptus kaki emeraude menthe plante feuillage monstera fougere tombante cactu succulente',
    'rose': 'rose poudre blush cerisier', 'violet': 'violet violette lilas lavande prune mauve',
    'bleu': 'bleu bleue marine petrole canard', 'rouge': 'rouge bordeaux grenat coquelicot cerise',
    'beige': 'beige creme ecru lin sable avoine naturel taupe', 'blanc': 'blanc blanche ivoire creme marbre',
    'noir': 'noir noire anthracite', 'dore': 'dore doree laiton gold cuivre', 'jaune': 'jaune moutarde ocre miel',
    'orange': 'orange terracotta brique rouille', 'gris': 'gri grise perle', 'marron': 'marron chocolat noyer cognac',
    'bois': 'bois chene noyer teck bambou rotin', 'lumiere': 'lumiere lumineu led lampe guirlande luminaire suspension plafonnier bougie',
    'plante': 'plante feuillage fleur bouquet monstera eucalyptus olivier', 'fleur': 'fleur bouquet pampa tulipe rose coquelicot',
    'cosy': 'cosy chaleureu cocooning plaid bouclette douillet', 'rangement': 'rangement etagere panier boite commode penderie',
    'italienne': 'italienne douche paroi', 'moderne': 'moderne epure design', 'chic': 'chic elegant marbre dore',
    'velour': 'velour', 'miroir': 'miroir', 'tapi': 'tapi', 'coussin': 'coussin', 'rideau': 'rideau voilage'
  };
  var NUANCE_DE = null;
  function nuances() {
    if (NUANCE_DE) return NUANCE_DE;
    NUANCE_DE = {};
    for (var k in NUANCES) {
      var alts = NUANCES[k].split(' ').map(racineMot);
      NUANCE_DE[racineMot(k)] = { nom: k, alts: alts };
      if (/^(vert|rose|violet|bleu|rouge|beige|blanc|noir|dore|jaune|orange|gri|marron)$/.test(k))  // « verte », « dorée » : même couleur
        alts.slice(1, 2).forEach(function (a) { if (!NUANCE_DE[a]) NUANCE_DE[a] = NUANCE_DE[racineMot(k)]; });
    }
    return NUANCE_DE;
  }
  var NOMS_LISIBLES = { dore: 'doré', lumiere: 'lumière', gri: 'gris', italienne: "à l'italienne", tapi: 'tapis', velour: 'velours' };
  function decrire(texte, piecesTrouvees) {
    var nt = ' ' + norm(texte) + ' ', reste = nt, salles = [], parAlias = null;
    INDEX.pieces.forEach(function (p) {
      var ph = p._phrases[0];
      if (ph && nt.indexOf(' ' + ph + ' ') >= 0) { salles.push(p); reste = reste.split(' ' + ph + ' ').join(' '); }
    });
    INDEX.pieces.forEach(function (p) {
      p._phrases.slice(1).forEach(function (ph) {
        if (ph && reste.indexOf(' ' + ph + ' ') >= 0) {
          if (salles.indexOf(p) >= 0) return;  // « escalier », « douche » : la pièce est déjà connue, le mot reste une idée
          if (!salles.length && !parAlias) { parAlias = p; reste = reste.split(' ' + ph + ' ').join(' '); }
        }
      });
    });
    if (parAlias) salles.push(parAlias);
    if (!salles.length && piecesTrouvees && piecesTrouvees[0] && piecesTrouvees[0].sc >= 4) {  // pièce mal tapée (« sale de bin »)
      salles.push(piecesTrouvees[0].p);
      piecesTrouvees[0].p._m.forEach(function (x) { reste = reste.split(' ' + x[0] + ' ').join(' '); });
    }
    var vus = {}, idees = [];
    norm(reste).split(' ').forEach(function (b) {
      if (!b || VIDES.indexOf(' ' + b + ' ') >= 0 || FLOUS.indexOf(' ' + b + ' ') >= 0 || b.length < 2) return;
      var w = racineMot(b), n = nuances()[w];
      if (FLOUS.indexOf(' ' + w + ' ') >= 0) return;
      var idee = n ? { nom: NOMS_LISIBLES[n.nom] || n.nom, alts: n.alts } : { nom: b, alts: [w] };
      if (vus[idee.nom]) return; vus[idee.nom] = 1; idees.push(idee);
    });
    if (!salles.length && !idees.length) return null;
    var looks = INDEX.looks.filter(function (l) { return salles.every(function (p) { return l.cats.indexOf(p.id) >= 0; }); }).map(function (l) {
      var sc = 0, trouve = [];
      idees.forEach(function (idee) {
        var best = 0;
        idee.alts.forEach(function (a) { l._m.forEach(function (x) { var r = ressemblance(a, x[0]); if (r >= .75) { r *= x[1]; if (r > best) best = r; } }); });
        if (best >= .8) { sc += Math.min(best, 3); trouve.push(idee.nom); }
      });
      return { l: l, sc: sc + (salles.length ? 4 : 0), trouve: trouve };
    }).filter(function (x) { return salles.length ? true : x.trouve.length >= Math.max(1, Math.ceil(idees.length / 2)); })
      .sort(function (a, b) { return b.trouve.length - a.trouve.length || b.sc - a.sc || (a.l.date < b.l.date ? 1 : -1); });
    var compris = salles.map(function (p) { return p.nom; }).concat(idees.filter(function (i) { return looks.some(function (x) { return x.trouve.indexOf(i.nom) >= 0; }); }).map(function (i) { return i.nom; }));
    var complet = looks.length && looks[0].trouve.length === idees.length;
    return { looks: looks, compris: compris, complet: complet, nbIdees: idees.length };
  }
  function echapper(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // souligne les mots trouvés dans un titre
  function souligner(titre, q) {
    return titre.split(/(\s+)/).map(function (m) {
      var n = racineMot(norm(m));
      return n && q.some(function (w) { return ressemblance(w, n) >= .62; }) ? '<mark>' + echapper(m) + '</mark>' : echapper(m);
    }).join('');
  }
  function compterRecherche(texte) {
    var gc = window.goatcounter; if (!gc || exclu() || !texte) return;
    try {
      if (gc.filter && gc.filter()) return;
      var v = { path: 'recherche/' + norm(texte).slice(0, 40).replace(/ /g, '-'), title: 'Recherche : ' + texte.slice(0, 60), event: true };
      var u = gc.url && gc.url(v); if (u && navigator.sendBeacon) navigator.sendBeacon(u); else if (gc.count) gc.count(v);
    } catch (e) {}
  }

  // test 15 : l'accueil peut être mis de côté pendant qu'on regarde un look (navigation douce) → on vérifie à chaque fois
  function surAccueilMaintenant() { return !!document.getElementById('grille'); }
  function ouvrirRecherche(texte) {
    var accueil = document.querySelector('.accueil-recherche input');
    if (surAccueilMaintenant() && accueil) {
      accueil.closest('.accueil-titre').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
      if (texte != null) { accueil.value = texte; }
      setTimeout(function () { accueil.focus(); accueil.dispatchEvent(new Event('input')); }, RM ? 0 : 250);
      return;
    }
    var pan = document.getElementById('recherche-panneau'); if (!pan) return;
    pan.hidden = false; void pan.offsetWidth; pan.classList.add('ouvert');
    document.documentElement.classList.add('recherche-active');
    var b = document.querySelector('.recherche-bouton'); if (b) b.setAttribute('aria-expanded', 'true');
    var i = pan.querySelector('input'); if (texte != null) i.value = texte;
    setTimeout(function () { i.focus(); i.dispatchEvent(new Event('input')); }, 30);
  }
  function fermerPanneau() {
    var pan = document.getElementById('recherche-panneau'); if (!pan || pan.hidden) return;
    pan.classList.remove('ouvert'); document.documentElement.classList.remove('recherche-active');
    var b = document.querySelector('.recherche-bouton'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); }
    setTimeout(function () { if (!pan.classList.contains('ouvert')) pan.hidden = true; }, RM ? 0 : 300);
  }

  function rechercheChamp(bloc) {
    var input = bloc.querySelector('input'), liste = bloc.querySelector('.recherche-resultats');
    var effacer = bloc.querySelector('.recherche-effacer'), raccourci = bloc.querySelector('.recherche-raccourci');
    var dansPanneau = !!bloc.closest('.recherche-panneau'), options = [], actif = -1, minuteurCompte = null;
    if (raccourci && !dansPanneau) { raccourci.textContent = /Mac|iPhone|iPad/.test(navigator.platform || UA) ? '⌘ K' : 'Ctrl K'; raccourci.hidden = false; }
    function lien(href) { return RACINE + href; }
    function option(o) {
      var vign = o.img ? '<span class="rs-vignette"><img src="' + RACINE + echapper(o.img) + '" alt="" loading="lazy"></span>' : '<span class="rs-pastille">' + (o.pastille || '') + '</span>';
      return '<a class="rs-option ' + (o.cls || '') + '" role="option" id="' + o.id + '" href="' + echapper(o.href) + '" data-action="' + (o.action || '') + '" data-val="' + echapper(o.val || '') + '" aria-selected="false">'
        + vign + '<span class="rs-texte"><span class="rs-titre">' + o.titre + '</span>' + (o.sous ? '<span class="rs-sous">' + echapper(o.sous) + '</span>' : '') + '</span>'
        + (o.nb ? '<span class="rs-nb">' + echapper(o.nb) + '</span>' : '') + '</a>';
    }
    function afficher(html) {
      liste.innerHTML = html; liste.hidden = !html;
      input.setAttribute('aria-expanded', html ? 'true' : 'false');
      options = Array.prototype.slice.call(liste.querySelectorAll('.rs-option')); actif = -1; input.removeAttribute('aria-activedescendant');
    }
    function selection(k) {
      options.forEach(function (o, i) { o.setAttribute('aria-selected', i === k ? 'true' : 'false'); });
      actif = k;
      if (k >= 0) { input.setAttribute('aria-activedescendant', options[k].id); options[k].scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    }
    var uid = 0;
    function suggestionsVides() {
      var h = '<p class="rs-groupe">Les pièces</p>';
      INDEX.pieces.slice(0, 6).forEach(function (p) {
        h += option({ id: 'rs' + (uid++), img: p.img, titre: echapper(p.nom), nb: p.nb + (p.nb > 1 ? ' looks' : ' look'), href: lien('index.html?piece=' + p.id), action: 'piece', val: p.id });
      });
      h += '<p class="rs-groupe">Les derniers looks</p>';
      INDEX.looks.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 3).forEach(function (l) {
        h += option({ id: 'rs' + (uid++), img: l.img, titre: echapper(l.titre), sous: 'Look n°' + l.num + ', ' + l.piece, href: lien('looks/' + l.id + '.html'), action: 'look' });
      });
      return h;
    }
    function rendre() {
      var texte = input.value;
      if (effacer) effacer.hidden = !texte;
      if (!INDEX) { charger_index().then(function (d) { if (d) rendre(); }); return; }
      if (!norm(texte)) { afficher(document.activeElement === input ? suggestionsVides() : ''); return; }
      var r = chercher(texte); if (!r) { afficher(''); return; }
      var h = '', dsc = r.description;
      if (dsc) {
        h += '<p class="rs-compris">Compris : ' + dsc.compris.map(function (c) { return '<span>' + echapper(c) + '</span>'; }).join('') + '</p>';
      }
      if (r.correction && !r.looks.length && !r.pieces.length) {
        var r2 = chercher(r.correction);
        if (r2 && (r2.looks.length || r2.pieces.length)) { h += '<p class="rs-correction">Résultats pour <b>' + echapper(r.correction) + '</b></p>'; r = r2; }
      } else if (r.correction) h += '<p class="rs-correction">Vouliez-vous dire <b>' + echapper(r.correction) + '</b> ?</p>';
      if (r.pieces.length) {
        h += '<p class="rs-groupe">Pièces</p>';
        r.pieces.forEach(function (x) { h += option({ id: 'rs' + (uid++), img: x.p.img, titre: echapper(x.p.nom), nb: x.p.nb + (x.p.nb > 1 ? ' looks' : ' look'), href: lien('index.html?piece=' + x.p.id), action: 'piece', val: x.p.id }); });
      }
      if (r.looks.length) {
        h += '<p class="rs-groupe">' + (dsc ? (dsc.complet ? 'Les looks qui correspondent' : 'Les looks les plus proches') : 'Looks') + '</p>';
        r.looks.slice(0, dsc ? 5 : 4).forEach(function (x) { h += option({ id: 'rs' + (uid++), img: x.l.img, titre: souligner(x.l.titre, r.q), sous: 'Look n°' + x.l.num + ', ' + x.l.piece + (x.trouve && x.trouve.length ? ' · avec : ' + x.trouve.join(', ') : ', ' + x.l.articles.length + ' articles'), href: lien('looks/' + x.l.id + '.html'), action: 'look' }); });
      }
      if (r.articles.length) {
        h += '<p class="rs-groupe">Articles</p>';
        r.articles.forEach(function (x) { h += option({ id: 'rs' + (uid++), cls: 'rs-article', pastille: x.a.n, titre: souligner(x.a.nom, r.q), sous: 'Dans le look n°' + x.a.look.num + ' : ' + x.a.look.titre, href: lien('looks/' + x.a.look.id + '.html#article-' + x.a.n), action: 'article' }); });
      }
      if (r.looks.length > 1) {
        var ids = r.looks.map(function (x) { return x.l.id; }).join(' ');
        h += option({ id: 'rs' + (uid++), cls: 'rs-tout', pastille: LOUPE_MINI, titre: 'Voir les ' + r.looks.length + ' looks pour « ' + echapper(texte.trim()) + ' »', href: lien('index.html?q=' + encodeURIComponent(texte.trim())), action: 'tout', val: ids });
      }
      if (!h || (!r.pieces.length && !r.looks.length && !r.articles.length)) {
        h = '<p class="rs-vide">Aucun look pour « ' + echapper(texte.trim()) + ' ». Essayez une pièce :</p><div class="rs-vide-pieces">'
          + INDEX.pieces.slice(0, 6).map(function (p) { return '<button type="button" data-q="' + echapper(p.nom) + '">' + echapper(p.nom) + '</button>'; }).join('') + '</div>';
      }
      afficher(h);
      if (options.length && norm(texte).length >= 2) selection(0);
      clearTimeout(minuteurCompte); minuteurCompte = setTimeout(function () { compterRecherche(texte.trim()); }, 1500);
    }
    function choisir(o, ev) {
      var action = o.dataset.action;
      clearTimeout(minuteurCompte); compterRecherche(input.value.trim());
      if (surAccueilMaintenant() && (action === 'piece' || action === 'tout')) {
        if (ev) ev.preventDefault();
        afficher(''); if (dansPanneau) fermerPanneau(); input.blur();
        if (action === 'piece' && appliquerFiltre) appliquerFiltre(o.dataset.val, null, true);
        if (action === 'tout' && filtrerRecherche) filtrerRecherche(o.dataset.val.split(' '), input.value.trim());
        return;
      }
      if (!ev) location.href = o.href;  // Entrée au clavier ; un clic suit le lien normalement
    }
    input.addEventListener('input', rendre);
    input.addEventListener('focus', function () { charger_index().then(function () { rendre(); }); });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (liste.hidden) rendre(); else selection(Math.min(options.length - 1, actif + 1)); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); selection(Math.max(-1, actif - 1)); }
      else if (ev.key === 'Enter') { ev.preventDefault(); var o = options[actif >= 0 ? actif : 0]; if (o) choisir(o); }
      else if (ev.key === 'Escape') { if (!liste.hidden && input.value) { input.value = ''; rendre(); } else if (dansPanneau) fermerPanneau(); else { afficher(''); input.blur(); } }
    });
    liste.addEventListener('mousedown', function (ev) { ev.preventDefault(); });  // garde le champ actif pendant le clic
    liste.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-q]');
      if (b) { input.value = b.dataset.q; input.focus(); rendre(); return; }
      var o = ev.target.closest('.rs-option'); if (o) choisir(o, ev);
    });
    liste.addEventListener('mousemove', function (ev) { var o = ev.target.closest('.rs-option'); if (o) selection(options.indexOf(o)); });
    if (effacer) effacer.addEventListener('click', function () { input.value = ''; input.focus(); rendre(); });
    /* Dictée (21/11/2026) : le micro remplit la barre pendant qu'on parle ; les résultats se mettent à jour en direct.
       Le bouton n'apparaît que si le navigateur sait faire (Safari iPhone, Chrome ; pas Firefox). */
    var micro = bloc.querySelector('.recherche-micro'), Reco = window.SpeechRecognition || window.webkitSpeechRecognition, ecoute = null;
    if (micro && Reco) {
      micro.hidden = false;
      micro.addEventListener('click', function () {
        if (ecoute) { ecoute.stop(); return; }
        try { ecoute = new Reco(); } catch (e) { ecoute = null; return; }
        ecoute.lang = 'fr-FR'; ecoute.interimResults = true; ecoute.continuous = false; ecoute.maxAlternatives = 1;
        var avant = input.placeholder;
        micro.classList.add('ecoute'); micro.setAttribute('aria-pressed', 'true'); input.placeholder = 'Je vous écoute… décrivez la pièce';
        ecoute.onresult = function (ev) {
          var t = ''; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript;
          input.value = t.replace(/\s+/g, ' ').trim(); rendre();
        };
        function fin() { micro.classList.remove('ecoute'); micro.setAttribute('aria-pressed', 'false'); input.placeholder = avant; ecoute = null; if (input.value) { input.focus(); rendre(); } }
        ecoute.onend = fin;
        ecoute.onerror = function (ev) { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { micro.hidden = true; input.placeholder = avant; } };
        try { ecoute.start(); } catch (e) { fin(); }
      });
    }
    var idees = bloc.parentNode.querySelector('.idees');
    // un clic hors de la barre ferme la liste, sauf un clic sur une idée (08/11/2026 : la liste se refermait aussitôt)
    if (!dansPanneau) document.addEventListener('click', function (ev) { if (!bloc.contains(ev.target) && !(idees && idees.contains(ev.target))) afficher(''); });
    /* Clic sur une idée (08/11/2026) : sur l'accueil, la grille se filtre tout de suite, à chaque clic.
       Une pièce (Salle de bain, Noël…) -> même effet que la barre des pièces ; un thème (Doré, Velours…) -> les looks trouvés. */
    var ideeEnCours = 0;
    function choisirIdee(q, piece, ids) {
      var tour = ++ideeEnCours;
      clearTimeout(minuteurCompte); compterRecherche(q);
      afficher('');
      // thème : la liste exacte des looks est calculée à la construction du site (build.py, THEMES_IDEES)
      if (surAccueilMaintenant() && ids && ids.length && filtrerRecherche) {
        input.value = q; if (effacer) effacer.hidden = false; input.blur();
        filtrerRecherche(ids, q);
        return;
      }
      if (surAccueilMaintenant() && piece && appliquerFiltre) {
        input.value = ''; if (effacer) effacer.hidden = true; input.blur();
        appliquerFiltre(piece, null, true);
        return;
      }
      input.value = q; if (effacer) effacer.hidden = false;
      charger_index().then(function (d) {
        if (tour !== ideeEnCours) return;  // un autre clic est arrivé entre-temps
        var r = d ? chercher(q) : null, ids = r ? r.looks.map(function (x) { return x.l.id; }) : [];
        // un thème présent seulement dans des articles (« Velours ») : on montre aussi les looks de ces articles
        if (r) INDEX.looks.forEach(function (l) {
          if (ids.indexOf(l.id) < 0 && l._articles.some(function (a) { return noter(a._m, r.q) >= 2.4 * r.q.length; })) ids.push(l.id);
        });
        if (surAccueilMaintenant() && filtrerRecherche && ids.length) { input.blur(); filtrerRecherche(ids, q); }
        else { input.focus(); rendre(); }
      });
    }
    if (idees) idees.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-q]'); if (!b) return;
      ev.preventDefault(); choisirIdee(b.dataset.q, b.dataset.piece || '', (b.dataset.ids || '').split(' ').filter(Boolean));
    });
    return input;
  }
  var LOUPE_MINI = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.4 15.4 20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  function rechercheSite() {
    document.querySelectorAll('[data-recherche]').forEach(rechercheChamp);
    var bouton = document.querySelector('.recherche-bouton'), pan = document.getElementById('recherche-panneau');
    if (bouton) bouton.addEventListener('click', function () { ouvrirRecherche(); });
    if (pan) pan.addEventListener('click', function (ev) { if (ev.target.closest('[data-fermer-recherche]')) fermerPanneau(); });
    document.addEventListener('keydown', function (ev) {
      var cible = ev.target, saisie = cible && (cible.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(cible.tagName));
      if ((ev.key === 'k' || ev.key === 'K') && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); ouvrirRecherche(); }
      else if (ev.key === '/' && !saisie) { ev.preventDefault(); ouvrirRecherche(); }
      else if (ev.key === 'Escape' && pan && !pan.hidden) fermerPanneau();
    });
    // accueil ouvert avec ?q=… (lien « Voir les looks pour … » depuis une autre page)
    var q = null; try { q = new URLSearchParams(location.search).get('q'); } catch (e) {}
    if (q && surAccueilMaintenant()) charger_index().then(function (d) {
      if (!d || !filtrerRecherche) return;
      var r = chercher(q), ids = r ? r.looks.map(function (x) { return x.l.id; }) : [];
      var champ = document.querySelector('.accueil-recherche input'); if (champ) champ.value = q;
      if (ids.length) filtrerRecherche(ids, q, true);
    });
  }


  /* ---------- Idées sous la recherche, qui changent naturellement (08/11/2026, revu le 09/11/2026) ----------
     Les idées ne changent PAS à chaque rechargement : elles dépendent du moment de la journée (un nouveau tirage
     toutes les 3 heures, le même pour tout ce créneau) et des pièces que le visiteur a regardées (mémorisées sur cet
     appareil seulement, clé « am_gouts »), avec Noël en novembre-décembre. Ce qui est à l'écran est retenu
     (clé « am_idees ») : recharger la page montre les mêmes idées. Pendant la visite, une idée est remplacée en
     fondu toutes les 8 secondes, 6 fois au plus ; pause au survol, au toucher, quand le champ est actif ou l'onglet caché. */
  function lireGouts() { try { return JSON.parse(localStorage.getItem('am_gouts') || '{}') || {}; } catch (e) { return {}; } }
  function noterGouts(cats) {
    try { var g = lireGouts(); cats.forEach(function (c) { g[c] = Math.min(20, (g[c] || 0) + 1); }); localStorage.setItem('am_gouts', JSON.stringify(g)); } catch (e) {}
  }
  function hasard(graine) {  // tirage « au hasard » mais toujours le même pour une même graine
    var a = graine >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  if (!Math.imul) Math.imul = function (a, b) { var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff; return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0); };
  function ideesVivantes() {
    var bloc = document.querySelector('.idees[data-idees]');
    if (!bloc) return;
    var liste = bloc.querySelector('.idees-liste'), titre = bloc.querySelector('.idees-titre');
    var pool; try { pool = JSON.parse(bloc.getAttribute('data-idees')); } catch (e) { return; }
    if (!liste || !pool || pool.length < 5) return;
    var gouts = lireGouts(), mois = new Date().getMonth(), saison = mois === 10 || mois === 11;
    var creneau = Math.floor(Date.now() / (3 * 3600 * 1000));
    // la pièce la plus regardée fait partie de la graine : si les goûts changent, les idées suivent
    var prefere = Object.keys(gouts).sort(function (a, b) { return gouts[b] - gouts[a]; })[0] || '';
    var graine = creneau * 31; for (var c = 0; c < prefere.length; c++) graine = (graine * 33 + prefere.charCodeAt(c)) >>> 0;
    var alea = hasard(graine), vues = {}, pause = false, place = 0;
    function poids(x) {
      var p = 1;
      (x.cats || []).forEach(function (c) { p += Math.min(4, gouts[c] || 0) * .8; });
      if (saison && x.saison) p += 1.5;
      if (vues[x.q]) p *= .3;  // ce qui a déjà été montré revient moins souvent
      return p;
    }
    function tirer(exclus) {
      var choix = pool.filter(function (x) { return exclus.indexOf(x.q) < 0; });
      if (!choix.length) return null;
      var total = 0; choix.forEach(function (x) { total += poids(x); });
      var r = alea() * total;
      for (var i = 0; i < choix.length; i++) { r -= poids(choix[i]); if (r <= 0) return choix[i]; }
      return choix[choix.length - 1];
    }
    function trouver(q) { return pool.filter(function (x) { return x.q === q; })[0]; }
    function bouton(x) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.q = x.q; if (x.piece) b.dataset.piece = x.piece; if (x.ids) b.dataset.ids = x.ids.join(' '); b.textContent = x.q; vues[x.q] = 1; return b;
    }
    function retenir() {
      try { localStorage.setItem('am_idees', JSON.stringify({ c: creneau, p: prefere, q: [].map.call(liste.children, function (b) { return b.dataset.q; }) })); } catch (e) {}
    }
    // ce qui était à l'écran pendant ce créneau, sinon un nouveau tirage
    var montres = [];
    try {
      var m = JSON.parse(localStorage.getItem('am_idees') || 'null');
      if (m && m.c === creneau && m.p === prefere && m.q) montres = m.q.filter(function (q) { return trouver(q); }).slice(0, 4);
    } catch (e) {}
    while (montres.length < 4) { var x = tirer(montres); if (!x) break; montres.push(x.q); }
    liste.innerHTML = '';
    montres.forEach(function (q) { liste.appendChild(bouton(trouver(q))); });
    retenir();
    bloc.addEventListener('mouseenter', function () { pause = true; });
    bloc.addEventListener('mouseleave', function () { pause = false; });
    var calme = 0;  // après un toucher ou un clic, les idées ne bougent plus pendant 15 s (le doigt ne tombe pas sur une autre)
    bloc.addEventListener('pointerdown', function () { calme = Date.now(); });
    bloc.addEventListener('touchstart', function () { calme = Date.now(); }, { passive: true });
    var champ = bloc.parentNode.querySelector('input'), changements = 0;
    function tourner() {
      if (pause || Date.now() - calme < 15000 || document.hidden || (champ && document.activeElement === champ) || bloc.contains(document.activeElement)) return;
      var actuels = [].map.call(liste.children, function (b) { return b.dataset.q; });
      var x = tirer(actuels); if (!x) return;
      var vieux = liste.children[place % liste.children.length]; place++;
      if (!vieux) return;
      changements++;
      if (titre && changements === 4 && titre.textContent !== 'Et pourquoi pas…') {
        titre.classList.add('sort'); setTimeout(function () { titre.textContent = 'Et pourquoi pas…'; titre.classList.remove('sort'); }, 350);
      }
      vieux.classList.add('sort');
      setTimeout(function () {
        var b = bouton(x); b.classList.add('entre'); liste.replaceChild(b, vieux); retenir();
        requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.remove('entre'); }); });
      }, 350);
    }
    // au plus 6 changements par visite (environ 1 minute) : pas de mouvement sans fin
    var rotation = setInterval(function () { if (changements >= 6) { clearInterval(rotation); return; } tourner(); }, 8000);
  }


  /* ---------- Page À propos : « Comment naît un look » en cinématique (09/11/2026, en test) ----------
     La scène est collée en haut de l'écran ; le défilement de la page fait avancer une valeur p de 0 à 4 :
     0→1 la planche couchée se redresse, 1→2 elle pivote et laisse place à la pièce, 2→3 le calque se trace,
     3→4 les numéros apparaissent un par un. Toucher une étape fait défiler jusqu'à elle.
     Choix de l'exemple (10/11/2026, demande d'AIRKATE : plus de petites arches pour choisir, pas de changement au
     rechargement) : si le visiteur vient de regarder un look qui a sa démonstration, c'est celui-là (« voilà comment
     est né ce look ») ; sinon un tirage pondéré par les pièces qu'il a regardées (clé « am_gouts »), le même pendant
     tout un créneau de 3 heures. Le choix est retenu (clé « am_atelier2 ») : recharger la page montre le même exemple.
     Il change seulement quand la démonstration recommence (on remonte au début après l'avoir vue jusqu'aux numéros).
     Défilement plus régulier : la scène suit la page avec un léger amorti (elle rattrape le défilement en douceur
     au lieu de sauter quand le doigt lance la page), et les mesures sont lues une seule fois. */
  function demoAtelier() {
    var s = document.querySelector('.cine[data-atelier]');
    if (!s) return;
    var d; try { d = JSON.parse(s.getAttribute('data-atelier')); } catch (e) { return; }
    var V = d.variantes || []; if (!V.length) return;
    var pas = [].slice.call(s.querySelectorAll('.cine-pas')), textes = [].slice.call(s.querySelectorAll('.cine-etape'));
    var planche = s.querySelector('.cine-planche'), decor = s.querySelector('.cine-decor');
    var imgP = planche.querySelector('img'), imgD = decor.querySelector('img'), calque = s.querySelector('.couche-calque'), etiq = s.querySelector('.couche-etiquettes');
    var couche = s.querySelector('.couche-numeros'), balai = s.querySelector('.cine-balayage'), zone = s.querySelector('.atelier-article');
    var lienLook = s.querySelector('.atelier-lien'), cadre = s.querySelector('.cine-cadre');
    var v = null, iv = 0, choisi = 1, etape = 0, attente = false, choixManuel = false, vuJusquauBout = false;
    var pAff = 0, mesures = null;  // position affichée (amortie) et mesures en cache
    var traits = [];
    function pousser(tr, t) {  // trait de mesure tracé à t (0 → 1) ; rien du tout tant que t = 0
      tr.g.style.opacity = t > 0 ? 1 : 0;
      tr.l.setAttribute('x2', tr.x1 + (tr.x2 - tr.x1) * t); tr.l.setAttribute('y2', tr.y1 + (tr.y2 - tr.y1) * t);
      if (tr.b2) tr.b2.style.opacity = t > .97 ? 1 : 0;
      tr.g.classList.toggle('vu', t > .95);
      if (tr.e) tr.e.classList.toggle('vu', t > .95);
    }
    // étiquettes des mesures : jamais coupées par le bord de l'arche (10/11/2026)
    function caleEtiquettes() {
      if (!etiq) return;
      var W = etiq.offsetWidth; if (!W) return;
      [].forEach.call(etiq.children, function (el) {
        el.style.marginLeft = '0px';
        var g = el.offsetLeft, l = el.offsetWidth, m = 8;
        var gauche = g + (el.classList.contains('e-gauche') ? -l - 12 : el.classList.contains('e-droite') ? 12 : -l / 2);
        var dx = gauche < m ? m - gauche : (gauche + l > W - m ? W - m - gauche - l : 0);
        el.style.marginLeft = dx + 'px';
      });
    }
    // numéros de la démonstration : taille selon la largeur de l'image, jamais coupés au bord, écartés s'ils se touchent (10/11/2026)
    function placerPastilles() {
      var W = couche.offsetWidth, H = couche.offsetHeight;
      if (!W || !v) return;
      var t = Math.max(20, Math.min(30, Math.round(W * .08))), m = t / 2 + 2;
      couche.style.setProperty('--pt', t + 'px');
      var pts = v.articles.map(function (a) { return { x: a.pos[0] / 100 * W, y: a.pos[1] / 100 * H }; });
      for (var passe = 0; passe < 6; passe++) {
        for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) {
          var dx = pts[j].x - pts[i].x, dy = pts[j].y - pts[i].y, dd = Math.sqrt(dx * dx + dy * dy) || .01, min = t * 1.08;
          if (dd < min) { var k = (min - dd) / 2 / dd; pts[i].x -= dx * k; pts[i].y -= dy * k; pts[j].x += dx * k; pts[j].y += dy * k; }
        }
        pts.forEach(function (q) { q.x = Math.max(m, Math.min(W - m, q.x)); q.y = Math.max(m, Math.min(H - m, q.y)); });
      }
      [].forEach.call(couche.children, function (b, i) { b.style.left = pts[i].x + 'px'; b.style.top = pts[i].y + 'px'; });
    }
    function echap(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function borne(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function adoucir(t) { return 1 - Math.pow(1 - t, 3); }  // départ vif, arrivée douce
    function fiche() {
      var a = v.articles[choisi - 1];
      zone.innerHTML = '<div class="atelier-fiche"><img src="' + RACINE + echap(a.img) + '" alt="" width="60" height="60">'
        + '<div><p class="atelier-fiche-nom">' + a.n + '. ' + echap(a.nom) + '</p>'
        + '<p class="atelier-fiche-prix">' + (a.prix ? echap(a.prix) + ' · ' : '') + '<a href="' + RACINE + echap(v.lien) + '#article-' + a.n + '">Voir l\'article</a></p></div></div>';
      [].forEach.call(couche.children, function (b, i) { b.classList.toggle('actif', i + 1 === choisi); });
    }
    function charger(k) {
      iv = (k + V.length) % V.length; v = V[iv]; choisi = 1; choixManuel = false;
      try { localStorage.setItem('am_atelier2', JSON.stringify({ c: creneau, d: vu, look: v.look })); } catch (e) {}
      imgP.src = RACINE + v.planche; imgP.style.background = v.fond;
      imgD.src = RACINE + v.image; imgD.alt = v.alt;
      calque.innerHTML = v.calque;
      if (etiq) etiq.innerHTML = v.etiquettes || '';
      // chaque trait garde ses deux bouts : il pousse en déplaçant son 2e bout (plus fiable sur iPhone que les pointillés)
      traits = [].map.call(calque.querySelectorAll('.cote'), function (g, i) {
        var l = g.querySelector('.cote-trait'), b = g.querySelectorAll('line:not(.cote-trait)');
        return { g: g, l: l, b1: b[0], b2: b[1], e: etiq ? etiq.children[i] : null, x1: +l.getAttribute('x1'), y1: +l.getAttribute('y1'), x2: +l.getAttribute('x2'), y2: +l.getAttribute('y2') };
      });
      caleEtiquettes();
      if (lienLook) { lienLook.href = RACINE + v.lien; lienLook.textContent = v.titre; }
      couche.innerHTML = ''; zone.innerHTML = '';
      v.articles.forEach(function (a) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pastille'; b.textContent = a.n;
        b.style.left = a.pos[0] + '%'; b.style.top = a.pos[1] + '%';
        b.setAttribute('aria-label', 'Article ' + a.n + ' : ' + a.nom);
        b.addEventListener('click', function () { choisi = a.n; choixManuel = true; fiche(); var f = zone.firstChild; if (f) f.classList.add('vu'); });
        couche.appendChild(b);
      });
      placerPastilles();
      etape = 0; vuJusquauBout = false; pAff = progres(); dessiner(true);
    }
    // changer d'exemple en fondu (la scène s'efface, le nouveau look arrive à la même étape)
    function changerExemple(k) {
      if (!cadre || RM) { charger(k); return; }
      cadre.classList.add('change');
      setTimeout(function () {
        charger(k); cadre.classList.remove('change'); cadre.classList.add('revient');
        setTimeout(function () { cadre.classList.remove('revient'); }, 360);
      }, 300);
    }
    // position dans la section : p de 0 à 4
    function mesurer() {
      var h = window.innerHeight;
      mesures = { haut: s.getBoundingClientRect().top + window.scrollY, seg: Math.max(1, (s.offsetHeight - h) / 4), decor: decor.offsetHeight };
    }
    function progres() {
      if (!mesures) mesurer();
      return borne((window.scrollY - mesures.haut) / mesures.seg, 0, 3.999);
    }
    function dessiner(direct) {
      attente = false;
      var cible = progres();
      // amorti : la scène rattrape le défilement en douceur (pas d'à-coups quand le doigt lance la page)
      pAff = (RM || direct === true) ? cible : pAff + (cible - pAff) * .2;
      if (Math.abs(cible - pAff) < .002) pAff = cible; else demander();
      var p = pAff, k = Math.floor(p) + 1, n = v.articles.length, montres;
      // la démonstration recommence (on est remonté au début après l'avoir vue jusqu'au bout) : exemple suivant
      if (p > 3.4) vuJusquauBout = true;
      if (vuJusquauBout && cible < .08 && V.length > 1) { vuJusquauBout = false; changerExemple(iv + 1); return; }
      if (RM) {
        // mouvement réduit : rien ne tourne ni ne glisse, chaque étape arrive en fondu (transitions CSS)
        planche.style.transform = 'none'; decor.style.transform = 'none';
        planche.style.opacity = k === 1 ? 1 : 0; decor.style.opacity = k >= 2 ? 1 : 0;
        traits.forEach(function (tr) { pousser(tr, 1); });
        calque.style.opacity = k === 3 ? 1 : 0; if (etiq) etiq.style.opacity = calque.style.opacity;
        balai.style.opacity = 0;
        montres = k === 4 ? n : 0;
      } else {
        // 1. la planche se redresse (0→0,7), puis pivote et s'efface (1→1,8)
        var lever = adoucir(borne(p / .7, 0, 1)), tour = adoucir(borne((p - 1) / .8, 0, 1));
        planche.style.transform = 'translateY(' + ((1 - lever) * 10) + '%) rotateX(' + ((1 - lever) * 58) + 'deg) rotateY(' + (-tour * 100) + 'deg) scale(' + (.88 + lever * .12) + ')';
        planche.style.opacity = tour < .55 ? 1 : borne(1 - (tour - .55) / .45, 0, 1);
        // 2. la pièce arrive de l'autre côté
        var arrivee = adoucir(borne((p - 1.15) / .75, 0, 1));
        // léger zoom « loupe » pendant la vérification (10/11/2026 : il monte et redescend en douceur avec le défilement, plus d'un coup)
        var monte = borne((p - 2) / .35, 0, 1), descend = borne((p - 2.75) / .35, 0, 1);
        var loupe = monte * monte * (3 - 2 * monte) * (1 - descend * descend * (3 - 2 * descend));
        decor.style.transform = 'rotateY(' + ((1 - arrivee) * 100) + 'deg) scale(' + (1 + .025 * loupe).toFixed(4) + ')';
        decor.style.opacity = p < 1.15 ? 0 : borne(arrivee * 2, 0, 1);
        // 3. le calque se trace et un trait laiton balaie l'image…
        var trace = borne((p - 2.1) / .6, 0, 1);
        traits.forEach(function (tr, i) { pousser(tr, borne(trace * 2 - i * .6, 0, 1)); });
        // invisible pendant « La pièce » (10/11/2026 : on voyait déjà des bouts de traits sur iPhone),
        // puis s'efface complètement avant les numéros (09/11/2026)
        calque.style.opacity = p < 2.05 ? 0 : borne(1 - (p - 2.88) / .17, 0, 1); if (etiq) etiq.style.opacity = calque.style.opacity;
        var bal = borne((p - 2) / .85, 0, 1);
        balai.style.opacity = bal > 0 && bal < 1 ? .9 : 0; balai.style.transform = 'translate3d(0,' + (bal * (mesures.decor - 2)) + 'px,0)';
        // 4. les numéros apparaissent un par un
        montres = Math.round(borne((p - 3.05) / .55, 0, 1) * n);
      }
      [].forEach.call(couche.children, function (b, i) { b.classList.toggle('vu', i < montres); });
      if (montres >= n && !choixManuel) { choisi = 1; }
      if (k !== etape) {
        etape = k; s.setAttribute('data-etape', k);
        textes.forEach(function (t) { t.classList.toggle('actif', +t.dataset.etape === k); });
        if (k === 4) { fiche(); } else { zone.innerHTML = ''; }
      }
      if (k === 4) { var f = zone.firstChild; if (f) f.classList.toggle('vu', montres >= Math.min(n, 3)); }
      pas.forEach(function (b, i) {
        b.classList.toggle('actif', i + 1 === k); b.classList.toggle('fait', i + 1 < k);
        b.querySelector('i').style.setProperty('--remplissage', borne(p - i, 0, 1));
      });
    }
    function demander() { if (!attente) { attente = true; requestAnimationFrame(dessiner); } }
    window.addEventListener('scroll', demander, { passive: true });
    window.addEventListener('resize', function () { mesurer(); placerPastilles(); caleEtiquettes(); demander(); });
    window.addEventListener('load', function () { mesurer(); placerPastilles(); caleEtiquettes(); demander(); });
    pas.forEach(function (b) {
      b.addEventListener('click', function () {
        mesurer();
        var k = +b.dataset.etape, y = mesures.haut + (k - 1 + (k === 4 ? .85 : .75)) * mesures.seg;
        window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
      });
    });
    // exemple de cette visite (voir en tête) : le look qu'on vient de regarder, sinon un tirage selon les goûts, stable 3 h
    var creneau = Math.floor(Date.now() / (3 * 3600 * 1000)), vu = null, retenu = null;
    try { vu = localStorage.getItem('am_dernier_look'); retenu = JSON.parse(localStorage.getItem('am_atelier2') || 'null'); } catch (e) {}
    function rang(id) { for (var k = 0; k < V.length; k++) if (V[k].look === id) return k; return -1; }
    var depart = -1;
    if (retenu && retenu.c === creneau && retenu.d === vu) depart = rang(retenu.look);  // rien n'a changé : même exemple
    if (depart < 0 && vu) depart = rang(vu);                                              // le look qu'on vient de regarder
    if (depart < 0) {
      var gouts = lireGouts(), r = hasard(creneau * 7 + 3)(), total = 0;
      var poids = V.map(function (x) { var w = 1; (x.cats || []).forEach(function (c) { w += (gouts[c] || 0); }); total += w; return w; });
      r *= total; depart = V.length - 1;
      for (var k = 0; k < V.length; k++) { r -= poids[k]; if (r <= 0) { depart = k; break; } }
    }
    charger(depart);
  }

  /* ---------- Accueil : bandeau d'introduction (08/11/2026, interactif le 09/11/2026) ----------
     Arches des 5 derniers looks en éventail 3D ; sur l'arche de devant, 3 numéros s'allument l'un après l'autre
     avec l'article et son prix, puis l'éventail passe au look suivant.
     Interactif : glisser du doigt (ou de la souris) fait tourner l'éventail en suivant le doigt ; toucher une arche
     de côté l'amène devant ; toucher celle de devant ouvre le look ; flèches et points pour choisir.
     Le défilement automatique reprend 7 s après le dernier geste ; il s'arrête après 2 tours.
     Mouvement réduit : pas de rotation automatique en 3D, le passage d'un look à l'autre se fait en fondu
     (le glisser suit toujours le doigt, c'est permis par les recommandations d'Apple). */
  function introAccueil() {
    var s = document.querySelector('.intro[data-intro]');
    if (!s) return;
    var d; try { d = JSON.parse(s.getAttribute('data-intro')); } catch (e) { return; }
    var arches = [].slice.call(s.querySelectorAll('.intro-arche')), scene = s.querySelector('.intro-scene'), boite = s.querySelector('.intro-arches');
    var bulle = s.querySelector('.intro-bulle'), bN = s.querySelector('.intro-bulle-n'), bNom = s.querySelector('.intro-bulle-nom'), bPrix = s.querySelector('.intro-bulle-prix');
    var points = [].slice.call(s.querySelectorAll('.intro-point')), astuce = s.querySelector('.intro-astuce');
    var n = arches.length, avant = 0, num = 0, autos = 0, minuteur = null, reprise = null, survol = false, geste = 0;
    var anciens = arches.map(function () { return null; });
    if (!n) return;
    function borne(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function decalage(i, f) {  // position de l'arche i par rapport à celle de devant (… -2 -1 0 1 2 …), f = glissement en cours
      var o = i - avant - (f || 0);
      while (o > n / 2) o -= n;
      while (o < -n / 2) o += n;
      return o;
    }
    function placer(f, sansTransition) {
      var etroit = scene.offsetWidth < 600, pasX = etroit ? 30 : 32;  // 28/11 : 30 et 32 (au lieu de 46 et 40) pour que l'éventail entier tienne dans sa zone
      arches.forEach(function (a, i) {
        var o = decalage(i, f), ab = Math.abs(o);
        // une arche qui passe d'un bout à l'autre de l'éventail ne doit pas traverser la scène : elle réapparaît en fondu
        var saut = anciens[i] !== null && Math.abs(o - anciens[i]) > 2.5;
        anciens[i] = o;
        if (saut && !sansTransition) {
          a.style.transition = 'none'; a.style.opacity = 0;
          poser(a, o, ab, pasX); void a.offsetWidth; a.style.transition = '';
          a.style.opacity = ab > 2.4 ? 0 : 1;
          return;
        }
        poser(a, o, ab, pasX);
        a.style.opacity = borne(3 - ab, 0, 1);
      });
      points.forEach(function (b, i) { if (i === avant) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    function poser(a, o, ab, pasX) {
      a.style.transform = 'translate(-50%, -50%) translateX(' + (o * pasX) + '%) translateZ(' + (-Math.min(ab, 2.5) * 150) + 'px) rotateY(' + (-borne(o, -2.5, 2.5) * 24) + 'deg)';
      a.style.zIndex = Math.round(10 - ab * 2); a.style.filter = 'brightness(' + (1 - Math.min(ab, 2) * .1) + ') saturate(' + (1 - Math.min(ab, 2) * .15) + ')';
    }
    function montrerNumero() {
      var look = d[avant], x = look && look.numeros[num];
      if (!x) return;
      var carte = arches[avant].getBoundingClientRect(), base = scene.getBoundingClientRect();
      if (!carte.width) return;
      var px = carte.left - base.left + carte.width * x.pos[0] / 100, py = carte.top - base.top + carte.height * x.pos[1] / 100;
      bN.textContent = x.n; bNom.textContent = x.nom.length > 46 ? x.nom.slice(0, 44) + '…' : x.nom; bPrix.textContent = x.prix;
      var droite = px > base.width * .55;  // la bulle part du numéro, vers l'intérieur de la scène
      bulle.style.flexDirection = droite ? 'row-reverse' : 'row';
      var largeur = bulle.offsetWidth || 220;
      bulle.style.left = borne(droite ? px - largeur + 15 : px - 15, 6, base.width - largeur - 6) + 'px'; bulle.style.top = borne(py - 15, 6, base.height - 50) + 'px';
      bulle.classList.add('vu');
    }
    function cacherBulle() { bulle.classList.remove('vu'); }
    // aller au look k (geste, flèche, point ou défilement automatique)
    function aller(k, auto) {
      clearTimeout(minuteur);
      k = ((k % n) + n) % n; num = 0; cacherBulle();
      if (RM && k !== avant) {  // mouvement réduit : fondu
        boite.classList.add('fondu');
        setTimeout(function () { avant = k; placer(0, true); retenir(); boite.classList.remove('fondu'); }, 300);
        minuteur = setTimeout(function () { montrerNumero(); planifier(); }, 900);
        return;
      }
      avant = k; placer(); retenir();
      minuteur = setTimeout(function () { montrerNumero(); planifier(); }, 1000);
    }
    // défilement automatique : 3 numéros par look, puis look suivant ; arrêt après 2 tours
    function planifier() {
      clearTimeout(minuteur);
      minuteur = setTimeout(function etape() {
        if (survol || document.hidden || Date.now() - geste < 7000) { minuteur = setTimeout(etape, 1200); return; }
        num++;
        if (num < d[avant].numeros.length) { cacherBulle(); setTimeout(montrerNumero, 260); planifier(); return; }
        if (++autos >= n * 2) { num = d[avant].numeros.length - 1; return; }  // fin : le dernier état reste à l'écran
        aller(avant + 1, true);
      }, 2600);
    }
    function toucher() {  // un geste de la personne : l'automatique attend 7 s
      geste = Date.now();
      if (astuce) astuce.classList.add('cache');
    }

    // --- glisser au doigt / à la souris : l'éventail suit le geste ---
    var depart = null, f = 0, bouge = false, pasPx = 1;
    function debut(x, y) { depart = { x: x, y: y, t: Date.now() }; bouge = false; f = 0; pasPx = Math.max(60, arches[avant].offsetWidth * (scene.offsetWidth < 600 ? .30 : .32)); }
    function mouvement(x, y, ev) {
      if (!depart) return;
      var dx = x - depart.x, dy = y - depart.y;
      if (!bouge) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) { depart = null; return; }  // geste vertical : on laisse la page défiler
        bouge = true; toucher(); clearTimeout(minuteur); cacherBulle();
        boite.classList.add('tire'); scene.classList.add('tire');
      }
      if (ev && ev.cancelable) ev.preventDefault();
      f = borne(-dx / pasPx, -1.6, 1.6);
      placer(f, true);
    }
    function fin() {
      if (!depart) return;
      var vite = bouge && Math.abs(f) / Math.max(1, Date.now() - depart.t) > .0025;
      depart = null;
      boite.classList.remove('tire'); scene.classList.remove('tire');
      if (!bouge) return;
      var pas = Math.abs(f) > .5 ? Math.round(f) : (Math.abs(f) > .18 || vite ? (f > 0 ? 1 : -1) : 0);
      var cible = avant + pas;
      // repartir de la position glissée pour que l'arche finisse son mouvement en douceur
      arches.forEach(function (a, i) { anciens[i] = decalage(i, f); });
      avant = ((cible % n) + n) % n; num = 0; placer(); retenir();
      clearTimeout(minuteur); minuteur = setTimeout(function () { montrerNumero(); planifier(); }, 900);
      setTimeout(function () { bouge = false; }, 60);
    }
    if (window.PointerEvent) {
      scene.addEventListener('pointerdown', function (ev) { if (ev.pointerType === 'mouse' && ev.button !== 0) return; debut(ev.clientX, ev.clientY); });
      window.addEventListener('pointermove', function (ev) { mouvement(ev.clientX, ev.clientY, ev); });
      window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
    } else {
      scene.addEventListener('touchstart', function (ev) { var t = ev.touches[0]; debut(t.clientX, t.clientY); }, { passive: true });
      scene.addEventListener('touchmove', function (ev) { var t = ev.touches[0]; mouvement(t.clientX, t.clientY, ev); }, { passive: false });
      scene.addEventListener('touchend', fin);
    }
    // iOS : empêcher la page de bouger pendant qu'on fait glisser l'éventail de côté
    scene.addEventListener('touchmove', function (ev) { if (bouge && ev.cancelable) ev.preventDefault(); }, { passive: false });
    scene.addEventListener('dragstart', function (ev) { ev.preventDefault(); });

    // toucher une arche : de côté -> elle vient devant ; devant -> ouvre le look (sauf juste après un glisser)
    arches.forEach(function (a, i) {
      a.addEventListener('click', function (ev) {
        if (bouge) { ev.preventDefault(); return; }
        if (i !== avant) { ev.preventDefault(); toucher(); aller(i); }
      });
    });
    s.querySelectorAll('.intro-fleche').forEach(function (b) {
      b.addEventListener('click', function () { toucher(); aller(avant + (+b.dataset.sens)); });
    });
    points.forEach(function (b, i) { b.addEventListener('click', function () { toucher(); if (i !== avant) aller(i); }); });
    var choixBloc = s.querySelector('.intro-choix');
    if (choixBloc) choixBloc.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); toucher(); aller(avant + 1); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); toucher(); aller(avant - 1); }
    });
    scene.addEventListener('mouseenter', function () { survol = true; });
    scene.addEventListener('mouseleave', function () { survol = false; });
    window.addEventListener('resize', function () { placer(0, true); if (bulle.classList.contains('vu')) montrerNumero(); });
    // le bouton « Commencer à s'inspirer » descend en douceur jusqu'aux looks
    var b = s.querySelector('.intro-bouton'), cible = document.getElementById('les-looks');
    if (b && cible) b.addEventListener('click', function (ev) { ev.preventDefault(); cible.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); });
    // look de départ (10/11/2026, demande d'AIRKATE) : plus toujours le dernier publié. Tirage selon les pièces regardées
    // (« am_gouts », sans le look qu'on vient de quitter), le même pendant un créneau de 3 h. Le look à l'écran est
    // retenu (« am_intro ») : recharger la page remontre le même. Le défilement automatique continue comme avant.
    var creneauI = Math.floor(Date.now() / (3 * 3600 * 1000)), memo = null, vuI = null;
    try { memo = JSON.parse(localStorage.getItem('am_intro') || 'null'); vuI = localStorage.getItem('am_dernier_look'); } catch (e) {}
    function retenir() { try { localStorage.setItem('am_intro', JSON.stringify({ c: creneauI, look: d[avant].id })); } catch (e) {} }
    var dep = -1;
    if (memo && memo.c === creneauI) d.forEach(function (x, k) { if (x.id === memo.look) dep = k; });
    if (dep < 0) {
      var gI = lireGouts(), totalI = 0;
      var poidsI = d.map(function (x) { var w = x.id === vuI ? 0 : 1; if (w) (x.cats || []).forEach(function (c) { w += (gI[c] || 0); }); totalI += w; return w; });
      var rI = hasard(creneauI * 11 + 5)() * totalI; dep = 0;
      for (var kI = 0; kI < d.length; kI++) { rI -= poidsI[kI]; if (rI < 0) { dep = kI; break; } }
    }
    avant = dep; retenir();
    var imDep = arches[dep] && arches[dep].querySelector('img');
    if (imDep) { imDep.loading = 'eager'; try { imDep.fetchPriority = 'high'; } catch (e) {} }
    // entrée : les arches partent d'une pile et s'ouvrent en éventail, à chaque arrivée sur l'accueil (test 13 : l'accueil
    // s'affiche sans transition de page, donc plus de « double chargement »)
    if (RM) { placer(0, true); minuteur = setTimeout(function () { montrerNumero(); planifier(); }, 600); return; }
    requestAnimationFrame(function () { requestAnimationFrame(function () { placer(); }); });
    minuteur = setTimeout(function () { montrerNumero(); planifier(); }, 1300);
  }

  /* ---------- Page À propos : mur d'arches de tous les looks (09/11/2026) ----------
     Il défile tout seul en CSS ; pause au survol, au toucher (8 s) et avec le bouton. */
  function murLooks() {
    var m = document.querySelector('.mur');
    if (!m) return;
    var b = m.querySelector('.mur-pause'), t = null;
    if (b) b.addEventListener('click', function () {
      var p = m.classList.toggle('pause'); b.setAttribute('aria-pressed', p ? 'true' : 'false');
      b.setAttribute('aria-label', p ? 'Reprendre le défilement des looks' : 'Mettre en pause le défilement des looks');
    });
    m.addEventListener('touchstart', function () {
      if (m.classList.contains('pause')) return;
      m.classList.add('touche'); clearTimeout(t); t = setTimeout(function () { m.classList.remove('touche'); }, 8000);
    }, { passive: true });
  }

  /* ---------- Barre du haut fixe (10/11/2026, 4e version, choix final d'AIRKATE à 00 h 33) ----------
     L'en-tête (logo, « Comment naît un look », Pinterest, Rechercher, Menu) reste fixé en haut de l'écran sur toutes
     les pages. Pour éviter la « double barre », il remonte (animation douce) dès que la barre des pièces de l'accueil
     (Tout, Noël, Salon…) arrive en haut, et revient quand on remonte au-dessus d'elle. Page À propos : il se range
     pendant la démonstration, qui a besoin de tout l'écran. */
  function decalEntete() {
    var e = document.querySelector('header.entete');
    return e && !e.classList.contains('range') ? e.offsetHeight : 0;
  }
  function enteteCollante() {
    var e = document.querySelector('header.entete');
    if (!e) return;
    var barrePieces = document.querySelector('.filtres'), cine = document.querySelector('.cine'), repere = null, attente = false, etat = null;
    if (barrePieces) {  // repère invisible à la place normale de la barre des pièces (elle colle en haut, lui non)
      repere = document.createElement('div'); repere.setAttribute('aria-hidden', 'true'); repere.style.cssText = 'height:0;margin:0;padding:0';
      barrePieces.parentNode.insertBefore(repere, barrePieces);
    }
    function verifier() {
      attente = false;
      var h = e.offsetHeight, range = false;
      if (repere && repere.isConnected && repere.getBoundingClientRect().top <= h + 2) range = true;
      if (cine) { var r = cine.getBoundingClientRect(); if (r.top < h && r.bottom > window.innerHeight * .5) range = true; }
      var cl = document.documentElement.classList;
      if (cl.contains('menu-actif') || cl.contains('recherche-active')) range = etat === null ? false : etat;
      e.classList.toggle('ombre', window.scrollY > 4 && !range);
      if (range === etat) return;
      etat = range; e.classList.toggle('range', range);
      document.documentElement.style.setProperty('--decal-entete', range ? '0px' : h + 'px');
    }
    function demander() { if (!attente) { attente = true; requestAnimationFrame(verifier); } }
    window.addEventListener('scroll', demander, { passive: true });
    window.addEventListener('resize', function () { etat = null; demander(); });
    verifier();
  }

  function hautDePage() {
    if (!document.querySelector('main .look') || location.hash || /[?&]amazon=/.test(location.search)) return;
    var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    if (nav && nav.type !== 'navigate') return;  // rechargement, retour arrière : le navigateur garde la position
    window.scrollTo(0, 0);
  }

  /* Numéros du look qui apparaissent l'un après l'autre, vite, dans un ordre mélangé (test 16, demande d'AIRKATE :
     « ratatata », comme dans « Comment naît un look »), au lieu de tous d'un coup. */
  function apparitionPastilles(main, delai) {
    var ps = [].slice.call(main.querySelectorAll('.scene .pastille'));
    if (RM || !ps.length || !ps[0].animate) return;
    for (var k = ps.length - 1; k > 0; k--) { var r = Math.floor(Math.random() * (k + 1)), t = ps[k]; ps[k] = ps[r]; ps[r] = t; }
    ps.forEach(function (p, i) {
      p.animate([{ opacity: 0, transform: 'translate(-50%, -50%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1.12)', offset: .7 }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }],
        { duration: 360, delay: (delai || 0) + Math.floor(i / 2) * 60 + (i % 2) * 22, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'backwards' });
    });
  }

  // pages de look : on retient les pièces regardées (pour les idées de l'accueil)
  function noterLook() {
    var ordre = document.querySelector('main #looks-ordre');
    if (!ordre || !document.querySelector('main .look')) return;
    try {
      var dd = JSON.parse(ordre.textContent), idl = location.pathname.split('/').pop().replace(/\.html$/, '');
      dd.looks.forEach(function (l) { if (l.id === idl) { noterGouts(l.cats); try { localStorage.setItem('am_dernier_look', idl); } catch (e) {} } });
    } catch (e) {}
  }

  /* ---------- Navigation douce grille ⇄ look (test 15, 10/11/2026, 22 h) ----------
     Demande d'AIRKATE : une belle animation partout, même sur son iPhone 12. La transition de page du navigateur
     assombrissait l'écran sur les iPhone moins récents ; ici, c'est le site qui fait le passage dans la même page :
     - toucher une carte : la page du look (préchargée) remplace la grille, l'image part de la carte et s'agrandit
       jusqu'à sa place (animation légère : seulement déplacement/agrandissement et fondu) ;
     - « Tous les looks » (ou « Tous les looks Noël »…) et le bouton retour : la grille revient telle qu'on l'a laissée
       (même pièce) et l'image repart se poser sur sa carte ;
     - l'adresse change comme une vraie page (Google, partage, statistiques) ; le bouton « suivant » du navigateur marche.
     Toute autre navigation (logo, menu, look voisin…) reste une page classique. En cas de souci : page classique. */
  function navigationDouce() {
    if (!window.history || !history.pushState || !window.fetch || !window.Promise) return;
    var maison = null, enCours = false, absolu = false, lookAffiche = null;
    function grilleAffichee() { return !!document.getElementById('grille'); }
    function visible(r) { return r && r.width > 0 && r.bottom > 0 && r.top < innerHeight; }
    function absolutiser() {  // en-tête, menu, pied : liens rendus absolus avant de changer d'adresse sans recharger
      if (absolu) return; absolu = true;
      document.querySelectorAll('a[href], img[src], form[action]').forEach(function (el) {
        if (el.closest('main')) return;
        var att = el.tagName === 'IMG' ? 'src' : el.tagName === 'FORM' ? 'action' : 'href', v = el.getAttribute(att);
        if (!v || v.charAt(0) === '#' || /^[a-z][a-z0-9+.-]*:/i.test(v) || v.slice(0, 2) === '//') return;
        el.setAttribute(att, new URL(v, location.href).href);
      });
      try { history.scrollRestoration = 'manual'; } catch (e) {}
    }
    function racine(r, accueil) {
      RACINE = r; document.documentElement.setAttribute('data-racine', r);
      if (accueil) document.documentElement.setAttribute('data-page', 'accueil'); else document.documentElement.removeAttribute('data-page');
      document.documentElement.classList.remove('arrivee');
    }
    function attendre(an) { return new Promise(function (ok) { if (!an) return ok(); an.onfinish = function () { ok(); }; an.oncancel = function () { ok(); }; }); }
    function fondu(el, de, a, duree, delai) {
      if (RM || !el.animate) { el.style.opacity = a === 1 ? '' : String(a); return Promise.resolve(); }
      var an = el.animate([{ opacity: de }, { opacity: a }], { duration: duree, delay: delai || 0, easing: 'ease-out', fill: 'both' });
      return attendre(an).then(function () { el.style.opacity = a === 1 ? '' : String(a); an.cancel(); });
    }
    function volant(src, r, rayon) {
      var v = document.createElement('div'), im = document.createElement('img');
      v.className = 'volant'; v.setAttribute('aria-hidden', 'true');
      v.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:' + rayon;
      im.src = src; im.alt = ''; v.appendChild(im); document.body.appendChild(v);
      return v;
    }
    // test 16 (10/11/2026, 22 h 30) : plus fluide. 1) La vignette part TOUT DE SUITE vers sa place prévue (on connaît
    // la place de l'image sur la page d'un look : mesurée la dernière fois, sinon calculée) au lieu d'attendre immobile
    // pendant que la page change ; 2) quand la vraie place est mesurée, elle corrige sa route sans s'arrêter ;
    // 3) l'animation tourne à part du travail de la page (elle ne saccade pas pendant le changement) ;
    // 4) la barre du haut et la barre des pièces changent en fondu, sans glisser (c'était le « tac vers le haut »).
    var DUREE_VOL = 620, COURBE_VOL = 'cubic-bezier(.22, .9, .26, 1)';
    function lancerVol(v, vers, rayon, duree, courbe) {  // de là où la vignette est à l'écran jusqu'à « vers »
      var de = v.getBoundingClientRect();
      v.getAnimations().forEach(function (a) { a.cancel(); });
      v.style.left = vers.left + 'px'; v.style.top = vers.top + 'px'; v.style.width = vers.width + 'px'; v.style.height = vers.height + 'px';
      if (rayon) v.style.borderRadius = rayon;
      var t = 'translate(' + (de.left - vers.left) + 'px,' + (de.top - vers.top) + 'px) scale(' + (de.width / vers.width) + ',' + (de.height / vers.height) + ')';
      v._vol = { debut: performance.now(), duree: duree, vers: vers };
      v._fin = attendre(v.animate([{ transform: t }, { transform: 'none' }], { duration: duree, easing: courbe || COURBE_VOL, fill: 'both' }));
      return v._fin;
    }
    function corrigerVol(v, vraie, rayon) {  // la vraie place est connue : on ne relance que si l'estimation était fausse
      var e = v._vol && v._vol.vers;
      if (e && Math.abs(e.left - vraie.left) < 2 && Math.abs(e.top - vraie.top) < 2 && Math.abs(e.width - vraie.width) < 2) return v._fin;
      var reste = v._vol ? Math.max(300, v._vol.duree - (performance.now() - v._vol.debut)) : DUREE_VOL;
      return lancerVol(v, vraie, rayon, reste, 'cubic-bezier(.25, .8, .3, 1)');
    }
    function rect(l, t, w, h) { return { left: l, top: t, width: w, height: h }; }
    function placeSceneEstimee() {  // où sera l'image en haut de la page d'un look
      try {
        var m = JSON.parse(sessionStorage.getItem('am_scene') || 'null');
        if (m && m.w === innerWidth && m.h === innerHeight) return m.r;
      } catch (e) {}
      var w = Math.min(innerWidth - 32, (innerHeight - 40) * 2 / 3);
      if (innerWidth >= 900) w = Math.min((Math.min(innerWidth, 1240) - 120) / 2, (innerHeight - 130) * 2 / 3);
      return rect(innerWidth >= 900 ? Math.max(24, (innerWidth - Math.min(innerWidth, 1240)) / 2 + 40) : (innerWidth - w) / 2, 110, w, w * 1.5);
    }
    function retenirScene(sc) {  // la vraie place, pour la prochaine fois
      if (!sc || window.scrollY > 2) return;
      var r = sc.getBoundingClientRect();
      if (r.width) try { sessionStorage.setItem('am_scene', JSON.stringify({ w: innerWidth, h: innerHeight, r: rect(r.left, r.top, r.width, r.height) })); } catch (e) {}
    }
    function passage(oui) { document.documentElement.classList.toggle('passage', oui); }
    function compter() { if (!exclu() && window.goatcounter && window.goatcounter.count) try { window.goatcounter.count({ path: location.pathname }); } catch (e) {} }
    function plusTard(f) { requestAnimationFrame(function () { setTimeout(f, 0); }); }

    function allerAuLook(carte, url, depuisHistorique) {
      enCours = true; absolutiser(); passage(true);
      var main = document.querySelector('main'), fig = carte.querySelector('figure'), img = carte.querySelector('img');
      var r0 = fig && fig.getBoundingClientRect(), v = null;
      if (!RM && visible(r0) && img) {
        v = volant(img.currentSrc || img.src, r0, getComputedStyle(fig).borderRadius); fig.style.visibility = 'hidden';
        lancerVol(v, placeSceneEstimee(), '', DUREE_VOL);  // elle part tout de suite
      }
      var page = charger(url);
      Promise.all([page, fondu(main, 1, 0, 170)]).then(function (res) {
        var p = res[0]; if (!p) throw 0;
        maison = { main: main, titre: document.title, y: window.scrollY, carte: r0 };
        if (!depuisHistorique) { history.replaceState({ am: 'accueil' }, '', location.href); history.pushState({ am: 'look', url: url, id: carte.dataset.id }, '', url); }
        racine('../', false); lookAffiche = carte.dataset.id;
        var neuf = p.main.cloneNode(true); neuf.style.opacity = '0';
        main.parentNode.replaceChild(neuf, main);
        if (fig) fig.style.visibility = '';
        document.title = p.titre; window.scrollTo(0, 0);
        var sc0 = neuf.querySelector('.scene img');
        if (sc0 && img && exp('images_legeres')) sc0.style.background = 'url("' + (img.currentSrc || img.src) + '") center / cover';  // la petite image dessous, le temps que la grande arrive
        var sc = neuf.querySelector('.scene'), r1 = sc && sc.getBoundingClientRect(), fins = [fondu(neuf, 0, 1, 340, v ? 60 : 0)];
        retenirScene(sc);
        if (v && visible(r1)) {
          sc.style.visibility = 'hidden';
          fins.push(corrigerVol(v, r1, getComputedStyle(sc).borderRadius).then(function () { sc.style.visibility = ''; apparitionPastilles(neuf, 0); }));
        } else { if (v) fins.push(fondu(v, 1, 0, 200)); apparitionPastilles(neuf, 120); }
        plusTard(function () { noterLook(); initPage(neuf); carrousel(); });  // pendant que l'animation tourne
        return Promise.all(fins).then(function () { if (v) v.remove(); passage(false); enCours = false; compter(); });
      }).catch(function () { location.href = url; });
    }

    function revenirALaGrille() {
      enCours = true; passage(true);
      var main = document.querySelector('main'), m = maison, sc = main.querySelector('.scene'), r1 = sc && sc.getBoundingClientRect(), v = null;
      maison = null;
      if (!RM && visible(r1)) {
        var im = sc.querySelector('img'); v = volant(im.currentSrc || im.src, r1, getComputedStyle(sc).borderRadius); sc.style.visibility = 'hidden';
        var c0 = m.carte;  // la grille revient exactement où on l'a laissée : la carte sera à sa place d'avant, on y va tout de suite
        if (c0 && c0.width) lancerVol(v, rect(c0.left, c0.top, c0.width, c0.height), '', DUREE_VOL);
      }
      var bh = document.querySelector('.haut'); if (bh) bh.classList.remove('visible');
      fondu(main, 1, 0, 170).then(function () {
        racine('', true);
        m.main.style.opacity = '0';
        main.parentNode.replaceChild(m.main, main);
        document.title = m.titre;
        var carte = lookAffiche ? m.main.querySelector('.carte[data-id="' + lookAffiche + '"]') : null;
        if (carte && carte.hidden) carte = null;
        window.scrollTo(0, m.y);  // comme dans une appli : on retrouve la grille exactement comme on l'a quittée
        var fg0 = carte && carte.querySelector('figure'), rv = fg0 && fg0.getBoundingClientRect();
        if (carte && !(rv && rv.top >= 0 && rv.bottom <= innerHeight)) carte.scrollIntoView({ block: 'center' });  // carte hors de l'écran (rare)
        window.dispatchEvent(new Event('scroll'));  // barres du haut réglées avant la première image affichée
        var fins = [fondu(m.main, 0, 1, 340, v ? 60 : 0)], fg = carte && carte.querySelector('figure'), r0 = fg && fg.getBoundingClientRect();
        if (v && visible(r0)) { fg.style.visibility = 'hidden'; fins.push(corrigerVol(v, r0, getComputedStyle(fg).borderRadius).then(function () { fg.style.visibility = ''; })); }
        else if (v) fins.push(fondu(v, 1, 0, 200));
        return Promise.all(fins).then(function () { if (v) v.remove(); lookAffiche = null; passage(false); enCours = false; compter(); });
      }).catch(function () { location.reload(); });
    }

    document.addEventListener('click', function (ev) {
      if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var a = ev.target.closest && ev.target.closest('a');
      if (!a) return;
      if (a.matches('#grille .carte') && grilleAffichee()) {
        ev.preventDefault();
        if (!enCours) allerAuLook(a, a.href, false);
        return;
      }
      if (a.matches('main .retour') && maison && history.state && history.state.am === 'look') {
        ev.preventDefault(); ev.stopPropagation();
        if (!enCours) history.back();
      }
    }, true);

    addEventListener('popstate', function (ev) {
      var s = ev.state;
      if (s && s.am === 'accueil' && maison && !grilleAffichee() && !enCours) { revenirALaGrille(); return; }
      if (s && s.am === 'look' && grilleAffichee() && !enCours) {
        var c = document.querySelector('#grille .carte[data-id="' + s.id + '"]');
        if (c && !c.hidden) { allerAuLook(c, s.url, true); return; }
      }
      if (s && (s.am === 'accueil' || s.am === 'look')) { location.reload(); return; }
      if (document.querySelector('main .look')) location.reload();  // glissement d'un look à l'autre : comme avant
    });
  }

  /* ---------- Logo vivant (21/11/2026) ----------
     « L'atelier s'allume » : à la 1re page de la visite, l'arche est éteinte puis s'allume comme une lampe le soir ;
     ensuite elle « respire » doucement (halo chaud) et un reflet la traverse de temps en temps (CSS).
     Le mètre ruban 3D essayé le même soir a été retiré à la demande d'AIRKATE (« pas très propre »).
     Mouvement réduit demandé par le téléphone : logo fixe. */
  function logoAnime() {
    var svg = document.querySelector('.marque .logo-anime');
    if (!svg) return;
    if (RM) { svg.classList.add('lm-fixe'); return; }
    var premiere = true;
    try { premiere = !sessionStorage.getItem('am_logo'); sessionStorage.setItem('am_logo', '1'); } catch (e) {}
    if (premiere) svg.classList.add('lm-intro');
  }

  // 28/11/2026 : le texte d'aide de la recherche était coupé (« … ou décrivez votr »).
  // On garde la phrase entière quand elle tient dans le champ, sinon une version plus courte qui tient.
  function texteRechercheAjuste() {
    var VERSIONS = ['Une pièce, une couleur… ou décrivez votre idée', 'Une pièce, une couleur ou une idée…', 'Pièce, couleur ou idée…', 'Rechercher…'];
    var champs = document.querySelectorAll('.recherche-champ input');
    if (!champs.length) return;
    var ctx = document.createElement('canvas').getContext('2d');
    function ajuster(input) {
      var micro = input.parentNode.querySelector('.recherche-micro');
      if (micro && micro.classList.contains('ecoute')) return;
      var st = getComputedStyle(input);
      var place = input.clientWidth - parseFloat(st.paddingLeft || 0) - parseFloat(st.paddingRight || 0) - 2;
      if (place <= 0 || !ctx) return;
      ctx.font = st.fontStyle + ' ' + st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily;
      var choix = VERSIONS[VERSIONS.length - 1];
      for (var i = 0; i < VERSIONS.length; i++) { if (ctx.measureText(VERSIONS[i]).width <= place) { choix = VERSIONS[i]; break; } }
      if (input.placeholder !== choix) input.placeholder = choix;
    }
    function tout() { for (var i = 0; i < champs.length; i++) ajuster(champs[i]); }
    if (window.ResizeObserver) { var ro = new ResizeObserver(tout); for (var i = 0; i < champs.length; i++) ro.observe(champs[i]); }
    else window.addEventListener('resize', tout);
    tout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(tout);
  }

  function demarrer() {
    hautDePage(); logoAnime();
    bandeauPinterest(); temoinExclu(); filtres(); menuSite(); rechercheSite(); texteRechercheAjuste(); ideesVivantes(); demoAtelier(); introAccueil(); murLooks(); enteteCollante();
    noterLook(); envies();
    var main = document.querySelector('main');
    if (main) { if (main.querySelector('.look')) { initPage(main); apparitionPastilles(main, 180); } else liensAmazon(main); }
    carrousel();
    navigationDouce();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
