'use strict';
/* =========================================================
   paginas/ofertas.js · Listas de ofertas, búsqueda y alertas
   ========================================================= */

const LISTAS_OFERTAS = [
  { id: 'top', texto: 'Mejores ofertas', parametros: { sortBy: 'Deal Rating' } },
  { id: 'metacritic', texto: 'Top Metacritic', parametros: { sortBy: 'Metacritic', metacritic: 80 } },
  { id: 'descuento', texto: 'Mayor descuento', parametros: { sortBy: 'Savings' } },
  { id: 'aaa', texto: 'AAA', parametros: { AAA: 1, sortBy: 'Deal Rating' } },
  { id: 'baratos', texto: 'Menos de US$5', parametros: { upperPrice: 5, sortBy: 'Deal Rating' } },
  { id: 'recientes', texto: 'Recién agregados', parametros: { sortBy: 'Recent' } },
];
const OFERTAS_POR_PAGINA = 30;
const estadoOfertas = { lista: 'top', tienda: '', pagina: 0, vistos: new Set(), modo: 'lista', busqueda: '' };

/* ---------- Pestañas y filtros ---------- */
function pintarPestanasOfertas() {
  $('#pestanasOfertas').innerHTML = LISTAS_OFERTAS.map((l) => {
    const activa = estadoOfertas.modo === 'lista' && l.id === estadoOfertas.lista;
    return `<button type="button" class="tab${activa ? ' active' : ''}" role="tab" aria-selected="${activa}" data-lista="${l.id}" data-cy="pestana-${l.id}">${esc(l.texto)}</button>`;
  }).join('');
}

async function cargarFiltroTiendas() {
  try {
    const tiendas = await obtenerTiendas();
    const opciones = tiendas
      .filter((t) => Number(t.isActive) === 1)
      .sort((a, b) => a.storeName.localeCompare(b.storeName))
      .map((t) => `<option value="${esc(t.storeID)}">${esc(t.storeName)}</option>`)
      .join('');
    $('#filtroTienda').insertAdjacentHTML('beforeend', opciones);
  } catch { /* si falla, el filtro queda solo con "Todas" */ }
}

/* ---------- Listas de ofertas ---------- */
async function cargarOfertas(reiniciar) {
  const grid = $('#gridOfertas');
  const botonMas = $('#cargarMasOfertas');
  const info = $('#infoOfertas');
  pintarPestanasOfertas();

  if (reiniciar) {
    estadoOfertas.pagina = 0;
    estadoOfertas.vistos.clear();
    mostrarCargando(grid, 8);
    botonMas.hidden = true;
    info.textContent = 'Cargando ofertas…';
  } else {
    botonMas.disabled = true;
  }

  const lista = LISTAS_OFERTAS.find((l) => l.id === estadoOfertas.lista);
  const parametros = { onSale: 1, pageSize: OFERTAS_POR_PAGINA, pageNumber: estadoOfertas.pagina, storeID: estadoOfertas.tienda, ...lista.parametros };

  try {
    const [ofertas, tiendas] = await Promise.all([obtenerOfertas(parametros), obtenerMapaTiendas().catch(() => ({}))]);
    if (estadoOfertas.modo !== 'lista') return;
    const nuevas = ofertas.filter((o) => !estadoOfertas.vistos.has(o.gameID) && estadoOfertas.vistos.add(o.gameID));
    const html = nuevas.map((o) => tarjetaOferta(o, tiendas)).join('');

    if (reiniciar) {
      if (nuevas.length) grid.innerHTML = html; else mostrarVacio(grid, 'No hay ofertas con esos filtros.');
    } else {
      grid.insertAdjacentHTML('beforeend', html);
    }
    const nombreTienda = estadoOfertas.tienda ? tiendas[estadoOfertas.tienda]?.storeName : '';
    info.textContent = `${lista.texto}${nombreTienda ? ' · ' + nombreTienda : ''} · ${estadoOfertas.vistos.size} juegos`;
    botonMas.hidden = ofertas.length < OFERTAS_POR_PAGINA;
    botonMas.disabled = false;
    observarApariciones();
  } catch (error) {
    if (reiniciar) {
      info.textContent = '';
      mostrarError(grid, error, () => cargarOfertas(true));
    } else {
      estadoOfertas.pagina -= 1;
      botonMas.disabled = false;
      mostrarToast(error.message, 'warn');
    }
  }
}

/* ---------- Búsqueda de cualquier juego ---------- */
async function buscarJuegosPorNombre() {
  const grid = $('#gridOfertas');
  const info = $('#infoOfertas');
  const texto = estadoOfertas.busqueda;
  pintarPestanasOfertas();
  $('#cargarMasOfertas').hidden = true;
  $('#filtroTienda').disabled = true;
  mostrarCargando(grid, 8);
  info.textContent = `Buscando «${texto}»…`;

  try {
    const resultados = await buscarJuegos(texto);
    if (estadoOfertas.modo !== 'busqueda' || estadoOfertas.busqueda !== texto) return;
    if (!resultados.length) {
      info.textContent = '';
      mostrarVacio(grid, `No encontramos «${texto}». Prueba con el nombre en inglés.`);
      return;
    }
    grid.innerHTML = resultados.map((j) => tarjetaOferta({
      gameID: j.gameID, title: j.external, steamAppID: j.steamAppID, thumb: j.thumb, salePrice: j.cheapest, desde: true,
    })).join('');
    info.textContent = `${resultados.length} resultados para «${texto}» · Toca un juego para comparar tiendas`;
    observarApariciones();
  } catch (error) {
    info.textContent = '';
    mostrarError(grid, error, buscarJuegosPorNombre);
  }
}

