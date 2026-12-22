/* Home: le foto dei banchetti scorrono da sole.
   La lista delle foto resta in un posto solo: il campo "foto" degli eventi in eventi.html. */
(function () {
  var section = document.querySelector('.stall-section');
  if (!section || !window.fetch) return;
  var track = section.querySelector('.stall-track');
  var SECONDI_PER_FOTO = 5;

  fetch('/eventi.html')
    .then(function (r) { return r.ok ? r.text() : ''; })
    .then(function (html) {
      var foto = [];
      var re = /nome:\s*'((?:\\.|[^'\\])*)'.*?foto:\s*\[([^\]]*)\]/g;
      var m;
      while ((m = re.exec(html))) {
        var nome = m[1].replace(/\\(.)/g, '$1');
        (m[2].match(/'[^']+'/g) || []).forEach(function (f) {
          foto.push({ src: '/img/eventi/foto/' + f.slice(1, -1), alt: nome });
        });
      }
      if (!foto.length) return;

      // almeno 8 foto per serie, così riempie anche gli schermi larghi
      var serie = foto.slice();
      while (serie.length < 8) serie = serie.concat(foto);

      // due serie uguali: a metà percorso si ricomincia senza stacco
      serie.concat(serie).forEach(function (f, i) {
        var img = document.createElement('img');
        img.src = f.src;
        img.alt = i < foto.length ? f.alt : '';
        img.loading = 'lazy';
        track.appendChild(img);
      });
      track.style.animationDuration = serie.length * SECONDI_PER_FOTO + 's';
      section.hidden = false;
    })
    .catch(function () {});
})();
