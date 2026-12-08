# Intragravity · Software Factory

Landing de [intragravity.cyou](https://intragravity.cyou). HTML, CSS y JavaScript puros, sin dependencias ni build. Abriendo `index.html` directo también funciona (con los productos por defecto y sin edición).

```
index.html               Estructura, metadatos, logo incrustado y el editor
styles.css               Estilos
main.js                  Productos por defecto (PRODUCTS), cards, editor, hero y estrellas
favicon.svg              Anillo del logo (se adapta a pestañas claras y oscuras)
og-image.png             Imagen para compartir (1200×630)
apple-touch-icon.png     Ícono de iOS (180×180)
assets/brand/            Logo de Intragravity en vector (completo y solo el anillo)
assets/covers/           Imágenes por defecto de las cards
api/server.py            API mínima de edición (Python, solo librería estándar)
api/compose.yml          Contenedor de la API en el VPS
deploy.sh                Publica sitio y API
```

## Editar una card desde el sitio

Pasa el mouse sobre la card y haz clic en el lápiz. Puedes cambiar la imagen (clic o arrastrar), el nombre y la URL. Al guardar, el cambio queda en el servidor y lo ven todos.

- La imagen se redimensiona en el navegador (máx. 1600 px) y se guarda en WebP.
- Cubre el 82 % superior de la card con recorte automático. Lo ideal es una proporción cercana a 1.6:1, por ejemplo 1600×984.
- **El lápiz no pide contraseña.** Cualquiera que entre puede editar. Para quitarlo, borra la función `editButton` de `main.js` y el bloque `handle /api/*` del Caddyfile.

## De dónde salen los productos

1. `data/products.json` en el servidor: es lo que guarda el lápiz y **manda sobre todo lo demás**.
2. `PRODUCTS` en `main.js`: se usa si no existe ese archivo (por ejemplo, en local) y sirve como semilla la primera vez que se publica.

Si cambias `PRODUCTS` en el código cuando ya hay ediciones en el servidor, el sitio seguirá mostrando las ediciones. Para volver a lo del código, borra `/var/www/intragravity/html/data/products.json` y ejecuta `./deploy.sh`.

Con menos de 6 productos, los huecos se rellenan con "Próximamente". Con 6 o más, esa card desaparece y la cuadrícula se reacomoda para seguir cabiendo en pantalla.

## Probar en local (con edición)

```sh
python3 api/server.py   # http://localhost:8000, guarda en ./data (ignorado por git)
```

## Publicar

```sh
./deploy.sh
```

- Sube el sitio por `rsync` a `/var/www/intragravity/html` sin tocar `data/`, donde viven las ediciones.
- Sube la API a `/opt/intragravity` y la reinicia.
- Caddy (`/opt/zeus/Caddyfile`) sirve el sitio con HTTPS y manda `/api/*` al contenedor `intragravity-api`.
