'use strict';
/* =========================================================
   core/validaciones.js · Reglas de negocio como FUNCIONES PURAS
   ---------------------------------------------------------
   Ninguna función de este archivo toca el DOM ni el almacenamiento:
   reciben datos y devuelven un resultado. Por eso son ideales para
   pruebas de CAJA BLANCA (recorrer cada rama "if") y CAJA NEGRA
   (particiones de equivalencia y valores límite).

   Desde Cypress se pueden llamar así:
     cy.window().then((win) => win.Validaciones.validarEdad(12));
   ========================================================= */

/* Reglas centralizadas (los límites aparecen en docs/casos-de-uso.md) */
const REGLAS = Object.freeze({
  nombre: { min: 3, max: 40 },
  gamertag: { min: 3, max: 16 },
  correo: { max: 254 },
  edad: { min: 13, max: 99 },
  generos: { min: 1, max: 3 },
  bio: { max: 200 },
  nombreLista: { min: 3, max: 30, maxListas: 20 },
  resena: { calMin: 1, calMax: 5, comentarioMin: 10, comentarioMax: 280 },
  precio: { min: 0.01, max: 999.99 },
  importar: { maxElementos: 500 },
  servidor: { puertoMin: 1, puertoMax: 65535, max: 253 },
  usuarioMinecraft: { min: 3, max: 16 },
  juego: { nombreMin: 2, nombreMax: 60, horasMax: 10000, notasMax: 150, maxJuegos: 200 },
});
const PLATAFORMAS_VALIDAS = ['pc', 'playstation', 'xbox', 'switch', 'movil'];
const NIVELES_VALIDOS = ['casual', 'intermedio', 'competitivo'];
const FUENTES_VALIDAS = ['deal', 'poke', 'val', 'nin'];
const ESTADOS_JUEGO = ['jugando', 'completado', 'pendiente', 'abandonado'];

/** Forma estándar de respuesta de un validador de un solo campo. */
function resultado(valido, mensaje = '') { return { valido, mensaje }; }

/* ---------- Perfil de jugador ---------- */

function validarNombre(nombre) {
  const t = String(nombre ?? '').trim();
  if (t === '') return resultado(false, 'El nombre es obligatorio.');
  if (t.length < REGLAS.nombre.min) return resultado(false, `Mínimo ${REGLAS.nombre.min} caracteres.`);
  if (t.length > REGLAS.nombre.max) return resultado(false, `Máximo ${REGLAS.nombre.max} caracteres.`);
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/.test(t)) return resultado(false, 'Solo se permiten letras y espacios.');
  if (t.replace(/ /g, '').length < REGLAS.nombre.min) return resultado(false, `Mínimo ${REGLAS.nombre.min} letras.`);
  return resultado(true);
}

function validarGamertag(gamertag) {
  const t = String(gamertag ?? '').trim();
  if (t === '') return resultado(false, 'El gamertag es obligatorio.');
  if (t.length < REGLAS.gamertag.min) return resultado(false, `Mínimo ${REGLAS.gamertag.min} caracteres.`);
  if (t.length > REGLAS.gamertag.max) return resultado(false, `Máximo ${REGLAS.gamertag.max} caracteres.`);
  if (!/^[A-Za-z0-9_]+$/.test(t)) return resultado(false, 'Solo letras sin tilde, números y guion bajo.');
  if (/^\d+$/.test(t)) return resultado(false, 'No puede tener solo números.');
  if (t.startsWith('_') || t.endsWith('_')) return resultado(false, 'No puede empezar ni terminar con guion bajo.');
  return resultado(true);
}

