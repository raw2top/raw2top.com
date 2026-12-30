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
  /* Con dedo o ratón no se marca el foco (borde negro); con teclado, sí. */
  raiz.classList.add('usa-puntero');
  function enfocar(el) { if (el && !raiz.classList.contains('usa-puntero')) el.focus({ preventScroll: true }); }
  document.addEventListener('pointerdown', function () { raiz.classList.add('usa-puntero'); }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ' || e.key === 'Escape' || e.key.indexOf('Arrow') === 0) raiz.classList.remove('usa-puntero');
  }, true);
  var velo = document.querySelector('.menu-velo');
  var gesto = null;
  var bloquearClick = false;
  var temporizador = null;

  function enfocables() {
    return Array.prototype.filter.call(panel.querySelectorAll('a[href],button,label[tabindex],[tabindex]:not([tabindex="-1"])'), function (el) {
      return !el.hasAttribute('disabled') && el.getClientRects().length > 0;
    });
  }
  function abrir() {
    raiz.classList.add('menu-abierto');
    estado.setAttribute('aria-expanded', 'true');
    panel.removeAttribute('aria-hidden');
    var lista = enfocables();
    if (lista.length) enfocar(lista[0]);
  }
  function cerrar(devolverFoco) {
    if (!estado.checked) return;
    estado.checked = false;
    alCambiar(devolverFoco);
  }
  function alCambiar(devolverFoco) {
    limpiarArrastre();
    protegerCierre();
    if (estado.checked) { abrir(); return; }
    raiz.classList.remove('menu-abierto');
    estado.setAttribute('aria-expanded', 'false');
    panel.setAttribute('aria-hidden', 'true');
    if (devolverFoco !== false) enfocar(estado);
  }
  panel.setAttribute('aria-hidden', estado.checked ? 'false' : 'true');
  estado.setAttribute('aria-expanded', estado.checked ? 'true' : 'false');
  if (estado.checked) abrir();

  estado.addEventListener('change', function () { alCambiar(true); });

  // Evita el desplazamiento horizontal también durante la animación de cierre.
  function protegerCierre() {
    clearTimeout(temporizador);
    raiz.classList.add('menu-moviendo');
    temporizador = setTimeout(function () { raiz.classList.remove('menu-moviendo'); }, 350);
  }
  function limpiarArrastre() {
    gesto = null;
    raiz.classList.remove('menu-arrastrando');
    raiz.style.removeProperty('--menu-x');
    raiz.style.removeProperty('--menu-progreso');
    if (!raiz.getAttribute('style')) raiz.removeAttribute('style');
  }

  function carruselActivo() { return raiz.classList.contains('fc-on'); }

  function pintar(x) {
    gesto.actual = Math.max(0, Math.min(gesto.ancho, x));
    raiz.style.setProperty('--menu-x', gesto.actual + 'px');
    raiz.style.setProperty('--menu-progreso', String(gesto.actual / gesto.ancho));
  }

  function posicionActual() {
    var r = panel.getBoundingClientRect();
    return Math.max(0, r.right);
  }

  function terminar(cancelado) {
    if (!gesto) return;
    var g = gesto;
    gesto = null;
    if (!g.activo) return;
    var abierto = g.abierto;
    if (!cancelado) {
      var velocidad = 0;
      var ahora = performance.now();
      var muestras = g.muestras;
      var ultima = muestras[muestras.length - 1];
      if (muestras.length > 1 && ahora - ultima.t < 100) {
        var primera = muestras[0];
        for (var i = 0; i < muestras.length - 1; i++) {
          if (ultima.t - muestras[i].t <= 100) { primera = muestras[i]; break; }
          primera = muestras[i + 1];
        }
        if (ultima.t > primera.t) velocidad = (ultima.x - primera.x) / (ultima.t - primera.t);
      }
      if (g.abierto) {
        abierto = true;
        if (velocidad < -0.45 && g.inicio - g.actual > 12) abierto = false;
        else if (velocidad > 0.45) abierto = true;
        else if (g.actual < g.ancho * 0.65) abierto = false;
      } else {
        abierto = false;
        if (velocidad > 0.45 && g.actual > 12) abierto = true;
        else if (velocidad < -0.45) abierto = false;
        else if (g.actual > g.ancho * 0.35) abierto = true;
      }
    }
    estado.checked = abierto;
    if (abierto === g.abierto) {
      // Vuelve al estado anterior y conserva el foco dentro del menú.
      limpiarArrastre();
      protegerCierre();
      if (abierto) {
        setTimeout(function () {
          if (estado.checked && !panel.contains(document.activeElement)) {
            var destino = g.foco || enfocables()[0];
            enfocar(destino);
          }
        }, 0);
      }
      return;
    }
    alCambiar(true);
  }

  document.addEventListener('pointerdown', function (e) {
    bloquearClick = false;
    if (!e.isPrimary) {
      if (gesto) terminar(true);
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (carruselActivo() || document.querySelector('dialog[open]')) return;
    var objetivo = e.target;
    if (!objetivo || !objetivo.closest) return;
    var abierto = estado.checked;
    if (abierto) {
      if (!panel.contains(objetivo) && !(velo && velo.contains(objetivo))) return;
    } else {
      if (e.pointerType === 'mouse' || e.clientX > 24) return;
      if (window.visualViewport && window.visualViewport.scale > 1.01) return;
      if (objetivo.closest('input,textarea,select,[contenteditable="true"],.fc')) return;
    }
    var ahora = performance.now();
    gesto = {
      id: e.pointerId, abierto: abierto, x: e.clientX, y: e.clientY,
      activo: false, ancho: panel.getBoundingClientRect().width,
      inicio: 0, actual: 0, objetivo: objetivo,
      foco: panel.contains(document.activeElement) ? document.activeElement : null,
      muestras: [{ x: e.clientX, t: ahora }]
    };
  });

  document.addEventListener('pointermove', function (e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    if (carruselActivo()) { terminar(true); return; }
    var dx = e.clientX - gesto.x;
    var dy = e.clientY - gesto.y;
    var ax = Math.abs(dx), ay = Math.abs(dy);
    if (!gesto.activo) {
      if (Math.max(ax, ay) < 10) return;
      if (ay >= ax) { gesto = null; return; }
      if (ax < ay * 1.5) {
        if (Math.max(ax, ay) >= 24) gesto = null;
        return;
      }
      if ((gesto.abierto && dx >= 0) || (!gesto.abierto && dx <= 0)) { gesto = null; return; }
      gesto.activo = true;
      gesto.inicio = gesto.abierto ? posicionActual() : 0;
      bloquearClick = true;
      raiz.classList.add('menu-arrastrando');
      try { gesto.objetivo.setPointerCapture(e.pointerId); } catch (err) {}
    }
    if (e.cancelable) e.preventDefault();
    pintar(gesto.inicio + dx);
    gesto.muestras.push({ x: e.clientX, t: performance.now() });
    if (gesto.muestras.length > 12) gesto.muestras.shift();
  }, { passive: false });

  document.addEventListener('pointerup', function (e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    if (gesto.activo) {
      var dx = e.clientX - gesto.x;
      pintar(gesto.inicio + dx);
      var ultima = gesto.muestras[gesto.muestras.length - 1];
      if (ultima.x !== e.clientX) gesto.muestras.push({ x: e.clientX, t: performance.now() });
    }
    terminar(false);
  });
  document.addEventListener('pointercancel', function (e) {
    if (gesto && e.pointerId === gesto.id) terminar(true);
  });
  document.addEventListener('lostpointercapture', function (e) {
    // Al empezar el arrastre, el navegador puede transferir la captura táctil implícita.
    if (gesto && gesto.activo && e.pointerId === gesto.id && e.target === gesto.objetivo) {
      // pointerup ya habrá terminado el gesto; si no, se cancela.
      terminar(true);
    }
  });

  window.addEventListener('click', function (e) {
    if (bloquearClick && e.detail !== 0) {
      e.preventDefault();
      e.stopImmediatePropagation();
      bloquearClick = false;
    }
  }, true);
  document.addEventListener('dragstart', function (e) {
    if (estado.checked) e.preventDefault();
  });

  // Si al cambiar el tamaño se activa el carrusel, se cierra el menú.
  if (document.getElementById('fc') && window.MutationObserver) {
    new MutationObserver(function () {
      if (!carruselActivo()) return;
      if (gesto) terminar(true);
      if (estado.checked) cerrar(false);
    }).observe(raiz, { attributes: true, attributeFilter: ['class'] });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && gesto && gesto.activo && !estado.checked) {
      e.preventDefault(); terminar(true); return;
    }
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
        setTimeout(function () { enfocar(destino); }, 0);
      }
    }
  });
})();
