/* ==========================================================================
   Intragravity · content.js
   Cards de las ruedas "Servicios" y "Founder".
   (Las de "Software" salen de data/products.json o de PRODUCTS en main.js.)

   name         nombre de la card (obligatorio)
   image        portada, 1000 × 690 px (jpg, png, webp, avif, svg)
   description  texto que aparece cuando la card está al frente
   url, cta     opcionales: a dónde lleva y el texto del enlace
   list         opcional: lista de metas  [{ text: 'Mi meta', done: false }]
   gallery      opcional: cuadros  [{ image: 'assets/arte/cuadro.webp', title: 'Obra', author: 'Artista' }]
   ========================================================================== */

'use strict';

const WHATSAPP = 'https://wa.me/524492128003?text=';
const quote = (what) => ({
  url: WHATSAPP + encodeURIComponent(`Hola, me interesa cotizar ${what}.`),
  cta: 'Cotizar por WhatsApp',
});

const SERVICES = [
  { name: 'Software a la Medida', image: 'assets/covers/servicios/software-a-la-medida.svg', description: 'Sistemas hechos para tu operación: ventas, inventario, clientes o eso que hoy llevas en hojas de cálculo.', ...quote('software a la medida') },
  { name: 'Agentes de WhatsApp', image: 'assets/covers/servicios/agentes-de-whatsapp.svg', description: 'Responden, califican y dan seguimiento a tus clientes a cualquier hora.', ...quote('un agente de WhatsApp') },
  { name: 'Agente de Llamadas', image: 'assets/covers/servicios/agente-de-llamadas.svg', description: 'Contesta tu teléfono, resuelve dudas y agenda, sin dejar a nadie en espera.', ...quote('un agente de llamadas') },
  { name: 'Automatizaciones', image: 'assets/covers/servicios/automatizaciones.svg', description: 'Conectamos tus herramientas para que lo repetitivo se haga solo.', ...quote('una automatización') },
  { name: 'AI Booking', image: 'assets/covers/servicios/ai-booking.svg', description: 'Reservas con IA: revisa disponibilidad, confirma y recuerda cada cita.', ...quote('AI Booking') },
  { name: 'Renders 3D', image: 'assets/covers/servicios/renders-3d.svg', description: 'Tu espacio, fachada o producto en imagen antes de construirlo.', ...quote('un render 3D') },
  { name: 'Websites', image: 'assets/covers/servicios/websites.svg', description: 'Landings y sitios a la medida, desde el diseño hasta la publicación.', ...quote('un website') },
  { name: 'Lead Gen', image: 'assets/covers/servicios/lead-gen.svg', description: 'Campañas de Meta Ads para que los prospectos lleguen directo a ti.', ...quote('una campaña de lead gen con Meta Ads') },
  { name: 'Google Maps SEO', image: 'assets/covers/servicios/google-maps-seo.svg', description: 'Optimizamos tu perfil para que te encuentre quien busca cerca de ti.', ...quote('Google Maps SEO') },
];

const FOUNDER = [
  { name: 'Venezuela', image: 'assets/covers/founder/venezuela.svg', description: 'Donde nací. El punto de partida de todo lo demás.' },
  { name: 'México', image: 'assets/covers/founder/mexico.svg', description: 'Donde vivo, y desde donde construyo Intragravity.' },
  { name: 'Pádel', image: 'assets/covers/founder/padel.svg', description: 'Una gran parte de mi vida y el origen de Intragravity. De la cancha salió Padelize, que hoy es Padel Operator.', url: 'https://padelize.app', cta: 'Abrir Padel Operator' },
  { name: 'Título Universitario', image: 'assets/covers/founder/titulo-universitario.svg', description: 'No tengo. El marco vacío también es parte de mi historia.' },
  { name: 'Por qué Intragravity', image: 'assets/covers/founder/por-que-intragravity.svg', description: 'Intra: hacia adentro. Una sola fuerza que mantiene varios productos girando alrededor del mismo centro.' },
  {
    name: 'Bucket List',
    image: 'assets/covers/founder/bucket-list.svg',
    description: 'Lo que quiero vivir, una meta a la vez.',
    list: [
      // { text: 'Mi meta', done: false },
    ],
  },
  {
    name: 'Arte',
    image: 'assets/covers/founder/arte.svg',
    description: 'Cuadros que me gustan y estéticas que disfruto.',
    gallery: [
      // { image: 'assets/arte/cuadro.webp', title: 'Obra', author: 'Artista' },
    ],
  },
  { name: 'Hablemos', image: 'assets/covers/founder/hablemos.svg', description: '¿Tienes una idea o una operación que quieres soltar? Escríbeme.', url: 'mailto:hola@intragravity.com', cta: 'hola@intragravity.com' },
];
