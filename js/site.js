// Gedrag van de pagina: mobiel menu, belbalk onderin, contactformulier.
// Zelfde gedrag als de live Next.js-versie; geen bezoekmeting (de beacon van de live site is hier bewust weggelaten).
(function () {
  var header = document.querySelector('header');
  var btn = header.querySelector('button[aria-label^="Menu"]');
  var path = btn.querySelector('path');
  var nav = header.querySelector('nav');
  var panel = null;

  function build() {
    panel = document.createElement('div');
    panel.className = 'border-t border-cocoa-15 bg-paper px-5 pb-6 pt-2 md:hidden';
    nav.querySelectorAll('a').forEach(function (a) {
      var l = document.createElement('a');
      if (a.getAttribute('href').indexOf('tel:') === 0) {
        l.href = a.getAttribute('href');
        l.className = 'mt-5 flex items-center justify-center gap-2 rounded-full bg-framboos px-5 py-3.5 font-semibold text-paper';
        l.innerHTML = a.querySelector('svg').outerHTML + 'Bel ' + a.textContent.trim();
      } else {
        l.href = a.getAttribute('href');
        l.className = 'block border-b border-cocoa-15 py-4 font-display text-2xl';
        l.textContent = a.textContent;
        l.addEventListener('click', function () { set(false); });
      }
      panel.appendChild(l);
    });
    header.appendChild(panel);
  }
  function set(open) {
    if (open && !panel) build();
    if (panel) panel.hidden = !open;
    btn.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
    path.setAttribute('d', open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16');
  }
  btn.addEventListener('click', function () { set(btn.getAttribute('aria-label') === 'Menu openen'); });

  // Belbalk onderin (mobiel): zichtbaar zodra de hero uit beeld is
  var bar = document.querySelector('main > div.fixed.bottom-0');
  var top = document.getElementById('top');
  if (bar && top && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      var visible = e[0].isIntersecting;
      bar.style.opacity = visible ? 0 : 1;
      bar.style.pointerEvents = visible ? 'none' : 'auto';
    }, { threshold: 0.05 }).observe(top);
  }

  // Contactformulier: verstuurt naar FORM_ENDPOINT (Google Apps Script, zie formulier-apps-script.gs).
  // Leeg endpoint = nog niet gekoppeld: dan geen nepbevestiging, maar een eerlijke melding met het telefoonnummer.
  var FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzv0n1v9rRWPaEXAr-A9ZOyghARQfgpurUrNHemegYnqiSXDsZZY5lU_9XxeWpmXkV8/exec';
  var form = document.querySelector('#bezoek form');
  if (form) {
    var geladen = Date.now();
    var hp = document.createElement('input');
    hp.type = 'text'; hp.name = 'website'; hp.tabIndex = -1; hp.autocomplete = 'off';
    hp.setAttribute('aria-hidden', 'true');
    hp.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.appendChild(hp);
    var knop = form.querySelector('button[type=submit]');
    var melding = document.createElement('p');
    melding.setAttribute('role', 'status');
    melding.className = 'mt-4 rounded-xl bg-linen p-4 text-sm leading-relaxed';
    melding.hidden = true;
    form.appendChild(melding);
    function toon(tekst) { melding.textContent = tekst; melding.hidden = false; }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!FORM_ENDPOINT) { toon('Het formulier is nog niet in gebruik. Bel gerust: 06 22253701.'); return; }
      var data = {
        naam: form.naam.value, contact: form.contact.value, bericht: form.bericht.value,
        website: hp.value, seconden: Math.round((Date.now() - geladen) / 1000)
      };
      knop.disabled = true; knop.textContent = 'Versturen...'; melding.hidden = true;
      fetch(FORM_ENDPOINT, { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'text/plain;charset=utf-8' } })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.ok) throw new Error('fout');
          var p = document.createElement('p');
          p.className = 'mt-5 rounded-xl bg-linen p-5 leading-relaxed';
          p.setAttribute('role', 'status');
          p.textContent = 'Dank u wel voor uw bericht! Christina neemt zo snel mogelijk contact met u op.';
          form.querySelector('div.space-y-4').replaceWith(p); melding.hidden = true;
        })
        .catch(function () {
          knop.disabled = false; knop.textContent = 'Verstuur';
          toon('Het versturen is niet gelukt. Probeer het nog eens, of bel 06 22253701.');
        });
    });
  }

  // Tijdelijke mededelingen (data-tot="JJJJ-MM-DD") verdwijnen na die datum
  document.querySelectorAll('[data-tot]').forEach(function (el) {
    if (new Date() >= new Date(el.getAttribute('data-tot') + 'T00:00:00')) el.hidden = true;
  });

  // Zacht in beeld komen bij scrollen (eenmalig); zonder JS of bij verminderde beweging blijft alles gewoon zichtbaar
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var targets = [];
    function wantsGroup(el) {
      return el.children.length > 1 && (el.classList.contains('flex-wrap') || el.classList.contains('grid'));
    }
    document.querySelectorAll('main section:not(#top) > div').forEach(function (box) {
      var kids = Array.prototype.slice.call(box.children);
      if (wantsGroup(box)) { kids.forEach(function (k, i) { targets.push([k, i]); }); return; }
      kids.forEach(function (k) {
        if (wantsGroup(k)) Array.prototype.forEach.call(k.children, function (c, i) { targets.push([c, i]); });
        else targets.push([k, 0]);
      });
    });
    if (targets.length) {
      document.documentElement.classList.add('js-reveal');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target;
          io.unobserve(el);
          el.classList.add('rv-in');
          // daarna terug naar normaal, zodat hover-effecten op het element niet worden vertraagd
          setTimeout(function () { el.classList.remove('rv', 'rv-in'); el.style.transitionDelay = ''; }, 900 + (parseInt(el.getAttribute('data-rvi'), 10) || 0) * 70);
        });
      }, { rootMargin: '0px 0px -8% 0px' });
      targets.forEach(function (t) {
        t[0].classList.add('rv');
        if (t[1]) { t[0].style.transitionDelay = Math.min(t[1], 5) * 70 + 'ms'; t[0].setAttribute('data-rvi', Math.min(t[1], 5)); }
        io.observe(t[0]);
      });
    }
  }
})();
