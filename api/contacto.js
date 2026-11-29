// Recibe el formulario de contacto y lo envía por email con el correo de kapitalhunters.com.
// Equivalente al contacto.php anterior: captcha, campo trampa, tiempo mínimo y límite por IP.
'use strict';

const nodemailer = require('nodemailer');
const { nonceValido, codigo, marcarUsado } = require('./lib');

const CONFIG = {
  destinatario: process.env.MAIL_TO || 'hunters@kapitalhunters.com',
  remitenteNombre: 'Web Kapital Hunters',
  asunto: 'Nuevo mensaje desde kapitalhunters.com',
  tiempoMinimoMs: 3000,
  maxEnviosHora: 5
};

const TXT = {
  metodo: 'Método no permitido.',
  campos: 'Completa nombre, email y mensaje, y acepta la política de privacidad.',
  email: 'Escribe un email válido.',
  captcha: 'El código de seguridad no es correcto o ha caducado. Prueba con el nuevo código.',
  limite: 'Has enviado demasiados mensajes. Inténtalo de nuevo más tarde.',
  config: 'El formulario aún no está configurado. Escríbenos a hunters@kapitalhunters.com.',
  envio: 'No se ha podido enviar el mensaje. Inténtalo de nuevo o escríbenos a hunters@kapitalhunters.com.',
  ok: '¡Gracias! Hemos recibido tu mensaje y te responderemos muy pronto.'
};

// Límite de envíos por IP (en memoria de cada instancia)
const envios = new Map();

function limpio(v, max) {
  return String(v == null ? '' : v).replace(/\0/g, '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
}

function responder(res, estado, ok, mensaje) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(estado).send(JSON.stringify({ ok, mensaje }));
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return responder(res, 405, false, TXT.metodo);

  const b = req.body || {};
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || '-';
  const ahora = Date.now();

  // Campo trampa: si viene relleno, es un robot. Se responde como si hubiera ido bien.
  if (limpio(b.web, 200) !== '') return responder(res, 200, true, TXT.ok);

  // Tiempo mínimo entre cargar la página y enviar
  const t = parseInt(b.t, 10);
  if (!Number.isFinite(t) || ahora - t < CONFIG.tiempoMinimoMs) return responder(res, 200, true, TXT.ok);

  // Límite por IP
  const lista = (envios.get(ip) || []).filter((x) => ahora - x < 3600 * 1000);
  if (lista.length >= CONFIG.maxEnviosHora) return responder(res, 429, false, TXT.limite);

  // Captcha: firmado, 30 minutos, un solo intento
  const nonce = String(b.captcha_id || '');
  const escrito = String(b.captcha || '').replace(/\s+/g, '').toUpperCase();
  const captchaOk = nonceValido(nonce) && marcarUsado(nonce) && escrito === codigo(nonce);
  if (!captchaOk) return responder(res, 400, false, TXT.captcha);

  const nombre = limpio(b.nombre, 120);
  const email = limpio(b.email, 160);
  const empresa = limpio(b.empresa, 160);
  const tipo = limpio(b.tipo, 60);
  const mensaje = String(b.mensaje == null ? '' : b.mensaje).replace(/\0/g, '').trim().slice(0, 5000);
  const privacidad = b.privacidad === '1' || b.privacidad === 'on' || b.privacidad === true;

  if (!nombre || !email || !mensaje || !privacidad) return responder(res, 400, false, TXT.campos);
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) return responder(res, 400, false, TXT.email);

  const usuario = process.env.SMTP_USER || 'hunters@kapitalhunters.com';
  const clave = process.env.SMTP_PASS;
  if (!clave) return responder(res, 500, false, TXT.config);

  const fecha = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
  const cuerpo =
    'Nuevo mensaje desde el formulario de kapitalhunters.com\n\n' +
    'Nombre: ' + nombre + '\n' +
    'Email: ' + email + '\n' +
    'Empresa: ' + (empresa || '-') + '\n' +
    'Tipo de consulta: ' + (tipo || '-') + '\n\n' +
    'Mensaje:\n' + mensaje + '\n\n' +
    '--\nAceptó la política de privacidad: sí\n' +
    'Fecha: ' + fecha + '\n' +
    'IP: ' + ip + '\n';

  const puerto = parseInt(process.env.SMTP_PORT || '465', 10);
  const transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.kapitalhunters.com',
    port: puerto,
    secure: puerto === 465,
    auth: { user: usuario, pass: clave },
    tls: process.env.SMTP_TLS_SERVERNAME ? { servername: process.env.SMTP_TLS_SERVERNAME } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });

  try {
    await transporte.sendMail({
      from: { name: CONFIG.remitenteNombre, address: usuario },
      to: CONFIG.destinatario,
      replyTo: { name: nombre, address: email },
      subject: CONFIG.asunto + ' – ' + nombre,
      text: cuerpo,
      headers: { 'X-Mailer': 'kapitalhunters.com' }
    });
  } catch (e) {
    console.error('Error SMTP:', e && (e.code || '') , e && e.message);
    return responder(res, 500, false, TXT.envio);
  }

  lista.push(ahora);
  envios.set(ip, lista);
  return responder(res, 200, true, TXT.ok);
};
