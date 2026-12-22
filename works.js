/* ==========================================================================
   Intragravity · works.js
   Trabajos que se muestran en la sección "Más que software".

   Para agregar uno:
   1. Guarda la imagen o el video en assets/works/<servicio>/
   2. Agrega una línea en la lista del servicio.

   title  nombre del proyecto o cliente (obligatorio)
   media  ruta de la imagen (jpg, png, webp, avif, svg) o del video (mp4, webm)
   url    opcional: si la pones, el trabajo se vuelve un enlace en otra pestaña
   note   opcional: una línea corta (giro, ciudad, resultado)

   Ejemplo:
   { title: 'Nombre', media: 'assets/works/websites/nombre.webp', url: 'https://ejemplo.com', note: 'Restaurante' },

   Un servicio sin trabajos muestra solo su texto en el sitio publicado.
   En local muestra espacios punteados para saber dónde va cada cosa.
   ========================================================================== */

'use strict';

const WORKS = {
  // Horizontal 16:9. El primero ocupa todo el ancho. Acepta video.
  renders: [
  ],

  // Captura de página completa, 1200 px de ancho: al pasar el mouse se recorre de arriba a abajo.
  websites: [
  ],

  // Anuncios verticales 4:5. Acepta video.
  leads: [
  ],

  // Capturas 4:3 del perfil o del mapa.
  maps: [
  ],
};
