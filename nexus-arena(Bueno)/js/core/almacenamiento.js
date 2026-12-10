'use strict';
/* =========================================================
   core/almacenamiento.js · Datos guardados en el navegador
   (localStorage): listas, perfil, reseñas y alertas de precio.
   Cada cambio dispara el evento "nexus:cambio" para que las
   páginas se vuelvan a pintar.
   ========================================================= */

const CLAVES = Object.freeze({
  listas: 'nexus-listas-v2',
  perfil: 'nexus-perfil-v1',
  resenas: 'nexus-resenas-v1',
  alertas: 'nexus-alertas-v1',
  servidores: 'nexus-servidores-v1',
  biblioteca: 'nexus-biblioteca-v1',
});

/* ---------- Lectura y escritura genéricas ---------- */
function leerDato(clave, porDefecto) {
  try {
    const texto = localStorage.getItem(clave);
    return texto === null ? porDefecto : JSON.parse(texto);
  } catch {
    return porDefecto;
  }
}

function guardarDato(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch {
    mostrarToast('No se pudo guardar en este navegador (almacenamiento lleno o bloqueado).', 'warn');
    return false;
  }
}

function avisarCambio(tipo) {
  document.dispatchEvent(new CustomEvent('nexus:cambio', { detail: { tipo } }));
}

/* ---------- Registro de lo que se muestra (juegos y personajes) ---------- */
const ENTIDADES = new Map();
const FUENTES = Object.freeze({
  deal: { etiqueta: 'Juego PC', color: '#00f0ff' },
  poke: { etiqueta: 'Pokémon', color: '#ffcb05' },
  val: { etiqueta: 'Valorant', color: '#ff4655' },
  nin: { etiqueta: 'Nintendo', color: '#e60012' },
});

/** entidad: { clave, fuente, id, nombre, img, sub, contener } */
function registrarEntidad(entidad) {
  ENTIDADES.set(entidad.clave, { ...(ENTIDADES.get(entidad.clave) || {}), ...entidad });
  return entidad.clave;
}

/* ---------- Listas ---------- */
const LISTAS_INICIALES = [
  { id: 'fav', nombre: 'Favoritos', fija: true, elementos: [] },
  { id: 'probar', nombre: 'Por probar', fija: true, elementos: [] },
  { id: 'completados', nombre: 'Completados', fija: true, elementos: [] },
];

let listas = cargarListas();

function cargarListas() {
  const datos = leerDato(CLAVES.listas, null);
  return Array.isArray(datos) && datos.length ? datos : JSON.parse(JSON.stringify(LISTAS_INICIALES));
}
function guardarListas() {
  guardarDato(CLAVES.listas, listas);
  actualizarContadorListas();
  avisarCambio('listas');
}
function buscarLista(id) { return listas.find((l) => l.id === id); }
function estaEnLista(idLista, clave) { return Boolean(buscarLista(idLista)?.elementos.some((e) => e.clave === clave)); }
function buscarElementoGuardado(clave) { return listas.flatMap((l) => l.elementos).find((e) => e.clave === clave); }

/** Agrega o quita un elemento de una lista. Devuelve true si quedó agregado. */
function alternarEnLista(idLista, clave) {
  const lista = buscarLista(idLista);
  const entidad = ENTIDADES.get(clave) || buscarElementoGuardado(clave);
  if (!lista || !entidad) return false;

  const posicion = lista.elementos.findIndex((e) => e.clave === clave);
  if (posicion >= 0) {
    lista.elementos.splice(posicion, 1);
    mostrarToast(`Quitado de «${lista.nombre}»`);
  } else {
    const { fuente, id, nombre, img, sub, contener } = entidad;
    lista.elementos.unshift({ clave, fuente, id, nombre, img, sub, contener, agregado: Date.now() });
    mostrarToast(`Guardado en «${lista.nombre}»`);
  }
  guardarListas();
  sincronizarFavoritos(clave);
  return posicion < 0;
}

/** Crea una lista si el nombre pasa la validación. */
function crearLista(nombre) {
  const validacion = validarNombreLista(nombre, listas);
  if (!validacion.valido) return { ok: false, error: validacion.mensaje };
  const lista = { id: 'l' + Date.now(), nombre: nombre.trim(), fija: false, elementos: [] };
  listas.push(lista);
  guardarListas();
  return { ok: true, lista };
}

function eliminarLista(id) {
  const lista = buscarLista(id);
  if (!lista || lista.fija) return false;
  listas = listas.filter((l) => l.id !== id);
  guardarListas();
  return true;
}

function vaciarLista(id) {
  const lista = buscarLista(id);
  if (!lista) return false;
  lista.elementos = [];
  guardarListas();
  return true;
}

