/* Antes? — ficha en carrusel para el móvil (hasta 899 px).
   Se avanza deslizando de lado, tocando los lados o con ← →.
   Vertical: dedo hacia arriba, rueda hacia abajo, ↓ o AvPág → siguiente pieza.
   Dedo hacia abajo, rueda hacia arriba, ↑ o RePág → pieza anterior.
   Desde la más reciente, ese mismo gesto → portada.
   En la última pantalla, otro deslizamiento hacia delante → siguiente pieza.
   En la primera pantalla, otro deslizamiento hacia atrás (de izquierda a derecha) → portada.

   Marcado necesario en cada pieza (copiar el resto de pantallas de uni-doggie):
     <link rel="stylesheet" href="/antes/assets/ficha-carrusel.css">
     <div class="fc" id="fc" hidden> ...
       <div class="fc-pista" tabindex="0">
         <section class="fc-pantalla">...</section> ...
         <section class="fc-pantalla fc-cierre">...
           <a class="fc-siguiente" href="../siguiente/" data-fc-titulo="Nombre — Título">...</a>
           <a class="fc-anterior" href="../anterior/" data-fc-titulo="Nombre — Título" hidden>...</a>
           <a class="fc-volver" href="../../">Volver a portada</a>
         </section>
       </div>
     </div>
     <script src="/antes/assets/ficha-carrusel.js" defer></script>
   La siguiente pieza es la que viene después en el archivo de /antes/
   (de más reciente a más antigua). En la más antigua, .fc-siguiente apunta
   a la portada, o se omite: sin ese enlace se va a .fc-volver.
   La anterior es la que está justo antes en ese mismo archivo (más reciente).
   En la más reciente, .fc-anterior apunta a la portada, o se omite: sin ese
   enlace se va a .fc-volver. La portada es el destino de .fc-volver o .fc-logo.
   data-fc-titulo es opcional; si falta, el nombre se lee del propio enlace. */
