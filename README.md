# Intragravity · Software Factory

Landing de [intragravity.com](https://intragravity.com). HTML, CSS y JavaScript puros, sin dependencias ni build. Abriendo `index.html` directo también funciona (con los productos por defecto).

```
index.html               Estructura, metadatos, logo incrustado y los enlaces legales
styles.css               Estilos
main.js                  Productos por defecto (PRODUCTS), categorías, texto de las cards, título y estrellas
wheel.js                 Las ruedas y el recorrido con scroll que las une (adaptada de Works Wheel, de ProfitizeBuild)
content.js               Cards de Servicios y Founder (lo que editas para cambiar textos, metas o cuadros)
favicon.svg              Anillo del logo (se adapta a pestañas claras y oscuras)
og-image.png             Imagen para compartir (1200×630)
apple-touch-icon.png     Ícono de iOS (180×180)
assets/brand/            Logo de Intragravity en vector (completo y solo el anillo)
assets/covers/           Imágenes por defecto de las cards
privacidad/ condiciones/ eliminacion-datos/   Páginas legales (usan legal.css)
deploy.sh                Publica el sitio
```

## De dónde salen los productos

1. `data/products.json` en el servidor: **manda sobre todo lo demás**.
2. `PRODUCTS` en `main.js`: se usa si no existe ese archivo (por ejemplo, en local) y sirve como semilla la primera vez que se publica. Para cambiar una card, edita ese archivo en el servidor.

Si cambias `PRODUCTS` en el código cuando el archivo del servidor ya existe, el sitio seguirá mostrando el del servidor. Para volver a lo del código, borra `/var/www/intragravity/html/data/products.json` y ejecuta `./deploy.sh`.

Con menos de 6 productos, la rueda termina con una card "Próximamente". El anillo se ajusta solo a cualquier número de cards.

## Servicios y Founder

Se editan en `content.js`. Portadas de 1000 × 690 px. Dos cards de Founder aceptan contenido extra:

- **Bucket List**, en `list`: `{ text: 'Mi meta', done: false }`.
- **Arte**, en `gallery`: `{ image: 'assets/arte/cuadro.webp', title: 'Obra', author: 'Artista' }`. Con al menos un cuadro aparece el botón "Ver cuadros".

Al cambiar `content.js`, sube el número de `content.js?v=` en `index.html`.

## Probar en local

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Publicar

```sh
./deploy.sh
```

- Sube el sitio por `rsync` a `/var/www/intragravity/html` sin tocar `data/`, donde viven las ediciones.
- Caddy (`/opt/zeus/Caddyfile`) sirve el sitio con HTTPS.
