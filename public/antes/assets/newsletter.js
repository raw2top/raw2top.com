/* Formulario de la newsletter.
   Para conectar Beehiiv o Substack: pon la URL del formulario en NEWSLETTER_ACTION
   (y, si hace falta, cambia NEWSLETTER_FIELD por el nombre del campo de correo).
   Mientras esté vacía, el formulario solo valida el correo y muestra un aviso. */
var NEWSLETTER_ACTION = "";
var NEWSLETTER_FIELD = "email";

(function () {
  var en = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') === 0;
  var form = document.getElementById("newsletter-form");
  if (!form) return;
  var input = form.querySelector("input[type=email]");
  var msg = document.getElementById("newsletter-msg");
  input.name = NEWSLETTER_FIELD;
  if (NEWSLETTER_ACTION) { form.action = NEWSLETTER_ACTION; form.method = "post"; }
  var re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  form.addEventListener("submit", function (e) {
    var ok = re.test(input.value.trim());
    if (!ok) {
      e.preventDefault();
      msg.textContent = en ? 'Please enter a valid email address.' : 'Escribe un correo válido, por favor.';
      msg.className = "fine is-error";
      input.focus();
      return;
    }
    if (NEWSLETTER_ACTION) return; /* envío real */
    e.preventDefault();
    msg.textContent = en ? 'Thanks. Sign-ups will open as soon as the form is connected; your email has not been saved yet.' : 'Gracias. El envío se activará en cuanto se conecte el formulario; tu correo todavía no se ha guardado.';
    msg.className = "fine is-ok";
    form.reset();
  });
})();