function volverAListas() {
  estadoOfertas.modo = 'lista';
  $('#buscarJuego').value = '';
  $('#filtroTienda').disabled = false;
  cargarOfertas(true);
}

/* ---------- Alertas de precio ---------- */
function pintarAlertas() {
  const alertas = obtenerAlertas();
  $('#contadorAlertas').textContent = alertas.length;
  const lista = $('#listaAlertas');
  if (!alertas.length) {
    lista.innerHTML = '<li class="alerts-empty" data-cy="alertas-vacio">Aún no tienes alertas. Abre un juego y crea una desde su detalle.</li>';
    return;
  }
  lista.innerHTML = alertas.map((a) => {
    const estado = evaluarAlerta(a.precioActual, a.precioObjetivo);
    const textoEstado = { alcanzada: '¡Precio alcanzado!', pendiente: 'Esperando', invalida: 'Sin datos' }[estado];
    return `
    <li class="alert-item" data-cy="alerta">
      <div><strong>${esc(a.nombre)}</strong><small>Revisada: ${esc(formatearFecha(a.revisada))}</small></div>
      <span class="small">Objetivo: <b>${formatearUSD(a.precioObjetivo)}</b> · Hoy: <b>${formatearUSD(a.precioActual)}</b></span>
      <span class="alert-state ${estado}" data-cy="estado-alerta">${textoEstado}</span>
      <div class="game-actions">
        <button type="button" class="btn-mini" data-open="deal:${esc(a.idJuego)}" data-cy="btn-ver-alerta">Ver</button>
        <button type="button" class="btn-mini danger" data-eliminar-alerta="${esc(a.id)}" data-cy="btn-eliminar-alerta">Eliminar</button>
      </div>
    </li>`;
  }).join('');
}

/** Consulta el precio actual de cada alerta y actualiza su estado. */
async function revisarAlertas() {
  const alertas = obtenerAlertas();
  if (!alertas.length) { mostrarToast('No tienes alertas para revisar.', 'warn'); return; }
  const boton = $('#revisarAlertas');
  boton.disabled = true;
  boton.textContent = 'Revisando…';
  let alcanzadas = 0;
  for (const alerta of alertas) {
    try {
      const juego = await obtenerJuego(alerta.idJuego);
      const mejor = Math.min(...(juego.deals || []).map((d) => Number(d.price)));
      if (Number.isFinite(mejor)) {
        actualizarPrecioAlerta(alerta.id, mejor);
        if (evaluarAlerta(mejor, alerta.precioObjetivo) === 'alcanzada') alcanzadas += 1;
      }
    } catch { /* si un juego falla, se sigue con los demás */ }
  }
  boton.disabled = false;
  boton.textContent = 'Revisar precios ahora';
  pintarAlertas();
  mostrarToast(alcanzadas ? `¡${alcanzadas} juego(s) llegaron a tu precio!` : 'Ningún juego llegó aún a tu precio.');
}

/* ---------- Eventos ---------- */
function activarEventosOfertas() {
  $('#pestanasOfertas').addEventListener('click', (e) => {
    const pestana = e.target.closest('[data-lista]');
    if (!pestana) return;
    estadoOfertas.lista = pestana.dataset.lista;
    volverAListas();
  });
  $('#filtroTienda').addEventListener('change', (e) => { estadoOfertas.tienda = e.target.value; cargarOfertas(true); });
  $('#cargarMasOfertas').addEventListener('click', () => { estadoOfertas.pagina += 1; cargarOfertas(false); });
  $('#formBuscarJuego').addEventListener('submit', (e) => {
    e.preventDefault();
    const texto = $('#buscarJuego').value.trim();
    if (!texto) { volverAListas(); return; }
    estadoOfertas.modo = 'busqueda';
    estadoOfertas.busqueda = texto;
    buscarJuegosPorNombre();
  });
  $('#revisarAlertas').addEventListener('click', revisarAlertas);
  $('#listaAlertas').addEventListener('click', (e) => {
    const boton = e.target.closest('[data-eliminar-alerta]');
    if (boton) { eliminarAlerta(boton.dataset.eliminarAlerta); mostrarToast('Alerta eliminada'); }
  });
  document.addEventListener('nexus:cambio', (e) => { if (e.detail.tipo === 'alertas') pintarAlertas(); });
}

function iniciarOfertas() {
  activarEventosOfertas();
  pintarAlertas();
  cargarFiltroTiendas();
  cargarOfertas(true);
}

registrarPagina('ofertas', iniciarOfertas);
