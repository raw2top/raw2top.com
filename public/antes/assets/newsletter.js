/* Formulario de la newsletter.
   Para conectar Beehiiv o Substack: pon la URL del formulario en NEWSLETTER_ACTION
   (y, si hace falta, cambia NEWSLETTER_FIELD por el nombre del campo de correo).
   Mientras esté vacía, el formulario solo valida el correo y muestra un aviso. */
var NEWSLETTER_ACTION = "";
var NEWSLETTER_FIELD = "email";

(function () {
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
      msg.textContent = "Escribe un correo válido, por favor.";
      msg.className = "fine is-error";
      input.focus();
      return;
    }
    if (NEWSLETTER_ACTION) return; /* envío real */
    e.preventDefault();
    msg.textContent = "Anotado el formato: la lista de suscripción se abre en cuanto publiquemos el Número 00.";
    msg.className = "fine is-ok";
    form.reset();
  });
})();
