/* Aviso de cookies + Google Analytics solo con consentimiento.
   Uso: <script src="/cookies.js" data-ga="G-XXXX,G-YYYY" data-politica="/politica-de-cookies" defer></script>
   Cualquier enlace o botón con el atributo data-cookies vuelve a abrir el aviso. */
(function () {
  var s = document.currentScript;
  var IDS = (s && s.getAttribute('data-ga') || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  var POLITICA = (s && s.getAttribute('data-politica')) || '/politica-de-cookies';
  var EN = (s && s.getAttribute('data-lang')) === 'en';
  var T = EN ? {
    texto: 'We use Google Analytics cookies to count how many people visit the site and improve it. They are only enabled if you accept them.',
    mas: 'More information', no: 'Reject', si: 'Accept', aviso: 'Cookie notice'
  } : {
    texto: 'Usamos cookies de Google Analytics para saber cuántas personas visitan la web y mejorarla. Solo se activan si las aceptas.',
    mas: 'Más información', no: 'Rechazar', si: 'Aceptar', aviso: 'Aviso de cookies'
  };
  var CLAVE = 'consentimiento-cookies';
  var cargado = false;

  function leer() { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } }
  function guardar(v) { try { localStorage.setItem(CLAVE, v); } catch (e) {} }

  function cargarGA() {
    if (cargado || !IDS.length) return;
    cargado = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    IDS.forEach(function (id) { window.gtag('config', id, { anonymize_ip: true }); });
    var g = document.createElement('script');
    g.async = true;
    g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(IDS[0]);
    document.head.appendChild(g);
  }

  function borrarCookiesGA() {
    var dominios = ['', location.hostname, '.' + location.hostname.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^_ga/.test(n) || n === '_gid' || n === '_gat') {
        dominios.forEach(function (d) {
          document.cookie = n + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  var css = '' +
    '.ck{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:440px;background:#111;color:#f4f1ec;' +
    'border:1px solid rgba(244,241,236,.22);border-radius:16px;padding:18px;box-shadow:0 18px 50px rgba(0,0,0,.45);' +
    'font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.ck p{margin:0 0 14px}.ck a{color:inherit;text-decoration:underline}' +
    '.ck-b{display:flex;gap:10px}.ck-b button{flex:1;cursor:pointer;border-radius:999px;padding:11px 14px;font-weight:700;font-size:13px;line-height:1;font-family:inherit;' +
    'letter-spacing:.04em;text-transform:uppercase;border:1px solid #f4f1ec}' +
    '.ck-si{background:#f4f1ec;color:#111}.ck-no{background:transparent;color:#f4f1ec}' +
    '.ck button:focus-visible{outline:2px solid #f4f1ec;outline-offset:2px}' +
    '@media (min-width:600px){.ck{right:auto}}';

  var caja = null;
  function mostrar() {
    if (caja) { caja.hidden = false; caja.querySelector('button').focus(); return; }
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    caja = document.createElement('div');
    caja.className = 'ck';
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-label', T.aviso);
    caja.innerHTML = '<p>' + T.texto + ' <a href="' + POLITICA + '">' + T.mas + '</a>.</p>' +
      '<div class="ck-b"><button type="button" class="ck-no">' + T.no + '</button><button type="button" class="ck-si">' + T.si + '</button></div>';
    caja.querySelector('.ck-si').addEventListener('click', function () { guardar('si'); caja.hidden = true; cargarGA(); });
    caja.querySelector('.ck-no').addEventListener('click', function () {
      var antes = leer(); guardar('no'); caja.hidden = true; borrarCookiesGA();
      if (antes === 'si' && cargado) location.reload();
    });
    document.body.appendChild(caja);
  }

  function iniciar() {
    var v = leer();
    if (v === 'si') cargarGA();
    else if (v !== 'no') mostrar();
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-cookies]');
      if (t) { e.preventDefault(); mostrar(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
