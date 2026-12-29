(function () {
  'use strict';
  var track = document.getElementById('arc-track');
  var controls = document.getElementById('arc-controls');
  var prev = document.getElementById('arc-prev');
  var next = document.getElementById('arc-next');
  var status = document.getElementById('arc-status');
  if (!track || !controls || !prev || !next) return;
  var cards = Array.prototype.slice.call(track.querySelectorAll('.row'));
  var desktop = window.matchMedia('(min-width:900px)');
  var reduced = window.matchMedia('(prefers-reduced-motion:reduce)');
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
    if (status) status.textContent = 'Pieza ' + (index + 1) + ' de ' + cards.length + ': ' + cards[index].querySelector('.meta').textContent;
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
      track.setAttribute('aria-roledescription', 'carrusel');
      track.setAttribute('aria-label', 'Piezas del archivo, de más reciente a más antigua');
      track.setAttribute('tabindex', '0');
    }
  }
  desktop.addEventListener('change', layout);
  window.addEventListener('resize', update, {passive:true});
  window.addEventListener('pageshow', update);
  layout();
})();
