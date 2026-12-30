/* Antes? — menú lateral. Sin este archivo el menú abre y cierra igual con la casilla y sus <label>.
   Con él: Escape cierra, el foco queda dentro mientras está abierto y vuelve al botón al cerrar,
   se bloquea el scroll del fondo y el menú se cierra al elegir un enlace. */
(function () {
  'use strict';
  var estado = document.querySelector('.menu-estado');
  var panel = document.getElementById('menu-panel');
  var boton = document.querySelector('.menu-boton');
  if (!estado || !panel || !boton) return;
  var raiz = document.documentElement;
  var ultimoFoco = null;

  function enfocables() {
    return Array.prototype.filter.call(panel.querySelectorAll('a[href],button,label[tabindex],[tabindex]:not([tabindex="-1"])'), function (el) {
      return !el.hasAttribute('disabled') && el.getClientRects().length > 0;
    });
  }
  function abrir() {
    raiz.classList.add('menu-abierto');
    estado.setAttribute('aria-expanded', 'true');
    panel.removeAttribute('aria-hidden');
    ultimoFoco = estado;
    var botonCerrar = panel.querySelector('.menu-cerrar');
    if (botonCerrar) botonCerrar.focus({ preventScroll: true });
  }
  function cerrar(devolverFoco) {
    if (!estado.checked) return;
    estado.checked = false;
    alCambiar(devolverFoco);
  }
  function alCambiar(devolverFoco) {
    if (estado.checked) { abrir(); return; }
    raiz.classList.remove('menu-abierto');
    estado.setAttribute('aria-expanded', 'false');
    panel.setAttribute('aria-hidden', 'true');
    if (devolverFoco !== false) estado.focus({ preventScroll: true });
  }
  panel.setAttribute('aria-hidden', estado.checked ? 'false' : 'true');
  estado.setAttribute('aria-expanded', estado.checked ? 'true' : 'false');
  if (estado.checked) abrir();

  estado.addEventListener('change', function () { alCambiar(true); });

  // La X no es enfocable por sí sola (es un <label>); con JS entra en el orden del tabulador.
  var botonCerrar = panel.querySelector('.menu-cerrar');
  if (botonCerrar) {
    botonCerrar.setAttribute('tabindex', '0');
    botonCerrar.setAttribute('role', 'button');
    botonCerrar.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); botonCerrar.click(); }
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!estado.checked) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrar(true); return; }
    if (e.key !== 'Tab') return;
    var lista = enfocables();
    if (!lista.length) return;
    var primero = lista[0], ultimo = lista[lista.length - 1];
    var activo = document.activeElement;
    if (!panel.contains(activo)) { e.preventDefault(); (e.shiftKey ? ultimo : primero).focus(); return; }
    if (e.shiftKey && activo === primero) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && activo === ultimo) { e.preventDefault(); primero.focus(); }
  });

  panel.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    var mismaPagina = url.pathname === location.pathname && url.origin === location.origin;
    cerrar(!mismaPagina || !url.hash);
    if (mismaPagina && url.hash) {
      var destino = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (destino) {
        if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
        setTimeout(function () { destino.focus({ preventScroll: true }); }, 0);
      }
    }
  });
})();
