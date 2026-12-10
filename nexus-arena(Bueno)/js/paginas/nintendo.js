'use strict';
/* =========================================================
   paginas/nintendo.js · Personajes de Nintendo por saga
   ========================================================= */

const AMIIBO_POR_PAGINA = 48;
const SAGA_INICIAL = 'Super Mario';
const estadoNintendo = { saga: SAGA_INICIAL, busqueda: '', orden: 'nombre', visibles: AMIIBO_POR_PAGINA, amiibos: [] };

async function cargarAmiibos() {
  const grid = $('#gridNintendo');
  mostrarCargando(grid, 12);
  $('#infoNintendo').textContent = 'Cargando personajes…';
  try {
    estadoNintendo.amiibos = await obtenerAmiibos();
    if (!estadoNintendo.amiibos.some((a) => a.gameSeries === estadoNintendo.saga)) estadoNintendo.saga = '';
    pintarSagas();
    pintarAmiibos();
  } catch (error) {
    $('#infoNintendo').textContent = '';
    mostrarError(grid, error, cargarAmiibos);
  }
}

/** Chips con las 12 sagas que tienen más personajes. */
function pintarSagas() {
  const conteo = new Map();
  estadoNintendo.amiibos.forEach((a) => conteo.set(a.gameSeries, (conteo.get(a.gameSeries) || 0) + 1));
  const sagas = [...conteo].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([saga]) => saga);
  if (estadoNintendo.saga && !sagas.includes(estadoNintendo.saga)) sagas.unshift(estadoNintendo.saga);
  pintarChips($('#filtroSeries'), [
    { valor: '', texto: 'Todas', color: '#e60012' },
    ...sagas.map((s) => ({ valor: s, texto: s, color: '#e60012' })),
  ], estadoNintendo.saga);
}

function ordenarAmiibos(lista) {
  const copia = [...lista];
  if (estadoNintendo.orden === 'nombre') return copia.sort((a, b) => a.name.localeCompare(b.name));
  const fecha = (a) => primerLanzamiento(a) || (estadoNintendo.orden === 'reciente' ? '0000' : '9999');
  return copia.sort((a, b) => (estadoNintendo.orden === 'reciente' ? fecha(b).localeCompare(fecha(a)) : fecha(a).localeCompare(fecha(b))));
}

function filtrarAmiibos() {
  const texto = normalizarTexto(estadoNintendo.busqueda);
  const filtrados = estadoNintendo.amiibos.filter((a) => (
    (!estadoNintendo.saga || a.gameSeries === estadoNintendo.saga) &&
    (!texto || normalizarTexto(a.name).includes(texto) || normalizarTexto(a.character).includes(texto))
  ));
  return ordenarAmiibos(filtrados);
}

function pintarAmiibos() {
  const grid = $('#gridNintendo');
  const resultados = filtrarAmiibos();
  const visibles = resultados.slice(0, estadoNintendo.visibles);
  $('#infoNintendo').textContent = `${resultados.length} personajes${estadoNintendo.saga ? ' · ' + estadoNintendo.saga : ''}`;
  $('#cargarMasAmiibo').hidden = resultados.length <= estadoNintendo.visibles;
  if (!resultados.length) { mostrarVacio(grid, 'Ningún personaje coincide con la búsqueda.'); return; }
  grid.innerHTML = visibles.map(tarjetaAmiibo).join('');
  observarApariciones();
}

function reiniciarPaginacion() { estadoNintendo.visibles = AMIIBO_POR_PAGINA; }

function iniciarNintendo() {
  alSeleccionarChip($('#filtroSeries'), (saga) => { estadoNintendo.saga = saga; reiniciarPaginacion(); pintarAmiibos(); });
  $('#buscarAmiibo').addEventListener('input', retrasar((e) => { estadoNintendo.busqueda = e.target.value; reiniciarPaginacion(); pintarAmiibos(); }));
  $('#ordenAmiibo').addEventListener('change', (e) => { estadoNintendo.orden = e.target.value; pintarAmiibos(); });
  $('#cargarMasAmiibo').addEventListener('click', () => { estadoNintendo.visibles += AMIIBO_POR_PAGINA; pintarAmiibos(); });
  cargarAmiibos();
}

registrarPagina('nintendo', iniciarNintendo);