/** Importa una lista desde un objeto ya leído del JSON. */
function importarLista(datos) {
  const validacion = validarListaImportada(datos);
  if (!validacion.valido) return { ok: false, error: validacion.mensaje };
  let nombre = datos.nombre.trim().slice(0, REGLAS.nombreLista.max);
  if (listas.some((l) => normalizarTexto(l.nombre) === normalizarTexto(nombre))) nombre = `${nombre.slice(0, 22)} (importada)`;
  const nombreValido = validarNombreLista(nombre, listas);
  if (!nombreValido.valido) return { ok: false, error: nombreValido.mensaje };
  const lista = { id: 'l' + Date.now(), nombre, fija: false, elementos: datos.elementos };
  listas.push(lista);
  guardarListas();
  return { ok: true, lista };
}

/** Descarga una lista como archivo .json */
function exportarLista(id) {
  const lista = buscarLista(id);
  if (!lista) return;
  const blob = new Blob([JSON.stringify(lista, null, 2)], { type: 'application/json' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = `${normalizarTexto(lista.nombre).replace(/[^a-z0-9]+/g, '-') || 'lista'}.json`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

function contarElementosGuardados() {
  return new Set(listas.flatMap((l) => l.elementos.map((e) => e.clave))).size;
}

/* ---------- Ayudas visuales de listas ---------- */
const ICONO_CORAZON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8 3.6 4.5 7.2 4.5c2 0 3.5 1.1 4.8 2.8 1.3-1.7 2.8-2.8 4.8-2.8 3.6 0 5.7 3.5 4.5 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';

function botonFavorito(clave) {
  const activo = estaEnLista('fav', clave);
  return `<button type="button" class="fav-btn${activo ? ' on' : ''}" data-fav="${esc(clave)}" aria-pressed="${activo}"
    aria-label="Agregar o quitar de Favoritos" data-cy="btn-favorito">${ICONO_CORAZON}</button>`;
}

function sincronizarFavoritos(clave) {
  const activo = estaEnLista('fav', clave);
  $$(`[data-fav="${CSS.escape(clave)}"]`).forEach((b) => {
    b.classList.toggle('on', activo);
    b.setAttribute('aria-pressed', String(activo));
  });
}

function actualizarContadorListas() {
  const contador = $('#contadorListas');
  if (!contador) return;
  const total = String(contarElementosGuardados());
  if (contador.textContent === total) return;
  contador.textContent = total;
  contador.classList.remove('bump');
  void contador.offsetWidth;
  contador.classList.add('bump');
}

/* ---------- Perfil de jugador ---------- */
function obtenerPerfil() { return leerDato(CLAVES.perfil, null); }

function guardarPerfil(datos) {
  const validacion = validarPerfil(datos);
  if (!validacion.valido) return { ok: false, errores: validacion.errores };
  const anterior = obtenerPerfil();
  const perfil = {
    nombre: datos.nombre.trim(),
    gamertag: datos.gamertag.trim(),
    correo: datos.correo.trim().toLowerCase(),
    edad: Number(datos.edad),
    plataforma: datos.plataforma,
    generos: [...datos.generos],
    nivel: datos.nivel,
    bio: String(datos.bio || '').trim(),
    creado: anterior?.creado || Date.now(),
    actualizado: Date.now(),
  };
  guardarDato(CLAVES.perfil, perfil);
  avisarCambio('perfil');
  return { ok: true, perfil };
}

function eliminarPerfil() {
  try { localStorage.removeItem(CLAVES.perfil); } catch { /* sin acceso */ }
  avisarCambio('perfil');
}

/* ---------- Reseñas (una por juego o personaje) ---------- */
function obtenerResenas() { return leerDato(CLAVES.resenas, {}); }
function obtenerResena(clave) { return obtenerResenas()[clave] || null; }

function guardarResena(clave, calificacion, comentario) {
  const validacion = validarResena(calificacion, comentario);
  if (!validacion.valido) return { ok: false, errores: validacion.errores };
  const resenas = obtenerResenas();
  const entidad = ENTIDADES.get(clave) || buscarElementoGuardado(clave) || {};
  resenas[clave] = {
    calificacion: Number(calificacion),
    comentario: String(comentario).trim(),
    nombre: entidad.nombre || clave,
    fecha: Date.now(),
  };
  guardarDato(CLAVES.resenas, resenas);
  avisarCambio('resenas');
  return { ok: true };
}

function eliminarResena(clave) {
  const resenas = obtenerResenas();
  delete resenas[clave];
  guardarDato(CLAVES.resenas, resenas);
  avisarCambio('resenas');
}

function estrellasTexto(calificacion) {
  const n = Math.max(0, Math.min(5, Number(calificacion) || 0));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

/* ---------- Alertas de precio ---------- */
function obtenerAlertas() { return leerDato(CLAVES.alertas, []); }

function crearAlerta({ idJuego, nombre, precioObjetivo, precioActual }) {
  const validacion = validarPrecioObjetivo(precioObjetivo, precioActual);
  if (!validacion.valido) return { ok: false, error: validacion.mensaje };
  const alertas = obtenerAlertas();
  if (alertas.some((a) => a.idJuego === String(idJuego))) return { ok: false, error: 'Ya tienes una alerta para este juego.' };
  alertas.unshift({
    id: 'a' + Date.now(),
    idJuego: String(idJuego),
    nombre,
    precioObjetivo: Number(String(precioObjetivo).replace(',', '.')),
    precioActual: Number(precioActual),
    revisada: Date.now(),
  });
  guardarDato(CLAVES.alertas, alertas);
  avisarCambio('alertas');
  return { ok: true };
}

function eliminarAlerta(id) {
  guardarDato(CLAVES.alertas, obtenerAlertas().filter((a) => a.id !== id));
  avisarCambio('alertas');
}

function actualizarPrecioAlerta(id, precioActual) {
  const alertas = obtenerAlertas();
  const alerta = alertas.find((a) => a.id === id);
  if (!alerta) return;
  alerta.precioActual = Number(precioActual);
  alerta.revisada = Date.now();
  guardarDato(CLAVES.alertas, alertas);
}

/* ---------- Servidores de Minecraft guardados ---------- */
function obtenerServidores() { return leerDato(CLAVES.servidores, []); }

function guardarServidor(direccion, edicion) {
  const validacion = validarDireccionServidor(direccion);
  if (!validacion.valido) return { ok: false, error: validacion.mensaje };
  const servidores = obtenerServidores();
  const texto = validacion.puerto ? `${validacion.host}:${validacion.puerto}` : validacion.host;
  if (servidores.some((s) => s.direccion === texto && s.edicion === edicion)) return { ok: false, error: 'Ese servidor ya está guardado.' };
  if (servidores.length >= 10) return { ok: false, error: 'Máximo 10 servidores guardados.' };
  servidores.unshift({ id: 's' + Date.now(), direccion: texto, edicion, guardado: Date.now() });
  guardarDato(CLAVES.servidores, servidores);
  avisarCambio('servidores');
  return { ok: true };
}

function eliminarServidor(id) {
  guardarDato(CLAVES.servidores, obtenerServidores().filter((s) => s.id !== id));
  avisarCambio('servidores');
}

/* ---------- Mi biblioteca (CRUD de juegos propios) ---------- */
function obtenerJuegosBiblioteca() { return leerDato(CLAVES.biblioteca, []); }

/** Crea o actualiza un juego. Si datos.id existe, lo edita. */
function guardarJuegoBiblioteca(datos) {
  const validacion = validarJuego(datos);
  if (!validacion.valido) return { ok: false, errores: validacion.errores };
  const juegos = obtenerJuegosBiblioteca();
  const nombre = datos.nombre.trim();
  const repetido = juegos.find((j) => normalizarTexto(j.nombre) === normalizarTexto(nombre) && j.plataforma === datos.plataforma && j.id !== datos.id);
  if (repetido) return { ok: false, errores: { nombre: 'Ya tienes este juego en esa plataforma.' } };
  if (!datos.id && juegos.length >= REGLAS.juego.maxJuegos) return { ok: false, errores: { nombre: `Máximo ${REGLAS.juego.maxJuegos} juegos.` } };

  const juego = {
    id: datos.id || 'j' + Date.now(),
    nombre,
    plataforma: datos.plataforma,
    estado: datos.estado,
    horas: Number(String(datos.horas).replace(',', '.')),
    fechaInicio: datos.fechaInicio,
    calificacion: datos.calificacion ? Number(datos.calificacion) : null,
    notas: String(datos.notas || '').trim(),
    creado: Date.now(),
  };
  const posicion = juegos.findIndex((j) => j.id === juego.id);
  if (posicion >= 0) {
    juego.creado = juegos[posicion].creado;
    juegos[posicion] = juego;
  } else {
    juegos.unshift(juego);
  }
  guardarDato(CLAVES.biblioteca, juegos);
  avisarCambio('biblioteca');
  return { ok: true, juego, editado: posicion >= 0 };
}

function eliminarJuegoBiblioteca(id) {
  guardarDato(CLAVES.biblioteca, obtenerJuegosBiblioteca().filter((j) => j.id !== id));
  avisarCambio('biblioteca');
}
