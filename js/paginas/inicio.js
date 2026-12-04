'use strict';
/* =========================================================
   paginas/inicio.js · Portada (index.html)
   ========================================================= */

const FRASES_PORTADA = [
  'Descubre a Mario y los personajes de Nintendo.',
  'Revisa tus servidores de Minecraft.',
  'Registra lo que juegas: Free Fire, Roblox, Fortnite…',
  'Explora más de mil Pokémon.',
  'Compara precios de juegos de PC en vivo.',
];

/** Efecto de máquina de escribir con varias frases. */
function escribirFrases() {
  const elemento = $('#typewriter');
  if (!elemento) return;
  if (MOVIMIENTO_REDUCIDO) { elemento.textContent = FRASES_PORTADA[0]; return; }
  let frase = 0;
  let letra = 0;
  let borrando = false;
  const paso = () => {
    const texto = FRASES_PORTADA[frase];
    letra += borrando ? -1 : 1;
    elemento.textContent = texto.slice(0, letra);
    let espera = borrando ? 30 : 60;
    if (!borrando && letra === texto.length) { borrando = true; espera = 1600; }
    else if (borrando && letra === 0) { borrando = false; frase = (frase + 1) % FRASES_PORTADA.length; espera = 300; }
    setTimeout(paso, espera);
  };
  paso();
}

/** Saluda por el gamertag si hay perfil guardado. */
function mostrarSaludo() {
  const perfil = obtenerPerfil();
  $('#saludo').textContent = perfil ? `¡Hola, @${perfil.gamertag}! · 6 APIs conectadas` : 'Datos en vivo · 6 APIs conectadas';
  $('[data-cy="cta-perfil"]').textContent = perfil ? 'Ver mi perfil' : 'Crear mi perfil';
}

function ponerEstadistica(nombre, valor) {
  const el = $(`[data-stat="${nombre}"]`);
  if (el) contarHasta(el, valor);
}

/** Cada contador se llena por separado; si una API falla, su contador queda en "—". */
function cargarEstadisticas() {
  obtenerAmiibos().then((l) => ponerEstadistica('amiibo', l.length)).catch(() => {});
  contarPokemon().then((n) => ponerEstadistica('pokemon', n)).catch(() => {});
  obtenerAgentes().then((l) => ponerEstadistica('valorant', l.length)).catch(() => {});
  obtenerTiendas().then((l) => ponerEstadistica('tiendas', l.filter((t) => Number(t.isActive) === 1).length)).catch(() => {});
  ponerEstadistica('biblioteca', obtenerJuegosBiblioteca().length);
}

async function cargarOfertasDestacadas() {
  const grid = $('#ofertasDestacadas');
  mostrarCargando(grid, 4);
  try {
    const [ofertas, tiendas] = await Promise.all([
      obtenerOfertas({ onSale: 1, AAA: 1, sortBy: 'Deal Rating', pageSize: 30 }),
      obtenerMapaTiendas().catch(() => ({})),
    ]);
    const vistos = new Set();
    const unicas = ofertas.filter((o) => !vistos.has(o.gameID) && vistos.add(o.gameID)).slice(0, 8);
    if (!unicas.length) { mostrarVacio(grid, 'No hay ofertas AAA en este momento.'); return; }
    grid.innerHTML = unicas.map((o) => tarjetaOferta(o, tiendas)).join('');
    observarApariciones();
  } catch (error) {
    mostrarError(grid, error, cargarOfertasDestacadas);
  }
}

function iniciarInicio() {
  escribirFrases();
  mostrarSaludo();
  cargarEstadisticas();
  cargarOfertasDestacadas();
}

registrarPagina('inicio', iniciarInicio);
