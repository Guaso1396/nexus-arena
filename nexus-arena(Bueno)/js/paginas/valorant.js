'use strict';
/* =========================================================
   paginas/valorant.js · Agentes con filtro por rol
   ========================================================= */

const estadoValorant = { rol: '', busqueda: '', agentes: [] };

async function cargarAgentes() {
  const grid = $('#gridValorant');
  mostrarCargando(grid, 8);
  try {
    estadoValorant.agentes = (await obtenerAgentes()).sort((a, b) => a.displayName.localeCompare(b.displayName));
    pintarRoles();
    pintarAgentes();
  } catch (error) {
    mostrarError(grid, error, cargarAgentes);
  }
}

function pintarRoles() {
  const roles = new Map();
  estadoValorant.agentes.forEach((a) => a.role && roles.set(a.role.displayName, a.role.displayIcon));
  pintarChips($('#filtroRoles'), [
    { valor: '', texto: 'Todos', color: '#ff4655' },
    ...[...roles].map(([nombre, icono]) => ({ valor: nombre, texto: nombre, icono, color: '#ff4655' })),
  ]);
}

function filtrarAgentes() {
  const texto = normalizarTexto(estadoValorant.busqueda);
  return estadoValorant.agentes.filter((a) => (
    (!estadoValorant.rol || a.role?.displayName === estadoValorant.rol) && (!texto || normalizarTexto(a.displayName).includes(texto))
  ));
}

function pintarAgentes() {
  const grid = $('#gridValorant');
  const resultados = filtrarAgentes();
  $('#infoValorant').textContent = `${resultados.length} agentes${estadoValorant.rol ? ' · ' + estadoValorant.rol : ''}`;
  if (!resultados.length) { mostrarVacio(grid, 'Ningún agente coincide con el filtro.'); return; }
  grid.innerHTML = resultados.map(tarjetaAgente).join('');
  observarApariciones();
}

function iniciarValorant() {
  alSeleccionarChip($('#filtroRoles'), (rol) => { estadoValorant.rol = rol; pintarAgentes(); });
  $('#buscarAgente').addEventListener('input', retrasar((e) => { estadoValorant.busqueda = e.target.value; pintarAgentes(); }));
  cargarAgentes();
}

registrarPagina('valorant', iniciarValorant);