function validarCorreo(correo) {
  const t = String(correo ?? '').trim();
  if (t === '') return resultado(false, 'El correo es obligatorio.');
  if (t.length > REGLAS.correo.max) return resultado(false, 'El correo es demasiado largo.');
  const usuario = t.split('@')[0];
  if (t.includes('..') || usuario.startsWith('.') || usuario.endsWith('.')) return resultado(false, 'Escribe un correo válido (ej: nombre@dominio.com).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return resultado(false, 'Escribe un correo válido (ej: nombre@dominio.com).');
  return resultado(true);
}

function validarEdad(edad) {
  if (edad === '' || edad === null || edad === undefined) return resultado(false, 'La edad es obligatoria.');
  const n = Number(edad);
  if (!Number.isFinite(n)) return resultado(false, 'La edad debe ser un número.');
  if (!Number.isInteger(n)) return resultado(false, 'La edad debe ser un número entero.');
  if (n < REGLAS.edad.min) return resultado(false, `Debes tener al menos ${REGLAS.edad.min} años.`);
  if (n > REGLAS.edad.max) return resultado(false, `La edad máxima es ${REGLAS.edad.max}.`);
  return resultado(true);
}

function validarPlataforma(plataforma) {
  if (!plataforma) return resultado(false, 'Selecciona una plataforma.');
  if (!PLATAFORMAS_VALIDAS.includes(plataforma)) return resultado(false, 'Plataforma no válida.');
  return resultado(true);
}

function validarGeneros(generos) {
  if (!Array.isArray(generos)) return resultado(false, 'Formato de géneros no válido.');
  if (generos.length < REGLAS.generos.min) return resultado(false, 'Elige al menos 1 género.');
  if (generos.length > REGLAS.generos.max) return resultado(false, `Máximo ${REGLAS.generos.max} géneros.`);
  return resultado(true);
}

function validarNivel(nivel) {
  if (!nivel) return resultado(false, 'Elige tu nivel de juego.');
  if (!NIVELES_VALIDOS.includes(nivel)) return resultado(false, 'Nivel no válido.');
  return resultado(true);
}

function validarBio(bio) {
  const t = String(bio ?? '');
  if (t.length > REGLAS.bio.max) return resultado(false, `Máximo ${REGLAS.bio.max} caracteres (llevas ${t.length}).`);
  return resultado(true);
}

function validarTerminos(acepto) {
  if (acepto !== true) return resultado(false, 'Debes aceptar las reglas de la comunidad.');
  return resultado(true);
}

/** Valida el perfil completo. Devuelve { valido, errores: { campo: mensaje } } */
function validarPerfil(datos = {}) {
  const revisiones = {
    nombre: validarNombre(datos.nombre),
    gamertag: validarGamertag(datos.gamertag),
    correo: validarCorreo(datos.correo),
    edad: validarEdad(datos.edad),
    plataforma: validarPlataforma(datos.plataforma),
    generos: validarGeneros(datos.generos),
    nivel: validarNivel(datos.nivel),
    bio: validarBio(datos.bio),
    terminos: validarTerminos(datos.terminos),
  };
  const errores = {};
  Object.entries(revisiones).forEach(([campo, r]) => { if (!r.valido) errores[campo] = r.mensaje; });
  return { valido: Object.keys(errores).length === 0, errores };
}

/* ---------- Listas ---------- */

/** listasExistentes: arreglo de listas actuales [{ nombre }] */
function validarNombreLista(nombre, listasExistentes = []) {
  const t = String(nombre ?? '').trim();
  if (t === '') return resultado(false, 'Escribe un nombre para la lista.');
  if (t.length < REGLAS.nombreLista.min) return resultado(false, `Mínimo ${REGLAS.nombreLista.min} caracteres.`);
  if (t.length > REGLAS.nombreLista.max) return resultado(false, `Máximo ${REGLAS.nombreLista.max} caracteres.`);
  if (listasExistentes.length >= REGLAS.nombreLista.maxListas) return resultado(false, `Solo puedes tener ${REGLAS.nombreLista.maxListas} listas.`);
  const normal = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  if (listasExistentes.some((l) => normal(l.nombre) === normal(t))) return resultado(false, 'Ya existe una lista con ese nombre.');
  return resultado(true);
}

/** Revisa que un archivo JSON importado tenga la forma de una lista. */
function validarListaImportada(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return resultado(false, 'El archivo no contiene una lista válida.');
  if (typeof datos.nombre !== 'string' || datos.nombre.trim() === '') return resultado(false, 'La lista no tiene nombre.');
  if (!Array.isArray(datos.elementos)) return resultado(false, 'La lista no tiene elementos.');
  if (datos.elementos.length > REGLAS.importar.maxElementos) return resultado(false, `Máximo ${REGLAS.importar.maxElementos} elementos.`);
  const malo = datos.elementos.find((e) => (
    !e || typeof e.clave !== 'string' || typeof e.nombre !== 'string' || !FUENTES_VALIDAS.includes(e.fuente)
  ));
  if (malo) return resultado(false, 'Hay elementos con formato incorrecto.');
  return resultado(true);
}

/* ---------- Reseñas ---------- */

function validarResena(calificacion, comentario) {
  const errores = {};
  const n = Number(calificacion);
  if (!Number.isInteger(n) || n < REGLAS.resena.calMin || n > REGLAS.resena.calMax) {
    errores.calificacion = `Elige de ${REGLAS.resena.calMin} a ${REGLAS.resena.calMax} estrellas.`;
  }
  const t = String(comentario ?? '').trim();
  if (t.length < REGLAS.resena.comentarioMin) errores.comentario = `El comentario necesita mínimo ${REGLAS.resena.comentarioMin} caracteres.`;
  else if (t.length > REGLAS.resena.comentarioMax) errores.comentario = `Máximo ${REGLAS.resena.comentarioMax} caracteres.`;
  return { valido: Object.keys(errores).length === 0, errores };
}

/* ---------- Ofertas y alertas de precio ---------- */

/** El precio objetivo debe estar entre 0,01 y 999,99, con máximo 2 decimales y ser MENOR al precio actual. */
function validarPrecioObjetivo(valor, precioActual) {
  const texto = String(valor ?? '').trim().replace(',', '.');
  if (texto === '') return resultado(false, 'Escribe el precio que quieres pagar.');
  const n = Number(texto);
  if (!Number.isFinite(n)) return resultado(false, 'El precio debe ser un número.');
  if (!/^\d+(\.\d{1,2})?$/.test(texto)) return resultado(false, 'Usa máximo 2 decimales y sin signos.');
  if (n < REGLAS.precio.min) return resultado(false, 'El precio mínimo es US$0,01.');
  if (n > REGLAS.precio.max) return resultado(false, 'El precio máximo es US$999,99.');
  if (precioActual !== undefined && precioActual !== null && n >= Number(precioActual)) {
    return resultado(false, `Debe ser menor al precio actual (US$${Number(precioActual).toFixed(2)}).`);
  }
  return resultado(true);
}

/** Estado de una alerta: 'alcanzada' | 'pendiente' | 'invalida' */
function evaluarAlerta(precioActual, precioObjetivo) {
  const actual = Number(precioActual);
  const objetivo = Number(precioObjetivo);
  if (!Number.isFinite(actual) || !Number.isFinite(objetivo)) return 'invalida';
  if (actual < 0 || objetivo <= 0) return 'invalida';
  if (actual <= objetivo) return 'alcanzada';
  return 'pendiente';
}

/** Porcentaje de descuento entero entre 0 y 100. */
function calcularDescuento(precioNormal, precioOferta) {
  const normal = Number(precioNormal);
  const oferta = Number(precioOferta);
  if (!Number.isFinite(normal) || !Number.isFinite(oferta) || normal <= 0) return 0;
  if (oferta >= normal) return 0;
  if (oferta <= 0) return 100;
  return Math.round((1 - oferta / normal) * 100);
}

/** 'alta' (75+), 'media' (50-74), 'baja' (1-49) o 'sin-dato'. */
function clasificarMetacritic(puntaje) {
  const n = Number(puntaje);
  if (!Number.isFinite(n) || n <= 0) return 'sin-dato';
  if (n >= 75) return 'alta';
  if (n >= 50) return 'media';
  return 'baja';
}

/* ---------- Minecraft ---------- */

/**
 * Dirección de servidor: dominio (mc.hypixel.net) o IPv4 (192.168.1.10), con puerto opcional (:25565).
 * Devuelve { valido, mensaje, host, puerto }
 */
function validarDireccionServidor(direccion) {
  const t = String(direccion ?? '').trim().toLowerCase();
  if (t === '') return { ...resultado(false, 'Escribe la dirección del servidor.'), host: '', puerto: null };
  if (t.length > REGLAS.servidor.max) return { ...resultado(false, 'La dirección es demasiado larga.'), host: '', puerto: null };
  if (/\s/.test(t)) return { ...resultado(false, 'La dirección no puede tener espacios.'), host: '', puerto: null };

  const partes = t.split(':');
  if (partes.length > 2) return { ...resultado(false, 'Formato no válido. Usa dominio:puerto.'), host: '', puerto: null };
  const [host, textoPuerto] = partes;

  let puerto = null;
  if (textoPuerto !== undefined) {
    if (!/^\d+$/.test(textoPuerto)) return { ...resultado(false, 'El puerto debe ser un número.'), host, puerto: null };
    puerto = Number(textoPuerto);
    if (puerto < REGLAS.servidor.puertoMin || puerto > REGLAS.servidor.puertoMax) {
      return { ...resultado(false, 'El puerto debe estar entre 1 y 65535.'), host, puerto: null };
    }
  }

  const esIP = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  if (esIP) {
    if (host.split('.').some((n) => Number(n) > 255)) return { ...resultado(false, 'IP no válida (cada número va de 0 a 255).'), host, puerto };
    return { ...resultado(true), host, puerto };
  }
  if (!/^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(host)) {
    return { ...resultado(false, 'Escribe un dominio válido (ej: mc.hypixel.net) o una IP.'), host, puerto };
  }
  return { ...resultado(true), host, puerto };
}

/** Usuario de Minecraft Java: 3 a 16 caracteres, letras, números o guion bajo. */
function validarUsuarioMinecraft(usuario) {
  const t = String(usuario ?? '').trim();
  if (t === '') return resultado(false, 'Escribe un nombre de usuario.');
  if (t.length < REGLAS.usuarioMinecraft.min) return resultado(false, `Mínimo ${REGLAS.usuarioMinecraft.min} caracteres.`);
  if (t.length > REGLAS.usuarioMinecraft.max) return resultado(false, `Máximo ${REGLAS.usuarioMinecraft.max} caracteres.`);
  if (!/^[A-Za-z0-9_]+$/.test(t)) return resultado(false, 'Solo letras sin tilde, números y guion bajo.');
  return resultado(true);
}

/* ---------- Mi biblioteca ---------- */

/** hoy: fecha "AAAA-MM-DD" de referencia (se puede pasar en las pruebas). */
function validarJuego(datos = {}, hoy = new Date().toISOString().slice(0, 10)) {
  const errores = {};
  const nombre = String(datos.nombre ?? '').trim();
  if (nombre === '') errores.nombre = 'El nombre es obligatorio.';
  else if (nombre.length < REGLAS.juego.nombreMin) errores.nombre = `Mínimo ${REGLAS.juego.nombreMin} caracteres.`;
  else if (nombre.length > REGLAS.juego.nombreMax) errores.nombre = `Máximo ${REGLAS.juego.nombreMax} caracteres.`;

  const plataforma = validarPlataforma(datos.plataforma);
  if (!plataforma.valido) errores.plataforma = plataforma.mensaje;

  if (!datos.estado) errores.estado = 'Elige un estado.';
  else if (!ESTADOS_JUEGO.includes(datos.estado)) errores.estado = 'Estado no válido.';

  const textoHoras = String(datos.horas ?? '').trim().replace(',', '.');
  if (textoHoras === '') errores.horas = 'Escribe las horas jugadas (puede ser 0).';
  else if (!/^\d+(\.\d)?$/.test(textoHoras)) errores.horas = 'Usa un número positivo con máximo 1 decimal.';
  else if (Number(textoHoras) > REGLAS.juego.horasMax) errores.horas = `Máximo ${formatoHoras(REGLAS.juego.horasMax)} horas.`;
  else if (datos.estado === 'completado' && Number(textoHoras) === 0) errores.horas = 'Un juego completado debe tener más de 0 horas.';

  const fecha = String(datos.fechaInicio ?? '');
  if (fecha === '') errores.fechaInicio = 'Elige la fecha en que empezaste.';
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) errores.fechaInicio = 'Fecha no válida.';
  else if (fecha > hoy) errores.fechaInicio = 'La fecha no puede ser futura.';
  else if (fecha < '1970-01-01') errores.fechaInicio = 'La fecha es demasiado antigua.';

  if (datos.calificacion !== '' && datos.calificacion !== undefined && datos.calificacion !== null) {
    const c = Number(datos.calificacion);
    if (!Number.isInteger(c) || c < 1 || c > 5) errores.calificacion = 'La calificación va de 1 a 5.';
  }

  if (String(datos.notas ?? '').length > REGLAS.juego.notasMax) errores.notas = `Máximo ${REGLAS.juego.notasMax} caracteres.`;

  return { valido: Object.keys(errores).length === 0, errores };
}