(function () {
  var fc = document.getElementById('fc');
  if (!fc) return;
  var en = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') === 0;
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
    fc.classList.toggle('fc-clara', pantallas[n].classList.contains('fc-crema') || pantallas[n].classList.contains('fc-clara-fondo') || pantallas[n].classList.contains('fc-foto-clara'));
    if (cambio && vivo) vivo.textContent = en ? 'Screen ' + (n + 1) + ' of ' + pantallas.length : 'Pantalla ' + (n + 1) + ' de ' + pantallas.length;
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
    if (movido || saliendo || Date.now() - t0 > 600) return;
    if (e.target.closest('a,button')) return;
    var r = pista.getBoundingClientRect();
    var x = e.clientX - r.left;
    if (x < r.width * 0.3) ir(actual() - 1, true);
    else ir(actual() + 1, true);
  });

  pista.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (k === 'ArrowRight' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); ir(actual() + 1, true); }
    else if (k === 'ArrowLeft' || (k === 'PageUp' && (e.shiftKey || !disponible())) || (k === ' ' && e.shiftKey)) { e.preventDefault(); ir(actual() - 1, true); }
    else if (k === 'Home') { e.preventDefault(); ir(0, true); }
    else if (k === 'End') { e.preventDefault(); ir(pantallas.length - 1, true); }
  });

  /* ---------- gestos para salir de la pieza ---------- */
  var cabecera = fc.querySelector('.fc-cabecera');
  var enlaceSiguiente = fc.querySelector('a.fc-siguiente');
  var enlaceAnterior = fc.querySelector('a.fc-anterior');
  var enlacePortada = fc.querySelector('a.fc-volver') || fc.querySelector('a.fc-logo');

  function direccion(valor) {
    if (!valor) return null;
    try {
      var u = new URL(valor, window.location.href);
      return u.origin === window.location.origin ? u : null;
    } catch (err) { return null; }
  }

  var urlPortada = direccion((enlacePortada && enlacePortada.getAttribute('href')) || '/antes/');
  var urlSiguiente = direccion(enlaceSiguiente && enlaceSiguiente.getAttribute('href')) || urlPortada;
  var terminaEnPortada = !!(urlSiguiente && urlPortada && urlSiguiente.href === urlPortada.href);

  function textoLimpio(el) {
    if (!el) return '';
    var copia = el.cloneNode(true);
    Array.prototype.forEach.call(copia.querySelectorAll('[aria-hidden="true"]'), function (n) { n.remove(); });
    return copia.textContent.replace(/\s+/g, ' ').trim();
  }

  function tituloSiguiente() {
    var dato = enlaceSiguiente && enlaceSiguiente.getAttribute('data-fc-titulo');
    if (dato) return dato;
    if (!enlaceSiguiente) return '';
    var k = textoLimpio(enlaceSiguiente.querySelector('.fc-sig-k')).replace(en ? /^Next\s*·\s*/i : /^Siguiente\s*·\s*/i, '');
    var t = textoLimpio(enlaceSiguiente.querySelector('.fc-sig-t'));
    if (k && t && k !== (en ? 'Next' : 'Siguiente')) return k + ' — ' + t;
    return t || k || textoLimpio(enlaceSiguiente);
  }

  var titulo = tituloSiguiente();
  var textoSiguiente = terminaEnPortada ? (en ? 'Home' : 'Portada') : (titulo ? (en ? 'Next: ' : 'Siguiente: ') + titulo : (en ? 'Next story' : 'Siguiente pieza'));

  var urlAnterior = direccion(enlaceAnterior && enlaceAnterior.getAttribute('href')) || urlPortada;
  var empiezaEnPortada = !!(urlAnterior && urlPortada && urlAnterior.href === urlPortada.href);
  var tituloAnterior = '';
  if (enlaceAnterior) {
    tituloAnterior = enlaceAnterior.getAttribute('data-fc-titulo') || '';
    if (!tituloAnterior) {
      var kAnt = textoLimpio(enlaceAnterior.querySelector('.fc-sig-k')).replace(en ? /^Previous\s*·\s*/i : /^Anterior\s*·\s*/i, '');
      var tAnt = textoLimpio(enlaceAnterior.querySelector('.fc-sig-t'));
      tituloAnterior = kAnt && tAnt && kAnt !== (en ? 'Previous' : 'Anterior') ? kAnt + ' — ' + tAnt : (tAnt || kAnt || textoLimpio(enlaceAnterior));
    }
  }
  var textoAnterior = empiezaEnPortada ? (en ? 'Home' : 'Portada') : (tituloAnterior ? (en ? 'Previous: ' : 'Anterior: ') + tituloAnterior : (en ? 'Previous story' : 'Pieza anterior'));

  var UMBRAL_BLOQUEO = 12;
  var UMBRAL_VERTICAL = 85;
  var UMBRAL_FINAL = 70;
  var INCLINACION = 1.5;
  var DURACION = 320;

  var aviso = document.createElement('div');
  aviso.className = 'fc-aviso';
  aviso.setAttribute('aria-hidden', 'true');
  fc.appendChild(aviso);

  var instrucciones = document.createElement('span');
  instrucciones.className = 'fc-vivo';
  instrucciones.id = 'fc-instrucciones';
  instrucciones.textContent = en ? 'Down arrow or Page Down: next story. Up arrow or Page Up: previous story.' : 'Flecha abajo o Avanzar página: siguiente pieza. Flecha arriba o Retroceder página: pieza anterior.';
  fc.appendChild(instrucciones);
  pista.setAttribute('aria-describedby', instrucciones.id);

  var saliendo = false;
  var gesto = null;
  var temporizador = 0;
  var rescate = 0;
  var bloquearClick = false;

  function disponible() { return activo && mq.matches; }
  function ampliado() { return !!(window.visualViewport && window.visualViewport.scale > 1.01); }

  function desplazar(x, y) {
    var valor = (x || y) ? 'translate3d(' + x + 'px,' + y + 'px,0)' : '';
    pista.style.transform = valor;
    if (cabecera) cabecera.style.transform = valor;
  }

  function limpiar() {
    clearTimeout(temporizador);
    clearTimeout(rescate);
    saliendo = false;
    gesto = null;
    fc.classList.remove('fc-gesto', 'fc-animando', 'fc-saliendo');
    desplazar(0, 0);
    aviso.className = 'fc-aviso';
    aviso.style.opacity = '';
    aviso.textContent = '';
  }

  function restaurar() {
    gesto = null;
    if (saliendo) return;
    fc.classList.remove('fc-gesto');
    if (reducido.matches) { limpiar(); return; }
    fc.classList.add('fc-animando');
    desplazar(0, 0);
    aviso.style.opacity = '0';
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { if (!saliendo && !gesto) limpiar(); }, DURACION);
  }

  function mostrarAviso(tipo, sentido, progreso) {
    var anterior = tipo === 'anterior';
    var texto = tipo === 'portada' ? (en ? 'Home' : 'Portada') : (anterior ? textoAnterior : textoSiguiente);
    var lateral = sentido === 'lateral' || sentido === 'lateral-atras';
    var flecha = sentido === 'lateral' ? '→' : (sentido === 'lateral-atras' ? '←' : (anterior ? '↓' : '↑'));
    var clase = 'fc-aviso fc-aviso-' + (lateral ? 'lateral' : (anterior ? 'arriba' : 'abajo'));
    if (progreso >= 1) clase += ' fc-aviso-listo';
    if (aviso.className !== clase) aviso.className = clase;
    var completo = flecha + '  ' + texto;
    if (aviso.textContent !== completo) aviso.textContent = completo;
    aviso.style.opacity = String(reducido.matches ? 1 : Math.max(0, Math.min(1, progreso * 1.6)));
    fc.classList.add('fc-gesto');
  }

  function salir(tipo, sentido) {
    if (!disponible() || saliendo) return;
    var destino = tipo === 'portada' ? urlPortada : (tipo === 'anterior' ? urlAnterior : urlSiguiente);
    if (!destino) { limpiar(); return; }
    clearTimeout(temporizador);
    saliendo = true;
    gesto = null;
    function navegar() {
      window.location.assign(destino.href);
      /* Si la navegación no llega a completarse, se recupera la lectura. */
      rescate = setTimeout(limpiar, 8000);
    }
    if (reducido.matches) { navegar(); return; }
    mostrarAviso(tipo, sentido, 1);
    fc.classList.add('fc-animando', 'fc-saliendo');
    if (sentido === 'lateral') desplazar(-fc.clientWidth, 0);
    else if (sentido === 'lateral-atras') desplazar(fc.clientWidth, 0);
    else if (tipo === 'anterior') desplazar(0, fc.clientHeight);
    else desplazar(0, -fc.clientHeight);
    temporizador = setTimeout(navegar, DURACION);
  }

  function resistencia(d, maximo) {
    var a = Math.abs(d) * 0.72;
    if (a > maximo) a = maximo + (a - maximo) * 0.25;
    return d < 0 ? -a : a;
  }

  function empezarGesto(e) {
    bloquearClick = false;
    if (!disponible() || saliendo) { gesto = null; return; }
    if (e.touches.length !== 1 || ampliado()) {
      if (gesto) restaurar();
      return;
    }
    if (fc.classList.contains('fc-animando')) limpiar();
    var t = e.touches[0];
    var final = (pantallas.length - 1) * pista.clientWidth;
    gesto = {
      id: t.identifier,
      x: t.clientX,
      y: t.clientY,
      eje: '',
      /* Solo cuenta un gesto nuevo que empieza ya en la última pantalla. */
      final: Math.abs(pista.scrollLeft - final) <= 3,
      /* Igual para volver a la portada: el gesto tiene que empezar en la primera. */
      inicio: Math.abs(pista.scrollLeft) <= 3
    };
  }

  function toque(lista) {
    if (!gesto) return null;
    for (var i = 0; i < lista.length; i++) if (lista[i].identifier === gesto.id) return lista[i];
    return null;
  }

  function frenar(e) { if (e.cancelable) e.preventDefault(); }

  fc.addEventListener('touchstart', empezarGesto, { passive: true });

  fc.addEventListener('touchmove', function (e) {
    if (!gesto || !disponible() || saliendo) return;
    if (e.touches.length !== 1) { movido = true; bloquearClick = true; restaurar(); return; }
    var t = toque(e.touches);
    if (!t) return;
    var dx = t.clientX - gesto.x;
    var dy = t.clientY - gesto.y;
    var ax = Math.abs(dx), ay = Math.abs(dy);

    if (!gesto.eje) {
      if (Math.max(ax, ay) < UMBRAL_BLOQUEO) return;
      movido = true;
      bloquearClick = true;
      if (ay >= ax * INCLINACION) gesto.eje = 'vertical';
      else if (ax >= ay * 1.2) gesto.eje = (gesto.final && dx < 0) ? 'final' : ((gesto.inicio && dx > 0) ? 'inicio' : 'horizontal');
      else if (Math.max(ax, ay) >= 28) gesto.eje = 'dudoso';
      else {
        /* Movimiento aún ambiguo: solo se frena si baja, para evitar que el navegador recargue. */
        if (dy > 0) frenar(e);
        return;
      }
    }

    if (gesto.eje === 'vertical') {
      frenar(e);
      var tipo = dy < 0 ? 'siguiente' : 'anterior';
      mostrarAviso(tipo, 'vertical', ay / UMBRAL_VERTICAL * (ay >= ax * INCLINACION ? 1 : 0.5));
      if (!reducido.matches) desplazar(0, resistencia(dy, fc.clientHeight * 0.2));
    } else if (gesto.eje === 'final') {
      frenar(e);
      var avance = Math.max(0, -dx);
      mostrarAviso('siguiente', 'lateral', avance / UMBRAL_FINAL);
      if (!reducido.matches) desplazar(resistencia(-avance, fc.clientWidth * 0.2), 0);
    } else if (gesto.eje === 'inicio') {
      frenar(e);
      var retroceso = Math.max(0, dx);
      mostrarAviso('portada', 'lateral-atras', retroceso / UMBRAL_FINAL);
      if (!reducido.matches) desplazar(resistencia(retroceso, fc.clientWidth * 0.2), 0);
    } else if (gesto.eje === 'dudoso') {
      if (ay > ax) frenar(e);
    }
  }, { passive: false });

  fc.addEventListener('touchend', function (e) {
    if (!gesto) return;
    var t = toque(e.changedTouches);
    if (!t) return;
    var g = gesto;
    gesto = null;
    var dx = t.clientX - g.x;
    var dy = t.clientY - g.y;
    if (g.eje === 'vertical') {
      frenar(e);
      if (Math.abs(dy) >= UMBRAL_VERTICAL && Math.abs(dy) >= Math.abs(dx) * INCLINACION) {
        salir(dy < 0 ? 'siguiente' : 'anterior', 'vertical');
      } else restaurar();
    } else if (g.eje === 'final') {
      frenar(e);
      if (-dx >= UMBRAL_FINAL && -dx >= Math.abs(dy) * 1.2) salir('siguiente', 'lateral');
      else restaurar();
    } else if (g.eje === 'inicio') {
      frenar(e);
      if (dx >= UMBRAL_FINAL && dx >= Math.abs(dy) * 1.2) salir('portada', 'lateral-atras');
      else restaurar();
    }
  }, { passive: false });

  fc.addEventListener('touchcancel', function () {
    if (!gesto) return;
    if (gesto.eje === 'vertical' || gesto.eje === 'final' || gesto.eje === 'inicio') restaurar();
    else gesto = null;
  }, { passive: true });

  fc.addEventListener('pointerdown', function () { bloquearClick = false; }, { passive: true, capture: true });
  fc.addEventListener('click', function (e) {
    if (saliendo || (bloquearClick && e.detail !== 0)) {
      e.preventDefault();
      e.stopPropagation();
      bloquearClick = false;
    }
  }, true);

  /* ---------- rueda y teclado ---------- */
  var acumulado = 0;
  var ultimaRueda = 0;
  var inercia = false;
  var CLAVE_RUEDA = 'antes-fc-rueda';
  try {
    var marca = Number(window.sessionStorage.getItem(CLAVE_RUEDA));
    window.sessionStorage.removeItem(CLAVE_RUEDA);
    if (marca && Date.now() - marca < 5000) {
      inercia = true;
      ultimaRueda = Date.now();
    }
  } catch (err) { /* Sin almacenamiento: no pasa nada. */ }

  fc.addEventListener('wheel', function (e) {
    if (!disponible() || e.ctrlKey || ampliado()) return;
    var factor = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? fc.clientHeight : 1);
    var dx = e.deltaX * factor;
    var dy = e.deltaY * factor;
    if (!dy || Math.abs(dy) <= Math.abs(dx) * 1.2) return;
    frenar(e);
    var ahoraW = Date.now();
    var pausa = ahoraW - ultimaRueda;
    ultimaRueda = ahoraW;
    if (inercia) {
      if (pausa < 300) return;
      inercia = false;
    }
    if (saliendo) return;
    if (pausa > 250 || (acumulado && (acumulado < 0) !== (dy < 0))) acumulado = 0;
    acumulado += dy;
    if (Math.abs(acumulado) >= 55) {
      var tipoRueda = acumulado > 0 ? 'siguiente' : 'anterior';
      acumulado = 0;
      try { window.sessionStorage.setItem(CLAVE_RUEDA, String(Date.now())); } catch (err) {}
      salir(tipoRueda, 'vertical');
    }
  }, { passive: false });

  document.addEventListener('keydown', function (e) {
    if (!disponible() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var objetivo = e.target;
    if (objetivo && objetivo.closest && objetivo.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (document.querySelector('.lightbox[open]')) return;
    var k = e.key;
    if (k !== 'ArrowDown' && k !== 'PageDown' && k !== 'ArrowUp' && k !== 'PageUp') return;
    e.preventDefault();
    if (e.repeat || saliendo) return;
    salir(k === 'ArrowUp' || k === 'PageUp' ? 'anterior' : 'siguiente', 'vertical');
  });

  /* Evita encadenar la transición entre páginas con la salida del carrusel. */
  window.addEventListener('pageswap', function (e) {
    if (saliendo && e.viewTransition) {
    var vt = e.viewTransition;
    vt.ready.catch(function () {});
    vt.finished.catch(function () {});
    vt.skipTransition();
  }
  });
  /* Al volver atrás, el navegador puede recuperar la página tal cual se dejó. */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted || saliendo) limpiar();
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () {
      fc.classList.toggle('fc-ampliado', ampliado());
    });
  }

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
    limpiar();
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
