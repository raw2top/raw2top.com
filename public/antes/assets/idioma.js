/* Antes? — selector de idioma. Sin este archivo el menú funciona igual con <details>.
   Con él: se cierra al pulsar fuera o con Escape, y al cerrar con Escape el foco vuelve al globo. */
(function () {
  'use strict';
  var menus = Array.prototype.slice.call(document.querySelectorAll('details.idioma'));
  if (!menus.length) return;
  function cerrar(excepto) {
    menus.forEach(function (d) { if (d !== excepto && d.open) d.open = false; });
  }
  document.addEventListener('pointerdown', function (e) {
    cerrar(e.target && e.target.closest ? e.target.closest('details.idioma') : null);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    menus.forEach(function (d) {
      if (!d.open) return;
      d.open = false;
      var s = d.querySelector('summary');
      if (s) s.focus();
    });
  });
  menus.forEach(function (d) {
    d.addEventListener('toggle', function () { if (d.open) cerrar(d); });
  });
})();
