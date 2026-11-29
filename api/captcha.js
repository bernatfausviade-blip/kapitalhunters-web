// Devuelve un código de seguridad nuevo: imagen + identificador firmado (JSON).
'use strict';

const { nuevoNonce, codigo, imagen } = require('./lib');

module.exports = (req, res) => {
  const nonce = nuevoNonce();
  const png = imagen(codigo(nonce));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.status(200).send(JSON.stringify({ nonce, img: 'data:image/png;base64,' + png.toString('base64') }));
};
