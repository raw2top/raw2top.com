/* Antes? — carrusel automático del hero de la portada.
   Pasa cada 6,5 s con un fundido. Se pausa al tocarlo, al pasar el ratón, al enfocarlo
   con el teclado, cuando la pestaña no se ve y con el botón de pausa.
   Con prefers-reduced-motion no avanza solo. En el móvil se desliza con el dedo. */
(function () {
  'use strict';
  var raiz = document.getElementById('hero-carrusel');
  var en = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') === 0;
  if (!raiz) return;
  var pista = raiz.querySelector('.hero-pista');
  var slides = Array.prototype.slice.call(raiz.querySelectorAll('.hero-slide'));
  var puntos = Array.prototype.slice.call(raiz.querySelectorAll('.hero-punto'));
  var pausa = raiz.querySelector('.hero-pausa');
  var estado = raiz.querySelector('.hero-estado');
  if (slides.length < 2) return;

  var INTERVALO = 4000;
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)');
  var actual = 0;
  var temporizador = null;
  var pausadoPorUsuario = false;
  var encima = false;      /* ratón encima */
  var dentro = false;      /* foco de teclado dentro */
  var tocando = false;     /* dedo o ratón pulsado */
  var arrastre = null;

  function mostrar(i, anunciar) {
    actual = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) {
      var activa = k === actual;
      s.classList.toggle('es-activa', activa);
      if (activa) {
        s.removeAttribute('aria-hidden');
        s.removeAttribute('inert');
      } else {
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('inert', '');
      }
    });
    puntos.forEach(function (p, k) {
      p.setAttribute('aria-current', k === actual ? 'true' : 'false');
    });
    if (anunciar && estado) {
      estado.textContent = (en ? 'Slide ' + (actual + 1) + ' of ' : 'Diapositiva ' + (actual + 1) + ' de ') + slides.length;
    }
  }

  function puedeAvanzar() {
    return !reducido.matches && !pausadoPorUsuario && !encima && !dentro && !tocando && !document.hidden;
  }
  function parar() {
    if (temporizador) { clearTimeout(temporizador); temporizador = null; }
  }
  function programar() {
    parar();
    if (!puedeAvanzar()) return;
    temporizador = setTimeout(function () {
      temporizador = null;
      mostrar(actual + 1, false);
      programar();
    }, INTERVALO);
  }

  puntos.forEach(function (p, k) {
    p.addEventListener('click', function () {
      mostrar(k, true);
      programar();
    });
  });

  if (pausa) {
    pausa.addEventListener('click', function () {
      pausadoPorUsuario = !pausadoPorUsuario;
      pausa.setAttribute('aria-pressed', pausadoPorUsuario ? 'true' : 'false');
      pausa.setAttribute('aria-label', en ? (pausadoPorUsuario ? 'Resume the carousel' : 'Pause the carousel') : (pausadoPorUsuario ? 'Reanudar el carrusel' : 'Pausar el carrusel'));
      programar();
    });
  }

  /* Ratón encima */
  raiz.addEventListener('pointerenter', function (e) {
    if (e.pointerType === 'mouse') { encima = true; parar(); }
  });
  raiz.addEventListener('pointerleave', function (e) {
    if (e.pointerType === 'mouse') { encima = false; programar(); }
  });

  /* Foco de teclado dentro (un clic con el ratón no cuenta como foco de teclado) */
  raiz.addEventListener('focusin', function (e) {
    var teclado = true;
    try { teclado = e.target.matches(':focus-visible'); } catch (err) {}
    if (teclado) { dentro = true; parar(); }
  });
  raiz.addEventListener('focusout', function (e) {
    if (!raiz.contains(e.relatedTarget)) { dentro = false; programar(); }
  });

  /* Pestaña oculta */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) parar(); else programar();
  });

  /* Dedo o ratón: pausa mientras se pulsa y deslizar en horizontal cambia de diapositiva */
  var UMBRAL = 40;
  pista.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    tocando = true;
    parar();
    arrastre = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, horizontal: false, movido: false };
  });
  pista.addEventListener('pointermove', function (e) {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    var dx = e.clientX - arrastre.x;
    var dy = e.clientY - arrastre.y;
    if (!arrastre.horizontal && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      arrastre.horizontal = true;
      raiz.classList.add('arrastrando');
      try { pista.setPointerCapture(e.pointerId); } catch (err) {}
    }
    if (arrastre.horizontal) {
      arrastre.dx = dx;
      arrastre.movido = true;
      var activa = slides[actual];
      activa.style.opacity = String(Math.max(0.35, 1 - Math.abs(dx) / (pista.clientWidth * 0.9)));
    }
  });
  function soltar(e, cancelado) {
    if (!arrastre || (e && e.pointerId !== arrastre.id)) return;
    var a = arrastre;
    arrastre = null;
    tocando = false;
    raiz.classList.remove('arrastrando');
    slides.forEach(function (s) { s.style.opacity = ''; });
    if (!cancelado && a.horizontal && Math.abs(a.dx) >= UMBRAL) {
      mostrar(a.dx < 0 ? actual + 1 : actual - 1, true);
      raiz.dataset.bloquearClic = '1';
      setTimeout(function () { delete raiz.dataset.bloquearClic; }, 350);
    } else if (a.movido) {
      raiz.dataset.bloquearClic = '1';
      setTimeout(function () { delete raiz.dataset.bloquearClic; }, 350);
    }
    programar();
  }
  pista.addEventListener('pointerup', function (e) { soltar(e, false); });
  pista.addEventListener('pointercancel', function (e) { soltar(e, true); });
  /* Si el gesto termina fuera del hero */
  window.addEventListener('pointerup', function (e) { soltar(e, false); });
  /* Tras deslizar, no abrir el enlace que hay debajo del dedo */
  pista.addEventListener('click', function (e) {
    if (raiz.dataset.bloquearClic) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  pista.addEventListener('dragstart', function (e) { e.preventDefault(); });

  if (reducido.addEventListener) reducido.addEventListener('change', programar);

  mostrar(0, false);
  programar();
})();
