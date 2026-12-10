'use strict';
/* =========================================================
   paginas/pokedex.js · Pokédex por generación y tipo
   ========================================================= */

const estadoPokedex = { generacion: 1, tipo: '', busqueda: '', lista: [], idsDelTipo: null };

function pintarFiltrosPokedex() {
  $('#filtroGeneracion').innerHTML = GENERACIONES.map((g) => (
    `<option value="${g.n}">Gen ${g.n} · ${g.region} (#${g.desde}–${g.hasta})</option>`
  )).join('');
  pintarChips($('#filtroTipos'), [
    { valor: '', texto: 'Todos' },
    ...Object.entries(TIPOS_POKEMON).map(([valor, [texto, color]]) => ({ valor, texto, color })),
  ]);
}

async function cargarGeneracion() {
  const grid = $('#gridPokedex');
  const gen = GENERACIONES.find((g) => g.n === estadoPokedex.generacion);
  mostrarCargando(grid, 12);
  $('#infoPokedex').textContent = 'Cargando Pokédex…';
  try {
    const datos = await obtenerListaPokemon(gen.desde, gen.hasta);
    estadoPokedex.lista = datos.results.map((p) => ({ id: idDesdeUrl(p.url), name: p.name }));
    pintarPokedex();
  } catch (error) {
    $('#infoPokedex').textContent = '';
    mostrarError(grid, error, cargarGeneracion);
  }
}

async function filtrarPorTipo(tipo) {
  estadoPokedex.tipo = tipo;
  if (!tipo) { estadoPokedex.idsDelTipo = null; pintarPokedex(); return; }
  mostrarCargando($('#gridPokedex'), 12);
  try {
    const datos = await obtenerTipoPokemon(tipo);
    if (estadoPokedex.tipo !== tipo) return;
    estadoPokedex.idsDelTipo = new Set(datos.pokemon.map((p) => idDesdeUrl(p.pokemon.url)));
    pintarPokedex();
  } catch (error) {
    mostrarError($('#gridPokedex'), error, () => filtrarPorTipo(tipo));
  }
}

/** Aplica búsqueda por nombre o número y el filtro de tipo. */
function filtrarPokemon() {
  const texto = normalizarTexto(estadoPokedex.busqueda).replace(/^#/, '');
  return estadoPokedex.lista.filter((p) => {
    if (estadoPokedex.idsDelTipo && !estadoPokedex.idsDelTipo.has(p.id)) return false;
    if (!texto) return true;
    return normalizarTexto(p.name).includes(texto) || String(p.id) === texto.replace(/^0+/, '');
  });
}

function pintarPokedex() {
  const grid = $('#gridPokedex');
  const resultados = filtrarPokemon();
  const tipo = estadoPokedex.tipo ? TIPOS_POKEMON[estadoPokedex.tipo][0] : '';
  $('#infoPokedex').textContent = `${resultados.length} Pokémon${tipo ? ' de tipo ' + tipo : ''} en la generación ${estadoPokedex.generacion}`;
  if (!resultados.length) { mostrarVacio(grid, 'Ningún Pokémon coincide con el filtro.'); return; }
  grid.innerHTML = resultados.map((p) => tarjetaPokemon(p, estadoPokedex.tipo)).join('');
  observarApariciones();
}

function iniciarPokedex() {
  pintarFiltrosPokedex();
  $('#filtroGeneracion').addEventListener('change', (e) => { estadoPokedex.generacion = Number(e.target.value); cargarGeneracion(); });
  alSeleccionarChip($('#filtroTipos'), filtrarPorTipo);
  $('#buscarPokemon').addEventListener('input', retrasar((e) => { estadoPokedex.busqueda = e.target.value; pintarPokedex(); }));
  cargarGeneracion();
}

registrarPagina('pokedex', iniciarPokedex);
