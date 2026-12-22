# Intragravity · Software Factory

Landing de [intragravity.com](https://intragravity.com). HTML, CSS y JavaScript puros, sin dependencias ni build. Abriendo `index.html` directo también funciona (con los productos por defecto).

```
index.html               Estructura, metadatos, logo incrustado y los enlaces legales
styles.css               Estilos
main.js                  Productos por defecto (PRODUCTS), cards, hero y estrellas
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

Con menos de 6 productos, los huecos se rellenan con "Próximamente". Con 6 o más, esa card desaparece y la cuadrícula se reacomoda para seguir cabiendo en pantalla.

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
