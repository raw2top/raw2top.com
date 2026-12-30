(function () {
  'use strict';
  var en = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') === 0;
  var desktop = window.matchMedia('(min-width:900px)');
  var reduced = window.matchMedia('(prefers-reduced-motion:reduce)');

  Array.prototype.forEach.call(document.querySelectorAll('.archive'), function (section) {
    var track = section.querySelector('.arc-track');
    var controls = section.querySelector('.arc-controls');
    var prev = controls && controls.querySelector('.arc-prev');
    var next = controls && controls.querySelector('.arc-next');
    var status = section.querySelector('.arc-status');
    if (!track || !controls || !prev || !next) return;
    var cards = Array.prototype.slice.call(track.querySelectorAll('.row'));
    if (!cards.length) return;
    var heading = section.querySelector('.arc-lead');
    var sectionName = heading ? heading.textContent.replace(/\.$/, '').trim() : '';
    var trackLabel = track.getAttribute('aria-label') || '';
    if (!trackLabel) {
      var lead = section.querySelector('.arc-lead');
      trackLabel = (lead ? lead.textContent.replace(/\.$/, '') + ': ' : '') + (en ? 'stories from newest to oldest' : 'piezas de más reciente a más antigua');
    }
    var target = null;
    var timer;

    function positions() {
      var max = Math.max(0, track.scrollWidth - track.clientWidth);
      return cards.map(function (card) {
        return Math.min(max, Math.max(0, card.offsetLeft - cards[0].offsetLeft));
      });
    }
    function current() {
      var pos = positions();
      var best = 0;
      pos.forEach(function (x, i) {
        if (Math.abs(x - track.scrollLeft) < Math.abs(pos[best] - track.scrollLeft)) best = i;
      });
      return best;
    }
    function update() {
      var end = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
      prev.setAttribute('aria-disabled', String(track.scrollLeft <= 2));
      next.setAttribute('aria-disabled', String(end));
    }
    function settle() {
      clearTimeout(timer);
      target = null;
      update();
    }
    function go(index) {
      var pos = positions();
      index = Math.max(0, Math.min(cards.length - 1, index));
      while (index > 0 && index < cards.length - 1 && pos[index] === pos[index - 1]) index++;
      target = index;
      track.scrollTo({left:pos[index], behavior:reduced.matches ? 'auto' : 'smooth'});
      if (status) status.textContent = (sectionName ? sectionName + '. ' : '') + (en ? 'Story ' + (index + 1) + ' of ' : 'Pieza ' + (index + 1) + ' de ') + cards.length + ': ' + cards[index].querySelector('.meta').textContent;
      clearTimeout(timer);
      timer = setTimeout(settle, 900);
    }
    function move(direction) {
      if (desktop.matches) return;
      go((target === null ? current() : target) + direction);
    }
    prev.addEventListener('click', function () {
      if (prev.getAttribute('aria-disabled') !== 'true') {
        var max = track.scrollWidth - track.clientWidth;
        var i = target === null ? current() : target;
        if (target === null && track.scrollLeft >= max - 2) {
          var pos = positions();
          for (var j = 0; j < pos.length; j++) {
            if (pos[j] < max - 2 && (j === pos.length - 1 || pos[j + 1] >= max - 2)) { i = j + 1; break; }
          }
        }
        go(i - 1);
      }
    });
    next.addEventListener('click', function () {
      if (next.getAttribute('aria-disabled') !== 'true') move(1);
    });
    track.addEventListener('keydown', function (e) {
      if (desktop.matches || e.altKey || e.ctrlKey || e.metaKey || e.target !== track) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        move(e.key === 'ArrowRight' ? 1 : -1);
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        go(e.key === 'Home' ? 0 : cards.length - 1);
      }
    });
    track.addEventListener('scroll', function () {
      update();
      if (target !== null) {
        clearTimeout(timer);
        timer = setTimeout(settle, 160);
      }
    }, {passive:true});
    track.addEventListener('pointerdown', settle, {passive:true});
    track.addEventListener('touchstart', settle, {passive:true});
    function layout() {
      settle();
      controls.hidden = desktop.matches;
      if (desktop.matches) {
        track.removeAttribute('role');
        track.removeAttribute('aria-roledescription');
        track.removeAttribute('aria-label');
        track.removeAttribute('tabindex');
        if (status) status.textContent = '';
      } else {
        track.setAttribute('role', 'region');
        track.setAttribute('aria-roledescription', en ? 'carousel' : 'carrusel');
        track.setAttribute('aria-label', trackLabel);
        track.setAttribute('tabindex', '0');
      }
    }
    desktop.addEventListener('change', layout);
    window.addEventListener('resize', update, {passive:true});
    window.addEventListener('pageshow', update);
    layout();
  });

  /* Una pieza puede repetirse en «Lo nuevo» y en su sección.
     El nombre de transición debe ser único para que la foto siga animándose. */
  var elegida = null;
  var CLAVE_TRANSICION = 'antes-seccion-transicion';

  function guardarEleccion(card) {
    elegida = card;
    try {
      if (card) {
        sessionStorage.setItem(CLAVE_TRANSICION, JSON.stringify({
          href: card.getAttribute('href'),
          seccion: card.closest('.archive').id
        }));
      } else {
        sessionStorage.removeItem(CLAVE_TRANSICION);
      }
    } catch (err) { /* Sin almacenamiento: se usa la imagen visible. */ }
  }

  function leerEleccion(destino) {
    try {
      var data = JSON.parse(sessionStorage.getItem(CLAVE_TRANSICION) || 'null');
      if (!data) return null;
      var section = document.getElementById(data.seccion);
      if (!section) return null;
      var found = null;
      Array.prototype.forEach.call(section.querySelectorAll('.row'), function (card) {
        if (card.getAttribute('href') === data.href && (!destino || card.href === destino)) found = card;
      });
      return found;
    } catch (err) {
      return null;
    }
  }

  function visible(el) {
    var r = el.getBoundingClientRect();
    var w = Math.max(0, Math.min(r.right, window.innerWidth) - Math.max(r.left, 0));
    var h = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
    return w * h;
  }

  function limpiarTransiciones() {
    Array.prototype.forEach.call(document.querySelectorAll('.archive .row .ph'), function (ph) {
      ph.style.removeProperty('view-transition-name');
      if (!ph.getAttribute('style')) ph.removeAttribute('style');
    });
  }

  function prepararTransiciones(vt, preferida) {
    limpiarTransiciones();
    var grupos = Object.create(null);
    Array.prototype.forEach.call(document.querySelectorAll('.archive .row'), function (card) {
      var ph = card.querySelector('.ph');
      if (!ph) return;
      Array.prototype.forEach.call(card.classList, function (cls) {
        if (cls.indexOf('vt-') === 0) {
          if (!grupos[cls]) grupos[cls] = [];
          grupos[cls].push(card);
        }
      });
    });
    Object.keys(grupos).forEach(function (name) {
      var group = grupos[name];
      if (group.length < 2) return;
      var chosen = group[0];
      if (preferida && group.indexOf(preferida) !== -1) {
        chosen = preferida;
      } else {
        group.slice(1).forEach(function (card) {
          if (visible(card.querySelector('.ph')) > visible(chosen.querySelector('.ph'))) chosen = card;
        });
      }
      group.forEach(function (card) {
        card.querySelector('.ph').style.viewTransitionName = card === chosen ? name : 'none';
      });
    });
    vt.ready.catch(function () {});
    vt.finished.then(limpiarTransiciones, limpiarTransiciones);
  }

  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;
    guardarEleccion(link.matches('.archive .row') ? link : null);
  });

  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var destino = e.activation && e.activation.entry ? e.activation.entry.url : '';
    var preferida = elegida && (!destino || elegida.href === destino) ? elegida : null;
    prepararTransiciones(e.viewTransition, preferida);
  });

  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    var from = window.navigation && window.navigation.activation && window.navigation.activation.from;
    var preferida = from ? leerEleccion(from.url) : null;
    if (preferida && !visible(preferida.querySelector('.ph'))) preferida = null;
    prepararTransiciones(e.viewTransition, preferida);
  });
})();
