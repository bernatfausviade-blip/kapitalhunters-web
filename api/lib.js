// Utilidades compartidas del formulario: código de seguridad (captcha) sin cookies
// ni servicios externos. El código va firmado y caduca a los 30 minutos.
'use strict';

const crypto = require('crypto');
const zlib = require('zlib');

const ALFABETO = 'ACDEFGHJKMNPQRTUVWXY34679'; // sin caracteres que se confundan
const VALIDEZ_MS = 30 * 60 * 1000;

function clave() {
  const base = process.env.CAPTCHA_SECRET || process.env.SMTP_PASS || 'kapitalhunters';
  return crypto.createHash('sha256').update('kh-captcha:' + base).digest();
}

function hmac(texto) {
  return crypto.createHmac('sha256', clave()).update(texto).digest();
}

function nuevoNonce() {
  const datos = Date.now().toString(36) + '.' + crypto.randomBytes(12).toString('hex');
  return datos + '.' + hmac(datos).toString('hex').slice(0, 32);
}

function nonceValido(nonce) {
  if (typeof nonce !== 'string') return false;
  const partes = nonce.split('.');
  if (partes.length !== 3) return false;
  const datos = partes[0] + '.' + partes[1];
  const firma = Buffer.from(hmac(datos).toString('hex').slice(0, 32));
  const recibida = Buffer.from(partes[2]);
  if (firma.length !== recibida.length || !crypto.timingSafeEqual(firma, recibida)) return false;
  const t = parseInt(partes[0], 36);
  return Number.isFinite(t) && Date.now() - t < VALIDEZ_MS && t <= Date.now() + 60000;
}

function codigo(nonce) {
  const b = hmac('codigo:' + nonce);
  let c = '';
  for (let i = 0; i < 5; i++) c += ALFABETO[b[i] % ALFABETO.length];
  return c;
}

// Un solo intento por código (en memoria de cada instancia)
const usados = new Map();
function marcarUsado(nonce) {
  const ahora = Date.now();
  for (const [k, t] of usados) if (ahora - t > VALIDEZ_MS) usados.delete(k);
  if (usados.has(nonce)) return false;
  usados.set(nonce, ahora);
  return true;
}

// ---- Imagen PNG del código (letras dibujadas a mano, sin texto legible en el código) ----
const GLIFOS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110']
};

function rnd(a, b) { return a + Math.random() * (b - a); }

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(tipo, datos) {
  const len = Buffer.alloc(4); len.writeUInt32BE(datos.length);
  const td = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function imagen(texto) {
  const W = 180, H = 56;
  const px = new Uint8Array(W * H * 3).fill(255);
  const pon = (x, y, r, g, b) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3; px[i] = r; px[i + 1] = g; px[i + 2] = b;
  };
  // Ruido de fondo
  for (let i = 0; i < 260; i++) {
    const v = Math.floor(rnd(150, 230));
    pon(rnd(0, W), rnd(0, H), v, v, v);
  }
  // Letras
  const paso = 32;
  for (let n = 0; n < texto.length; n++) {
    const g = GLIFOS[texto[n]];
    const ox = 14 + n * paso + rnd(-3, 3);
    const oy = 10 + rnd(-4, 4);
    const esc = rnd(4.2, 5.0);
    const inc = rnd(-0.35, 0.35);
    const col = [Math.floor(rnd(20, 90)), Math.floor(rnd(20, 70)), Math.floor(rnd(30, 90))];
    for (let fy = 0; fy < 7; fy++) {
      for (let fx = 0; fx < 5; fx++) {
        if (g[fy][fx] !== '1') continue;
        for (let sy = 0; sy < esc; sy += 0.5) {
          for (let sx = 0; sx < esc; sx += 0.5) {
            const y = oy + fy * esc + sy;
            const x = ox + fx * esc + sx + (y - 28) * inc;
            pon(x, y, col[0], col[1], col[2]);
          }
        }
      }
    }
  }
  // Líneas que cruzan
  for (let l = 0; l < 5; l++) {
    let x0 = rnd(0, W), y0 = rnd(0, H);
    const x1 = rnd(0, W), y1 = rnd(0, H);
    const pasos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    const v = Math.floor(rnd(60, 170));
    for (let s = 0; s <= pasos; s++) pon(x0 + ((x1 - x0) * s) / pasos, y0 + ((y1 - y0) * s) / pasos, v, v, v);
  }
  // Onda
  const out = new Uint8Array(W * H * 3).fill(255);
  const fase = rnd(0, Math.PI * 2), amp = rnd(1.5, 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sy = Math.round(y + Math.sin(x / 14 + fase) * amp);
      if (sy < 0 || sy >= H) continue;
      const a = (y * W + x) * 3, b = (sy * W + x) * 3;
      out[a] = px[b]; out[a + 1] = px[b + 1]; out[a + 2] = px[b + 2];
    }
  }
  const filas = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    filas[y * (W * 3 + 1)] = 0;
    Buffer.from(out.buffer, y * W * 3, W * 3).copy(filas, y * (W * 3 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(filas)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

module.exports = { nuevoNonce, nonceValido, codigo, marcarUsado, imagen };
