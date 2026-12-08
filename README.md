# Intragravity · Software Factory

Landing estática de [intragravity.cyou](https://intragravity.cyou). HTML, CSS y JavaScript puros, sin dependencias ni build: funciona abriendo `index.html`.

```
index.html               Estructura, metadatos y el logo incrustado
styles.css               Estilos
main.js                  Productos (PRODUCTS), cards, efectos y campo de estrellas
favicon.svg              Anillo del logo (se adapta a pestañas claras y oscuras)
og-image.png             Imagen para compartir (1200×630)
apple-touch-icon.png     Ícono de iOS (180×180)
assets/brand/            Logo de Intragravity en vector (completo y solo el anillo)
assets/logos/            Logos de los productos
deploy.sh                Publica en el servidor
```

## Editar productos

Todo está en el arreglo `PRODUCTS`, al inicio de `main.js`:

```js
{ name: 'Spark', url: 'https://spark.intragravity.cyou', logo: 'assets/logos/spark.svg' },
```

- **name**: nombre que se muestra debajo del logo.
- **url**: a dónde lleva la card (misma pestaña).
- **logo**: ruta del logo. Si falla o lo dejas vacío, se muestra la inicial en un círculo.

El orden del arreglo es el orden de las cards. Con menos de 6 productos, los huecos se rellenan con "Próximamente". Con 6 o más, esa card desaparece sola.

## Reemplazar un logo

Sobrescribe el archivo en `assets/logos/` con el mismo nombre, o pon uno nuevo y cambia `logo` en `PRODUCTS`.

- Mejor en SVG. También sirven PNG o WebP con fondo transparente.
- Cualquier proporción funciona (cuadrado u horizontal): se ajusta solo a la caja.
- El fondo es casi negro, así que usa trazos claros (`#EDEBE6`).

## Probar en local

```sh
python3 -m http.server 8000   # y abre http://localhost:8000
```

## Publicar

```sh
./deploy.sh
```

Sube los archivos por `rsync` a `/var/www/intragravity/html` en el VPS. Caddy (`/opt/zeus`) sirve esa carpeta con HTTPS automático y los cambios se ven al instante. El caché del navegador para CSS, JS e imágenes es de 1 hora.
