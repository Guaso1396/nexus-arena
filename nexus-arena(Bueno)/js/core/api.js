'use strict';
/* =========================================================
   core/api.js · Conexión con las 5 APIs públicas
   Todas las peticiones pasan por obtenerJSON(), que guarda
   las respuestas en caché para no repetir llamadas.
   ========================================================= */

const API = Object.freeze({
  cheapshark: 'https://www.cheapshark.com/api/1.0',
  poke: 'https://pokeapi.co/api/v2',
  valorant: 'https://valorant-api.com/v1',
  amiibo: ['https://amiiboapi.org/api', 'https://www.amiiboapi.com/api'],
  mcsrvstat: 'https://api.mcsrvstat.us',
});

const UNA_HORA = 60 * 60 * 1000;
const UNA_SEMANA = 7 * 24 * UNA_HORA;
const QUINCE_MIN = 15 * 60 * 1000;
const cacheMemoria = new Map();

/* ---------- Caché en sessionStorage ---------- */
function leerCacheSesion(url, ttl) {
  try {
    const guardado = JSON.parse(sessionStorage.getItem('nx:' + url));
    if (guardado && Date.now() - guardado.t < ttl) return guardado.d;
  } catch { /* sessionStorage no disponible */ }
  return undefined;
}

function guardarCacheSesion(url, datos) {
  try { sessionStorage.setItem('nx:' + url, JSON.stringify({ t: Date.now(), d: datos })); } catch { /* lleno */ }
}

/** Traduce los errores técnicos a mensajes entendibles. */
function traducirErrorRed(error, respuesta) {
  if (respuesta && respuesta.status === 429) return new Error('La API recibió demasiadas peticiones. Espera un momento y reintenta.');
  if (respuesta && !respuesta.ok) return new Error(`La API respondió con error ${respuesta.status}.`);
  if (error && error.name === 'AbortError') return new Error('La API tardó demasiado en responder.');
  if (error instanceof TypeError) return new Error('Sin conexión con la API. Revisa tu internet.');
  return error;
}

/** Pide un JSON con caché y tiempo límite de 15 s. */
function obtenerJSON(url, { ttl = UNA_HORA } = {}) {
  if (cacheMemoria.has(url)) return cacheMemoria.get(url);

  const enCache = leerCacheSesion(url, ttl);
  if (enCache !== undefined) {
    const promesa = Promise.resolve(enCache);
    cacheMemoria.set(url, promesa);
    return promesa;
  }

  const peticion = (async () => {
    const control = new AbortController();
    const limite = setTimeout(() => control.abort(), 15000);
    let respuesta;
    try {
      respuesta = await fetch(url, { signal: control.signal });
      if (!respuesta.ok) throw traducirErrorRed(null, respuesta);
      const datos = await respuesta.json();
      guardarCacheSesion(url, datos);
      return datos;
    } catch (error) {
      throw traducirErrorRed(error, respuesta && !respuesta.ok ? respuesta : null);
    } finally {
      clearTimeout(limite);
    }
  })();

  cacheMemoria.set(url, peticion);
  peticion.catch(() => cacheMemoria.delete(url));
  return peticion;
}

/* ---------- CheapShark (ofertas de PC, precios en USD) ---------- */
function obtenerTiendas() { return obtenerJSON(`${API.cheapshark}/stores`, { ttl: 24 * UNA_HORA }); }

let mapaTiendas = null;
async function obtenerMapaTiendas() {
  if (mapaTiendas) return mapaTiendas;
  const tiendas = await obtenerTiendas();
  mapaTiendas = Object.fromEntries(tiendas.map((t) => [t.storeID, t]));
  return mapaTiendas;
}

function obtenerOfertas(parametros) {
  return obtenerJSON(`${API.cheapshark}/deals?${construirQuery(parametros)}`, { ttl: QUINCE_MIN });
}
function buscarJuegos(titulo) {
  return obtenerJSON(`${API.cheapshark}/games?${construirQuery({ title: titulo, limit: 40 })}`, { ttl: QUINCE_MIN });
}
function obtenerJuego(idJuego) {
  return obtenerJSON(`${API.cheapshark}/games?id=${encodeURIComponent(idJuego)}`, { ttl: QUINCE_MIN });
}
function iconoTienda(tienda) {
  return tienda && tienda.images && tienda.images.icon ? `https://www.cheapshark.com${tienda.images.icon}` : '';
}
function imagenSteam(appId) {
  return appId ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg` : '';
}
/** Enlace obligatorio de CheapShark para enviar al usuario a una oferta. */
function enlaceOferta(dealID) { return `https://www.cheapshark.com/redirect?dealID=${dealID}`; }

/* ---------- PokéAPI ---------- */
function obtenerListaPokemon(desde, hasta) {
  return obtenerJSON(`${API.poke}/pokemon?${construirQuery({ limit: hasta - desde + 1, offset: desde - 1 })}`, { ttl: UNA_SEMANA });
}
function obtenerPokemon(id) { return obtenerJSON(`${API.poke}/pokemon/${id}`, { ttl: UNA_SEMANA }); }
function obtenerEspecie(id) { return obtenerJSON(`${API.poke}/pokemon-species/${id}`, { ttl: UNA_SEMANA }); }
function obtenerTipoPokemon(tipo) { return obtenerJSON(`${API.poke}/type/${tipo}`, { ttl: UNA_SEMANA }); }
function contarPokemon() { return obtenerJSON(`${API.poke}/pokemon-species?limit=1`, { ttl: UNA_SEMANA }).then((d) => d.count); }

/* ---------- Valorant-API (en español de México) ---------- */
function obtenerAgentes() {
  return obtenerJSON(`${API.valorant}/agents?isPlayableCharacter=true&language=es-MX`).then((r) => r.data);
}

/* ---------- AmiiboAPI (Nintendo) ---------- */
/** Prueba el dominio principal y, si falla, el alternativo. */
async function obtenerAmiibos() {
  let ultimoError;
  for (const base of API.amiibo) {
    try {
      const datos = await obtenerJSON(`${base}/amiibo/`, { ttl: UNA_SEMANA });
      return datos.amiibo.map((a) => ({ ...a, clave: `${a.head}${a.tail}` }));
    } catch (error) {
      ultimoError = error;
    }
  }
  throw ultimoError;
}

/* ---------- Minecraft ---------- */
/** edicion: 'java' | 'bedrock'. Las respuestas se guardan 5 minutos en caché. */
function consultarServidor(direccion, edicion = 'java') {
  const ruta = edicion === 'bedrock' ? 'bedrock/3' : '3';
  return obtenerJSON(`${API.mcsrvstat}/${ruta}/${encodeURIComponent(direccion)}`, { ttl: 5 * 60 * 1000 });
}
function imagenesSkin(usuario) {
  const u = encodeURIComponent(usuario);
  return {
    cabeza: `https://mc-heads.net/avatar/${u}/128`,
    cabezaRespaldo: `https://crafthead.net/avatar/${u}/128`,
    cuerpo: `https://mc-heads.net/body/${u}/240`,
    cuerpoRespaldo: `https://crafthead.net/body/${u}`,
  };
}
