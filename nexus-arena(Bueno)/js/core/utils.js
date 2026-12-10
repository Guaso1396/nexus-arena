'use strict';
/* =========================================================
   core/utils.js · Funciones de ayuda generales
   (selección del DOM, texto, formato, estados visuales)
   ========================================================= */

/* ---------- Selección del DOM ---------- */
function $(selector, contexto = document) { return contexto.querySelector(selector); }
function $$(selector, contexto = document) { return Array.from(contexto.querySelectorAll(selector)); }

/* ---------- Texto ---------- */
/** Escapa caracteres especiales para insertar texto seguro en HTML. */
function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/** Quita etiquetas HTML de un texto (descripciones de las APIs). */
function quitarEtiquetas(html) {
  return String(html ?? '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Pone la primera letra en mayúscula. */
function capitalizar(texto) {
  const t = String(texto ?? '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Pasa a minúsculas y quita tildes para comparar textos. */
function normalizarTexto(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Ejecuta una función solo cuando el usuario deja de escribir. */
function retrasar(funcion, ms = 250) {
  let temporizador;
  return (...args) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => funcion(...args), ms);
  };
}

/** Convierte un objeto en parámetros de URL: {a:1,b:'x y'} → "a=1&b=x%20y". */
function construirQuery(parametros) {
  return Object.entries(parametros)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
}

/** Devuelve un elemento al azar de una lista. */
function elegirAlAzar(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

/* ---------- Formatos ---------- */
const formatoUSD = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
const formatoNumero = new Intl.NumberFormat('es-CO');

function formatearUSD(valor) { return Number(valor) === 0 ? 'Gratis' : formatoUSD.format(Number(valor)); }
function formatearNumero(valor) { return formatoNumero.format(valor); }
function formatearFecha(fecha) {
  return new Date(fecha).toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric' });
}
function rellenarNumero(numero, digitos = 4) { return String(numero).padStart(digitos, '0'); }

/* ---------- Preferencias y rutas ---------- */
const MOVIMIENTO_REDUCIDO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Ruta a la carpeta principal ("./" en index.html, "../" dentro de paginas/). */
function rutaRaiz() { return document.body.dataset.root || './'; }
function rutaDe(ruta) { return rutaRaiz() + ruta; }

/* ---------- Piezas de HTML reutilizables ---------- */
/** Etiqueta <img> con carga diferida y una imagen de respaldo opcional. */
function crearImagen(src, alt, { respaldo = '', clase = '' } = {}) {
  return `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async"` +
    `${respaldo ? ` data-fallback="${esc(respaldo)}"` : ''}${clase ? ` class="${clase}"` : ''}>`;
}

/** Pinta botones de filtro (chips). opciones: [{ valor, texto, color, icono }] */
function pintarChips(contenedor, opciones, valorActivo = '') {
  contenedor.innerHTML = opciones.map((o) => `
    <button type="button" class="chip${o.valor === valorActivo ? ' active' : ''}" data-valor="${esc(o.valor)}"
      data-cy="chip-${esc(o.valor || 'todos')}" ${o.color ? `style="--chip:${o.color}"` : ''}>
      ${o.icono ? `<img src="${esc(o.icono)}" alt="">` : ''}${esc(o.texto)}
    </button>`).join('');
}

/** Escucha los clics en los chips, marca el activo y avisa el valor elegido. */
function alSeleccionarChip(contenedor, callback) {
  contenedor.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    $$('.chip', contenedor).forEach((c) => c.classList.toggle('active', c === chip));
    callback(chip.dataset.valor);
  });
}

/* ---------- Estados visuales de un contenedor ---------- */
function mostrarCargando(contenedor, cantidad = 8) {
  contenedor.innerHTML = Array.from({ length: cantidad }, () => '<div class="skeleton" data-cy="cargando"></div>').join('');
}

function mostrarError(contenedor, error, reintentar) {
  contenedor.innerHTML = `
    <div class="status-box" data-cy="estado-error">
      <strong>No se pudo cargar la información</strong>${esc(error.message || error)}<br>
      <button class="btn-mini" type="button" data-cy="btn-reintentar">Reintentar</button>
    </div>`;
  $('button', contenedor).addEventListener('click', reintentar);
}

function mostrarVacio(contenedor, mensaje) {
  contenedor.innerHTML = `<div class="status-box" data-cy="estado-vacio"><strong>Sin resultados</strong>${esc(mensaje)}</div>`;
}

/** Notificación temporal en la parte inferior. tipo: 'ok' | 'warn' */
function mostrarToast(mensaje, tipo = 'ok') {
  const contenedor = $('#toastWrap');
  if (!contenedor) return;
  const toast = document.createElement('div');
  toast.className = `toast${tipo === 'warn' ? ' warn' : ''}`;
  toast.dataset.cy = 'toast';
  toast.setAttribute('role', 'status');
  toast.textContent = mensaje;
  contenedor.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

/** Anima un número desde 0 hasta el valor objetivo. */
function contarHasta(elemento, objetivo) {
  if (MOVIMIENTO_REDUCIDO) { elemento.textContent = formatearNumero(objetivo); return; }
  const inicio = performance.now();
  const duracion = 1400;
  const paso = (ahora) => {
    const t = Math.min(1, (ahora - inicio) / duracion);
    elemento.textContent = formatearNumero(Math.round(objetivo * (1 - Math.pow(1 - t, 3))));
    if (t < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

/** Muestra los errores de un formulario. errores: { campo: 'mensaje' } */
function mostrarErroresFormulario(form, errores) {
  $$('[data-error]', form).forEach((el) => {
    const campo = el.dataset.error;
    const mensaje = errores[campo] || '';
    el.textContent = mensaje;
    const field = el.closest('.field');
    if (field) {
      field.classList.toggle('invalid', Boolean(mensaje));
      field.classList.toggle('valid', !mensaje && field.dataset.tocado === '1');
    }
  });
}

/** Limpia los errores y estados de un formulario. */
function limpiarErroresFormulario(form) {
  $$('[data-error]', form).forEach((el) => { el.textContent = ''; });
  $$('.field', form).forEach((f) => { f.classList.remove('invalid', 'valid'); delete f.dataset.tocado; });
}

/** Actualiza un contador de caracteres "12/200". */
function actualizarContador(campo, contador, maximo) {
  const largo = campo.value.length;
  contador.textContent = `${largo}/${maximo}`;
  contador.classList.toggle('over', largo > maximo);
}
