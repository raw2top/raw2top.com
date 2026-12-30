/* Antes? — ampliar fotos al tocarlas. Sin estilos ni manejadores en línea (CSP estricto). */
(function () {
  'use strict';
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;

  var main = document.querySelector('main');
  if (!main) return;
  var photos = Array.prototype.filter.call(main.querySelectorAll('figure img'), function (img) {
    return !img.closest('a');
  });
  if (!photos.length) return;
  var en = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') === 0;

  var dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', en ? 'Enlarged photo' : 'Foto ampliada');
  var big = document.createElement('img');
  big.alt = '';
  big.decoding = 'async';
  var cap = document.createElement('p');
  cap.className = 'lightbox-cap';
  var close = document.createElement('button');
  close.type = 'button';
  close.className = 'lightbox-close';
  close.textContent = '×';
  close.setAttribute('aria-label', en ? 'Close enlarged photo' : 'Cerrar foto ampliada');
  dlg.appendChild(big);
  dlg.appendChild(cap);
  dlg.appendChild(close);
  document.body.appendChild(dlg);

  var opener = null;

  function captionFor(img) {
    var fig = img.closest('figure');
    if (!fig) return '';
    for (var i = 0; i < fig.children.length; i++) {
      if (fig.children[i].tagName === 'FIGCAPTION') return fig.children[i].textContent.replace(/\s+/g, ' ').trim();
    }
    return '';
  }

  function open(img) {
    opener = img;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || '';
    var text = captionFor(img);
    cap.textContent = text;
    cap.hidden = !text;
    dlg.showModal();
    dlg.scrollTop = 0;
  }

  dlg.addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('close', function () {
    if (opener) { try { opener.focus({ preventScroll: true }); } catch (e) { opener.focus(); } }
    opener = null;
  });

  photos.forEach(function (img) {
    img.classList.add('zoomable');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-haspopup', 'dialog');

    var x0 = 0, y0 = 0, dragged = false;
    img.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; dragged = false; });
    img.addEventListener('pointermove', function (e) {
      if (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10) dragged = true;
    });
    img.addEventListener('click', function (e) {
      if (dragged) { dragged = false; return; }
      e.preventDefault();
      open(img);
    });
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        open(img);
      }
    });
  });
})();