function formatoHoras(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

/** Totales de la biblioteca: { total, horas, completados, porcentajeCompletado, promedioCalificacion, masJugado } */
function calcularResumenBiblioteca(juegos = []) {
  if (!Array.isArray(juegos) || juegos.length === 0) {
    return { total: 0, horas: 0, completados: 0, porcentajeCompletado: 0, promedioCalificacion: null, masJugado: null };
  }
  const horas = juegos.reduce((suma, j) => suma + (Number(j.horas) || 0), 0);
  const completados = juegos.filter((j) => j.estado === 'completado').length;
  const calificados = juegos.filter((j) => Number(j.calificacion) >= 1);
  const promedio = calificados.length
    ? Math.round((calificados.reduce((s, j) => s + Number(j.calificacion), 0) / calificados.length) * 10) / 10
    : null;
  const masJugado = juegos.reduce((max, j) => ((Number(j.horas) || 0) > (Number(max.horas) || 0) ? j : max), juegos[0]);
  return {
    total: juegos.length,
    horas: Math.round(horas * 10) / 10,
    completados,
    porcentajeCompletado: Math.round((completados / juegos.length) * 100),
    promedioCalificacion: promedio,
    masJugado: Number(masJugado.horas) > 0 ? masJugado.nombre : null,
  };
}

/* Expuestas en un solo objeto:
   - en el navegador: window.Validaciones (para Cypress o la consola)
   - en Node.js: module.exports (para las pruebas unitarias de tests/unitarias) */
const Validaciones = Object.freeze({
  REGLAS, validarNombre, validarGamertag, validarCorreo, validarEdad, validarPlataforma, validarGeneros,
  validarNivel, validarBio, validarTerminos, validarPerfil, validarNombreLista, validarListaImportada,
  validarResena, validarPrecioObjetivo, evaluarAlerta, calcularDescuento, clasificarMetacritic,
  validarDireccionServidor, validarUsuarioMinecraft, validarJuego, calcularResumenBiblioteca,
});
if (typeof window !== 'undefined') window.Validaciones = Validaciones;
if (typeof module !== 'undefined' && module.exports) module.exports = Validaciones;
