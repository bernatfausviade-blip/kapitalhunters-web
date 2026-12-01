#!/usr/bin/env bash
# Construye la web para Vercel (Build Output API) a partir de este repositorio.
# Uso: bash build.sh <carpeta-del-repositorio>
set -euo pipefail

SRC="${1:-.}"
OUT=".vercel/output"
rm -rf "$OUT"
mkdir -p "$OUT/static"

# Archivos estáticos
cp "$SRC"/*.html "$SRC"/styles.css "$SRC"/main.js "$SRC"/cookies.js "$SRC"/favicon.svg "$SRC"/robots.txt "$OUT/static/"
cp -r "$SRC/img" "$OUT/static/"
# Imágenes de la firma de email de Grupo Mareo (antes en el hosting de CDmon, /mareo/img/)
if [ -d "$SRC/mareo" ]; then cp -r "$SRC/mareo" "$OUT/static/"; fi

# Funciones del formulario (Node.js)
for f in captcha contacto; do
  D="$OUT/functions/api/$f.func"
  mkdir -p "$D"
  cp "$SRC/api/$f.js" "$D/index.js"
  cp "$SRC/api/lib.js" "$D/lib.js"
  cat > "$D/.vc-config.json" <<JSON
{ "runtime": "nodejs22.x", "handler": "index.js", "launcherType": "Nodejs", "shouldAddHelpers": true, "maxDuration": 20 }
JSON
done
(cd "$OUT/functions/api/contacto.func" && echo '{"private":true}' > package.json \
  && npm install nodemailer@6 --omit=dev --no-audit --no-fund --silent)

# Rutas: redirecciones antiguas, caché de imágenes y URLs sin .html
cat > "$OUT/config.json" <<'JSON'
{
  "version": 3,
  "routes": [
    { "src": "^/politica-privacidad/?$", "status": 308, "headers": { "Location": "/politica-de-privacidad" } },
    { "src": "^/cookies/?$", "status": 308, "headers": { "Location": "/politica-de-cookies" } },
    { "src": "^/(aviso-legal|politica-de-privacidad|politica-de-cookies)\\.html$", "status": 308, "headers": { "Location": "/$1" } },
    { "src": "^/img/(.*)$", "headers": { "Cache-Control": "public, max-age=2592000" }, "continue": true },
    { "handle": "filesystem" },
    { "src": "^/(aviso-legal|politica-de-privacidad|politica-de-cookies)/?$", "dest": "/$1.html" }
  ]
}
JSON

echo "Build listo:"; find "$OUT" -maxdepth 4 -not -path '*/node_modules/*' | sort
