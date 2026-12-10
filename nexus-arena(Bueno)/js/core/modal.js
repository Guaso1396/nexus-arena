'use strict';
/* =========================================================
   core/modal.js · Ventana de detalle compartida por todas las APIs
   Cada módulo de js/apis/ registra su función de detalle con
   registrarDetalle('fuente', funcion). La función devuelve
   { clave, acento, html }.
   ========================================================= */

const DETALLES = {};
let ultimoFoco = null;
let turnoModal = 0;
let claveModalActual = '';
let audioActual = null;

function registrarDetalle(fuente, funcion) { DETALLES[fuente] = funcion; }

/** Inserta el HTML del modal y de las notificaciones en la página. */
function crearModal() {
  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal" id="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle" hidden data-cy="modal">
      <div class="modal-backdrop" data-close></div>
      <div class="modal-panel">
        <button class="modal-close" type="button" data-close aria-label="Cerrar" data-cy="btn-cerrar-modal">×</button>
        <div id="modalContenido" data-cy="modal-contenido"></div>
        <div class="modal-lists" id="modalListas" data-cy="modal-listas"></div>
        <div class="modal-review" id="modalResena"></div>
      </div>
    </div>
    <div class="toast-wrap" id="toastWrap" aria-live="polite"></div>`);
}

/** Abre el detalle de un juego o personaje. clave: "fuente:id" (ej: "poke:25") */
async function abrirDetalle(clave) {
  const separador = clave.indexOf(':');
  const fuente = clave.slice(0, separador);
  const id = clave.slice(separador + 1);
  if (!DETALLES[fuente]) return;

  const modal = $('#modal');
  const panel = $('.modal-panel', modal);
  const contenido = $('#modalContenido');

  if (modal.hidden) {
    ultimoFoco = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => modal.classList.add('open'));
  }
  contenido.innerHTML = '<div class="detail-loading" data-cy="modal-cargando"><div class="spinner"></div>Cargando detalles…</div>';
  $('#modalListas').innerHTML = '';
  $('#modalResena').innerHTML = '';
  panel.style.setProperty('--m-accent', FUENTES[fuente].color);
  panel.scrollTop = 0;
  $('.modal-close', modal).focus();

  const turno = ++turnoModal;
  claveModalActual = clave;
  try {
    const respuesta = await DETALLES[fuente](id);
    if (turno !== turnoModal) return; // el usuario ya cerró o abrió otro
    contenido.innerHTML = respuesta.html;
    if (respuesta.acento) panel.style.setProperty('--m-accent', respuesta.acento);
    pintarListasDelModal();
    pintarResenaDelModal();
  } catch (error) {
    if (turno !== turnoModal) return;
    contenido.innerHTML = `<div class="detail-loading" data-cy="modal-error"><strong>No se pudo cargar el detalle.</strong><br>${esc(error.message)}<br>
      <button class="btn-mini" type="button" data-reintentar>Reintentar</button></div>`;
    $('[data-reintentar]', contenido).addEventListener('click', () => abrirDetalle(clave));
  }
}

/** Botones "Guardar en lista" dentro del modal. */
function pintarListasDelModal() {
  const clave = claveModalActual;
  $('#modalListas').innerHTML = '<span>Guardar en lista:</span>' + listas.map((l) => {
    const activo = estaEnLista(l.id, clave);
    return `<button type="button" class="list-toggle${activo ? ' on' : ''}" data-alternar-lista="${esc(l.id)}"
      aria-pressed="${activo}" data-cy="toggle-lista-${esc(l.id)}">${activo ? '✓ ' : '+ '}${esc(l.nombre)}</button>`;
  }).join('');
}

/** Formulario de reseña (1 a 5 estrellas + comentario). */
function pintarResenaDelModal() {
  const resena = obtenerResena(claveModalActual);
  const estrellas = [5, 4, 3, 2, 1].map((n) => `
    <input type="radio" name="calificacion" id="estrella${n}" value="${n}" ${resena && resena.calificacion === n ? 'checked' : ''} data-cy="estrella-${n}">
    <label for="estrella${n}" title="${n} estrella${n > 1 ? 's' : ''}">★</label>`).join('');

  $('#modalResena').innerHTML = `
    <form class="form review-form" id="formResena" novalidate data-cy="form-resena">
      <h4>${resena ? 'Tu reseña' : 'Escribe una reseña'}</h4>
      <div class="field">
        <div class="stars-input" role="radiogroup" aria-label="Calificación" data-cy="estrellas">${estrellas}</div>
        <small class="error" data-error="calificacion" data-cy="error-calificacion"></small>
      </div>
      <div class="field">
        <label for="comentarioResena">Comentario</label>
        <textarea class="textarea" id="comentarioResena" name="comentario" rows="3" placeholder="¿Qué te pareció? (mínimo 10 caracteres)" data-cy="input-comentario">${resena ? esc(resena.comentario) : ''}</textarea>
        <small class="counter" id="contadorComentario" data-cy="contador-comentario">0/${REGLAS.resena.comentarioMax}</small>
        <small class="error" data-error="comentario" data-cy="error-comentario"></small>
      </div>
      <div class="form-actions">
        <button type="submit" class="btn-mini" data-cy="btn-guardar-resena">${resena ? 'Actualizar reseña' : 'Guardar reseña'}</button>
        ${resena ? '<button type="button" class="btn-mini danger" data-borrar-resena data-cy="btn-borrar-resena">Borrar reseña</button>' : ''}
      </div>
    </form>`;

  const comentario = $('#comentarioResena');
  const contador = $('#contadorComentario');
  actualizarContador(comentario, contador, REGLAS.resena.comentarioMax);
  comentario.addEventListener('input', () => actualizarContador(comentario, contador, REGLAS.resena.comentarioMax));
}

function alEnviarResena(form) {
  const calificacion = form.querySelector('input[name="calificacion"]:checked')?.value ?? '';
  const comentario = form.comentario.value;
  const resultadoGuardado = guardarResena(claveModalActual, calificacion, comentario);
  if (!resultadoGuardado.ok) {
    mostrarErroresFormulario(form, resultadoGuardado.errores);
    return;
  }
  mostrarToast('Reseña guardada');
  pintarResenaDelModal();
}

function alBorrarResena() {
  eliminarResena(claveModalActual);
  mostrarToast('Reseña eliminada');
  pintarResenaDelModal();
}

function cerrarModal() {
  const modal = $('#modal');
  if (!modal || modal.hidden) return;
  turnoModal += 1;
  modal.classList.remove('open');
  document.body.classList.remove('no-scroll');
  detenerSonido();
  setTimeout(() => { modal.hidden = true; }, 250);
  if (ultimoFoco && document.contains(ultimoFoco)) ultimoFoco.focus();
}

function reproducirSonido(url) {
  detenerSonido();
  audioActual = new Audio(url);
  audioActual.volume = 0.5;
  audioActual.play().catch(() => mostrarToast('Tu navegador no pudo reproducir el sonido.', 'warn'));
}

function detenerSonido() {
  if (audioActual) { audioActual.pause(); audioActual = null; }
}

/** Botón "Sorpréndeme": abre un personaje de Nintendo, un Pokémon o un agente al azar. */
async function sorprenderme() {
  const fuente = elegirAlAzar(['nin', 'poke', 'val']);
  try {
    if (fuente === 'poke') return abrirDetalle(`poke:${1 + Math.floor(Math.random() * 1025)}`);
    if (fuente === 'val') return abrirDetalle(`val:${elegirAlAzar(await obtenerAgentes()).uuid}`);
    return abrirDetalle(`nin:${elegirAlAzar(await obtenerAmiibos()).clave}`);
  } catch (error) {
    mostrarToast(error.message, 'warn');
  }
}
