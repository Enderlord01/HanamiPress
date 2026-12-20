/* Tema: automatico in base all'ora (scuro 20:00-07:00); la scelta a mano vale fino al prossimo cambio.
   Questo file e' caricato nell'<head>, cosi' il tema giusto c'e' prima che la pagina compaia. */
(function () {
  'use strict';
  var KEY = 'hanami-tema';
  var DARK_FROM = 20;  // scuro dalle 20:00...
  var DARK_UNTIL = 7;  // ...alle 07:00 (ora del dispositivo)
  var root = document.documentElement;

  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  // "fascia" corrente: giorno o notte, con la data di inizio (cosi' cambia a ogni passaggio)
  function period() {
    var d = new Date(), h = d.getHours();
    var night = h >= DARK_FROM || h < DARK_UNTIL;
    if (night && h < DARK_UNTIL) d.setDate(d.getDate() - 1); // dopo mezzanotte: la notte e' iniziata ieri
    var day = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    return { night: night, id: day + (night ? 'n' : 'd') };
  }

  // Tema attuale: se hai scelto a mano nella fascia in corso vale la scelta,
  // altrimenti e' automatico in base all'ora.
  function current() {
    var p = period(), v = (get() || '').split('|');
    if (v.length === 2 && v[1] === p.id) return v[0];
    return p.night ? 'dark' : 'light';
  }

  function apply(t) {
    if (t === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
  }
  apply(current());

  // pagina lasciata aperta: al cambio di fascia il tema si aggiorna da solo
  function refresh() { apply(current()); }
  setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });

  document.addEventListener('DOMContentLoaded', function () {
    // Il tasto c'e' solo nel footer della home (/, /en/, /fr/); le altre pagine usano la scelta salvata
    var path = location.pathname.replace(/index\.html$/, '');
    var insta = document.querySelector('.footer-instagram');
    if (!/^\/((en|fr)\/)?$/.test(path) || !insta) return;
    var btn = document.createElement('button');
    btn.id = 'theme-trigger';
    btn.className = 'theme-trigger';
    btn.type = 'button';
    btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>';
    function label() {
      var dark = root.getAttribute('data-theme') === 'dark';
      btn.setAttribute('aria-label', t(dark ? 'Passa al colore crema' : 'Passa al colore scuro'));
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
    label();
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      apply(next); set(next + '|' + period().id); label();
    });
    btn.classList.add('theme-trigger--footer');
    var group = document.createElement('div');
    group.className = 'footer-icons';
    insta.parentNode.insertBefore(group, insta);
    group.appendChild(btn);
    group.appendChild(insta);
  });
})();
