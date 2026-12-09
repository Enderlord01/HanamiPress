/* Tema: crema (default) oppure scuro (grigio al 90%). La scelta resta salvata.
   Questo file e' caricato nell'<head>, cosi' il tema giusto c'e' prima che la pagina compaia. */
(function () {
  'use strict';
  var KEY = 'hanami-tema';
  var root = document.documentElement;

  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function apply(t) {
    if (t === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
  }
  apply(saved());

  document.addEventListener('DOMContentLoaded', function () {
    var insta = document.querySelector('.footer-instagram');
    var search = document.getElementById('search-trigger');
    if (!insta && !search) return;
    var btn = document.createElement('button');
    btn.id = 'theme-trigger';
    btn.className = 'theme-trigger';
    btn.type = 'button';
    btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>';
    function label() {
      var dark = root.getAttribute('data-theme') === 'dark';
      btn.setAttribute('aria-label', dark ? 'Passa al colore crema' : 'Passa al colore scuro');
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
    label();
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      apply(next); save(next); label();
    });
    if (insta) {
      // nel footer, di fianco all'icona di Instagram
      btn.classList.add('theme-trigger--footer');
      var group = document.createElement('div');
      group.className = 'footer-icons';
      insta.parentNode.insertBefore(group, insta);
      group.appendChild(btn);
      group.appendChild(insta);
    } else {
      // pagine senza footer (schede prodotto): resta nell'header
      search.parentNode.insertBefore(btn, search);
    }
  });
})();
