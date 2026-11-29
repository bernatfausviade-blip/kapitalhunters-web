(function () {
  // Vídeo de fondo de la portada (YouTube, en bucle y sin sonido)
  var hv = document.querySelector('.hero-video[data-youtube]');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (hv && !reduceMotion) {
    var id = hv.dataset.youtube;
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&loop=1&playlist=' + id +
      '&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0';
    f.title = 'Vídeo de Kapital Hunters';
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.tabIndex = -1;
    f.setAttribute('frameborder', '0');
    // Se muestra un poco después de cargar, para ocultar el arranque del reproductor
    f.addEventListener('load', function () { setTimeout(function () { f.classList.add('is-on'); }, 1500); });
    hv.appendChild(f);
  }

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

  // Formulario de contacto: envío real desde el servidor (Vercel)
  var form = document.getElementById('contact-form');
  // Formulario fuera de servicio temporalmente: no se carga el código ni se envía
  if (form.hasAttribute('data-fuera-de-servicio')) return;
  var status = document.getElementById('form-status');
  var button = form.querySelector('button[type="submit"]');
  var captchaImg = document.getElementById('captcha-img');
  var captchaId = document.getElementById('f-captcha-id');
  var captchaInput = document.getElementById('f-captcha');
  document.getElementById('f-t').value = String(Date.now());

  function setStatus(text, type) {
    status.textContent = text;
    status.className = 'form-status full' + (type ? ' is-' + type : '');
    status.hidden = !text;
  }

  function loadCaptcha() {
    captchaInput.value = '';
    fetch('/api/captcha', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { captchaImg.src = j.img; captchaId.value = j.nonce; })
      .catch(function () { setStatus('No se ha podido cargar el código de seguridad. Recarga la página.', 'error'); });
  }
  document.getElementById('captcha-new').addEventListener('click', loadCaptcha);
  loadCaptcha();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = form.elements;
    var missing = [];
    if (!d.nombre.value.trim()) missing.push('nombre');
    if (!/^\S+@\S+\.\S+$/.test(d.email.value.trim())) missing.push('un email válido');
    if (!d.mensaje.value.trim()) missing.push('mensaje');
    if (d.captcha.value.trim().length < 5) missing.push('el código de seguridad');
    if (missing.length) { setStatus('Falta completar: ' + missing.join(', ') + '.', 'error'); return; }
    if (!d.privacidad.checked) { setStatus('Para enviar el mensaje tienes que aceptar la política de privacidad.', 'error'); return; }

    button.disabled = true;
    setStatus('Enviando…');
    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
      body: new URLSearchParams(new FormData(form)).toString()
    })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (j) {
        if (j.ok) {
          form.reset();
          document.getElementById('f-t').value = String(Date.now());
          setStatus(j.mensaje || '¡Gracias! Hemos recibido tu mensaje.', 'ok');
        } else {
          setStatus(j.mensaje || 'No se ha podido enviar el mensaje. Inténtalo de nuevo.', 'error');
        }
      })
      .catch(function () { setStatus('No se ha podido enviar el mensaje. Inténtalo de nuevo.', 'error'); })
      .then(function () { button.disabled = false; loadCaptcha(); });
  });
})();
