/* Antes? — ficha en carrusel para el móvil (prototipo, solo UNI-DOGGIE).
   Activa el carrusel solo en pantallas de hasta 899 px. Se avanza deslizando,
   tocando el lado derecho o izquierdo, o con las flechas del teclado. */
(function () {
  var fc = document.getElementById('fc');
  if (!fc) return;
  var pista = fc.querySelector('.fc-pista');
  var pantallas = Array.prototype.slice.call(fc.querySelectorAll('.fc-pantalla'));
  var segmentos = Array.prototype.slice.call(fc.querySelectorAll('.fc-progreso i'));
  var ahora = fc.querySelector('.fc-ahora');
  var vivo = fc.querySelector('.fc-vivo');
  var botonArticulo = fc.querySelector('.fc-articulo');
  var mq = window.matchMedia('(max-width: 899px)');
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)');
  var raiz = document.documentElement;
  var idx = 0;
  var activo = false;
  var guardado = 0;

  function ir(n, suave) {
    n = Math.max(0, Math.min(pantallas.length - 1, n));
    var suaveFinal = suave && !reducido.matches;
    if (pista.scrollTo) pista.scrollTo({ left: n * pista.clientWidth, behavior: suaveFinal ? 'smooth' : 'auto' });
    else pista.scrollLeft = n * pista.clientWidth;
  }

  function actual() {
    var w = pista.clientWidth || 1;
    return Math.max(0, Math.min(pantallas.length - 1, Math.round(pista.scrollLeft / w)));
  }

  function pintar() {
    var n = actual();
    var cambio = n !== idx;
    idx = n;
    for (var k = 0; k < segmentos.length; k++) {
      segmentos[k].className = k < n ? 'vista' : (k === n ? 'actual' : '');
    }
    for (var j = 0; j < pantallas.length; j++) {
      pantallas[j].classList.toggle('fc-visible', j === n);
      if (j === n) { pantallas[j].removeAttribute('aria-hidden'); pantallas[j].removeAttribute('inert'); }
      else { pantallas[j].setAttribute('aria-hidden', 'true'); pantallas[j].setAttribute('inert', ''); }
    }
    if (ahora) ahora.textContent = String(n + 1);
    fc.classList.toggle('fc-clara', pantallas[n].classList.contains('fc-crema'));
    if (cambio && vivo) vivo.textContent = 'Pantalla ' + (n + 1) + ' de ' + pantallas.length;
  }

  var pendiente = false;
  pista.addEventListener('scroll', function () {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(function () { pendiente = false; pintar(); });
  }, { passive: true });

  /* Toque: lado izquierdo atrás, lado derecho adelante. Si hubo arrastre, no cuenta. */
  var x0 = 0, y0 = 0, t0 = 0, movido = false;
  pista.addEventListener('pointerdown', function (e) {
    x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); movido = false;
  }, { passive: true });
  pista.addEventListener('pointermove', function (e) {
    if (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10) movido = true;
  }, { passive: true });
  pista.addEventListener('pointerup', function (e) {
    if (movido || Date.now() - t0 > 600) return;
    if (e.target.closest('a,button')) return;
    var r = pista.getBoundingClientRect();
    var x = e.clientX - r.left;
    if (x < r.width * 0.3) ir(actual() - 1, true);
    else ir(actual() + 1, true);
  });

  pista.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); ir(actual() + 1, true); }
    else if (k === 'ArrowLeft' || k === 'PageUp' || (k === ' ' && e.shiftKey)) { e.preventDefault(); ir(actual() - 1, true); }
    else if (k === 'Home') { e.preventDefault(); ir(0, true); }
    else if (k === 'End') { e.preventDefault(); ir(pantallas.length - 1, true); }
  });

  function piezasDetras() {
    return [document.querySelector('header.top'), document.querySelector('main'), document.querySelector('footer'), document.querySelector('.read-progress')];
  }

  function mostrarArticulo() {
    guardado = idx;
    desactivar();
    raiz.classList.add('fc-articulo-abierto');
    window.scrollTo(0, 0);
    var volver = document.getElementById('fc-volver-carrusel');
    if (volver) { volver.hidden = false; volver.focus({ preventScroll: true }); }
  }

  function volverAlCarrusel() {
    raiz.classList.remove('fc-articulo-abierto');
    var volver = document.getElementById('fc-volver-carrusel');
    if (volver) volver.hidden = true;
    activar();
    ir(guardado, false);
    pista.focus({ preventScroll: true });
  }

  function activar() {
    if (activo) return;
    activo = true;
    raiz.classList.add('fc-on');
    fc.hidden = false;
    piezasDetras().forEach(function (el) { if (el) el.setAttribute('inert', ''); });
    ir(idx, false);
    pintar();
  }

  function desactivar() {
    if (!activo) return;
    activo = false;
    raiz.classList.remove('fc-on');
    fc.hidden = true;
    piezasDetras().forEach(function (el) { if (el) el.removeAttribute('inert'); });
  }

  function sincronizar() {
    if (mq.matches && !raiz.classList.contains('fc-articulo-abierto')) activar();
    else if (!mq.matches) { raiz.classList.remove('fc-articulo-abierto'); var v = document.getElementById('fc-volver-carrusel'); if (v) v.hidden = true; desactivar(); }
  }

  if (botonArticulo) botonArticulo.addEventListener('click', function (e) { e.preventDefault(); mostrarArticulo(); });
  var volver = document.getElementById('fc-volver-carrusel');
  if (volver) volver.addEventListener('click', volverAlCarrusel);

  if (mq.addEventListener) mq.addEventListener('change', sincronizar);
  else mq.addListener(sincronizar);
  window.addEventListener('resize', function () { if (activo) ir(idx, false); });

  sincronizar();
})();
