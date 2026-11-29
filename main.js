(function () {
  // Filtro de proyectos
  var mareoCats = ['Ocio y deporte', 'Horeca', 'Retail', 'Eventos'];
  var mareo = document.querySelector('.mareo');
  var cards = document.querySelectorAll('.card[data-cats]');
  var teaser = document.getElementById('teaser');
  var othersTitle = document.getElementById('others-title');
  var buttons = document.querySelectorAll('.filters button');

  function applyFilter(f) {
    var visible = 0;
    cards.forEach(function (c) {
      var show = f === 'Todos' || c.dataset.cats.split('|').indexOf(f) !== -1;
      c.hidden = !show;
      if (show) visible++;
    });
    mareo.hidden = !(f === 'Todos' || mareoCats.indexOf(f) !== -1);
    teaser.hidden = f !== 'Todos';
    othersTitle.hidden = !(visible > 0 || f === 'Todos');
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.filter === f));
    });
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () { applyFilter(b.dataset.filter); });
  });
  document.querySelectorAll('.chips a[data-filter]').forEach(function (a) {
    a.addEventListener('click', function () { applyFilter(a.dataset.filter); });
  });

  // Formulario de contacto: abre el correo con el mensaje preparado
  var form = document.getElementById('contact-form');
  var sent = document.getElementById('form-sent');
  var error = document.getElementById('form-error');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = form.elements;
    var missing = [];
    if (!d.nombre.value.trim()) missing.push('nombre');
    if (!/^\S+@\S+\.\S+$/.test(d.email.value.trim())) missing.push('un email válido');
    if (!d.mensaje.value.trim()) missing.push('mensaje');
    if (missing.length) {
      error.textContent = 'Falta completar: ' + missing.join(', ') + '.';
      error.hidden = false;
      return;
    }
    if (!d.privacidad.checked) {
      error.textContent = 'Para enviar el mensaje tienes que aceptar la política de privacidad.';
      error.hidden = false;
      return;
    }
    error.hidden = true;
    var subject = '[Web] ' + d.tipo.value + ' – ' + d.nombre.value.trim();
    var body =
      'Nombre: ' + d.nombre.value.trim() + '\n' +
      'Email: ' + d.email.value.trim() + '\n' +
      'Empresa: ' + (d.empresa.value.trim() || '-') + '\n' +
      'Tipo de consulta: ' + d.tipo.value + '\n\n' +
      d.mensaje.value.trim();
    window.location.href = 'mailto:hunters@kapitalhunters.com?subject=' +
      encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    form.hidden = true;
    sent.hidden = false;
  });

  document.getElementById('form-reset').addEventListener('click', function () {
    form.reset();
    sent.hidden = true;
    form.hidden = false;
  });
})();
