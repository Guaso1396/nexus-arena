'use strict';

function iniciarAplicacion() {
  iniciarLayout();
  const pagina = paginaActual();
  const iniciarPagina = PAGINAS[pagina];
  if (typeof iniciarPagina === 'function') iniciarPagina();
  else console.warn(`No hay script registrado para la página "${pagina}".`);
  observarApariciones();
}

iniciarAplicacion();
