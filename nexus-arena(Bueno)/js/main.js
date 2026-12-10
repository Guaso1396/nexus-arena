'use strict';
/* =========================================================
   main.js · Punto de arranque (se carga de último en cada HTML)
   1. Arma las partes comunes (encabezado, pie, modal, fondo).
   2. Ejecuta la función de la página según <body data-page="...">.
   ========================================================= */

function iniciarAplicacion() {
  iniciarLayout();
  const pagina = paginaActual();
  const iniciarPagina = PAGINAS[pagina];
  if (typeof iniciarPagina === 'function') iniciarPagina();
  else console.warn(`No hay script registrado para la página "${pagina}".`);
  observarApariciones();
}

iniciarAplicacion();
