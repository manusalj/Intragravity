# Intragravity · Software Factory

Landing de [intragravity.com](https://intragravity.com). HTML, CSS y JavaScript puros, sin dependencias ni build. Abriendo `index.html` directo también funciona (con los productos por defecto).

```
index.html               Estructura, metadatos, logo incrustado y los enlaces legales
styles.css               Estilos
main.js                  Productos por defecto (PRODUCTS), categorías, texto de las cards, título y estrellas
wheel.js                 La rueda: geometría, animación y gestos (adaptada de Works Wheel, de ProfitizeBuild)
content.js               Cards de Servicios y Founder (lo que editas para cambiar textos, metas o cuadros)
works.js                 Trabajos de cada servicio (lo que editas para agregar uno)
favicon.svg              Anillo del logo (se adapta a pestañas claras y oscuras)
og-image.png             Imagen para compartir (1200×630)
apple-touch-icon.png     Ícono de iOS (180×180)
assets/brand/            Logo de Intragravity en vector (completo y solo el anillo)
assets/covers/           Imágenes por defecto de las cards
assets/works/            Imágenes y videos de los trabajos, una carpeta por servicio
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

## Agregar trabajos (renders, websites, lead gen, Google Maps)

1. Guarda la imagen o el video en `assets/works/<servicio>/` (`renders`, `websites`, `leads` o `maps`).
2. Agrega una línea en la lista de ese servicio en `works.js`:

```js
{ title: 'Nombre', media: 'assets/works/websites/nombre.webp', url: 'https://ejemplo.com', note: 'Restaurante' },
```

`url` y `note` son opcionales. Medidas sugeridas: renders 16:9, websites captura de página completa (1200 px de ancho), leads 4:5, maps 4:3.

Un servicio sin trabajos muestra solo su texto en el sitio publicado; en local muestra espacios punteados. Al cambiar `works.js`, sube el número de `works.js?v=` en `index.html` para que nadie vea la versión anterior.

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
