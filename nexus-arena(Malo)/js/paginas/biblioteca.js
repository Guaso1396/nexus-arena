'use strict';
/* =========================================================
   paginas/biblioteca.js · CRUD de juegos propios
   (Crear, Leer/listar, Actualizar/editar y Eliminar)
   ========================================================= */

const NOMBRES_PLATAFORMA = Object.freeze({ pc: 'PC', playstation: 'PlayStation', xbox: 'Xbox', switch: 'Nintendo Switch', movil: 'Móvil' });
const ESTADOS = Object.freeze({
  jugando: { texto: 'Jugando', color: '#00f0ff' },
  completado: { texto: 'Completado', color: '#b6ff3b' },
  pendiente: { texto: 'Pendiente', color: '#ffc83d' },
  abandonado: { texto: 'Abandonado', color: '#ff4d6d' },
});
const estadoBiblioteca = { filtro: '', busqueda: '', orden: 'reciente' };

/* ---------- Formulario ---------- */
function leerFormularioJuego(form) {
  return {
    id: form.idJuego.value || undefined,
    nombre: form.nombre.value,
    plataforma: form.plataforma.value,
    estado: form.estado.value,
    horas: form.horas.value,
    fechaInicio: form.fechaInicio.value,
    calificacion: form.querySelector('input[name="calificacion"]:checked')?.value ?? '',
    notas: form.notas.value,
  };
}

function llenarFormularioJuego(juego) {
  const form = $('#formJuego');
  form.idJuego.value = juego.id;
  form.nombre.value = juego.nombre;
  form.plataforma.value = juego.plataforma;
  form.estado.value = juego.estado;
  form.horas.value = juego.horas;
  form.fechaInicio.value = juego.fechaInicio;
  $$('input[name="calificacion"]', form).forEach((r) => { r.checked = Number(r.value) === juego.calificacion; });
  form.notas.value = juego.notas || '';
  actualizarContador(form.notas, $('#contadorNotas'), REGLAS.juego.notasMax);
}

/** Cambia el formulario entre modo "Agregar" y modo "Editar". */
function modoEdicion(activo, nombre = '') {
  $('#tituloFormJuego').textContent = activo ? `Editar: ${nombre}` : 'Agregar juego';
  $('#btnGuardarJuego').textContent = activo ? 'Guardar cambios' : 'Agregar';
  $('#btnCancelarEdicion').hidden = !activo;
}

function reiniciarFormularioJuego() {
  const form = $('#formJuego');
  form.reset();
  form.idJuego.value = '';
  limpiarErroresFormulario(form);
  actualizarContador(form.notas, $('#contadorNotas'), REGLAS.juego.notasMax);
  form.fechaInicio.max = new Date().toISOString().slice(0, 10);
  modoEdicion(false);
  $$('.game-row.editing').forEach((r) => r.classList.remove('editing'));
}

function alGuardarJuego(e) {
  e.preventDefault();
  const form = e.target;
  $$('.field', form).forEach((f) => { f.dataset.tocado = '1'; });
  const respuesta = guardarJuegoBiblioteca(leerFormularioJuego(form));
  if (!respuesta.ok) {
    mostrarErroresFormulario(form, respuesta.errores);
    form.querySelector('.field.invalid input, .field.invalid select, .field.invalid textarea')?.focus();
    return;
  }
  mostrarToast(respuesta.editado ? `«${respuesta.juego.nombre}» actualizado` : `«${respuesta.juego.nombre}» agregado a tu biblioteca`);
  reiniciarFormularioJuego();
}

/* ---------- Listado ---------- */
function filtrarYOrdenarJuegos(juegos) {
  const texto = normalizarTexto(estadoBiblioteca.busqueda);
  const filtrados = juegos.filter((j) => (
    (!estadoBiblioteca.filtro || j.estado === estadoBiblioteca.filtro) &&
    (!texto || normalizarTexto(j.nombre).includes(texto) || normalizarTexto(j.notas).includes(texto))
  ));
  const ordenes = {
    reciente: (a, b) => b.creado - a.creado,
    nombre: (a, b) => a.nombre.localeCompare(b.nombre),
    horas: (a, b) => b.horas - a.horas,
    calificacion: (a, b) => (b.calificacion || 0) - (a.calificacion || 0),
  };
  return filtrados.sort(ordenes[estadoBiblioteca.orden]);
}

function filaJuego(juego) {
  const estado = ESTADOS[juego.estado];
  return `
  <li class="game-row" data-estado="${esc(juego.estado)}" data-id="${esc(juego.id)}" data-cy="juego">
    <div>
      <h4 data-cy="juego-titulo">${esc(juego.nombre)}</h4>
      <div class="game-meta">
        <span class="pill" style="--pill:${estado.color}" data-cy="juego-estado-texto">${estado.texto}</span>
        <span>${esc(NOMBRES_PLATAFORMA[juego.plataforma] || juego.plataforma)}</span>
        <span data-cy="juego-horas-texto">${formatearNumero(juego.horas)} h</span>
        <span>Desde ${esc(formatearFecha(juego.fechaInicio + 'T00:00:00'))}</span>
        ${juego.calificacion ? `<span class="stars-static" title="${juego.calificacion} de 5">${estrellasTexto(juego.calificacion)}</span>` : ''}
      </div>
    </div>
    <div class="game-actions">
      <button type="button" class="btn-mini" data-editar-juego="${esc(juego.id)}" data-cy="btn-editar-juego">Editar</button>
      <button type="button" class="btn-mini danger" data-eliminar-juego="${esc(juego.id)}" data-cy="btn-eliminar-juego">Eliminar</button>
    </div>
    ${juego.notas ? `<p class="game-notes">${esc(juego.notas)}</p>` : ''}
  </li>`;
}

function pintarResumen(juegos) {
  const r = calcularResumenBiblioteca(juegos);
  $('#resumenBiblioteca').innerHTML = `
    <div class="summary-box"><strong data-cy="resumen-total">${r.total}</strong><span>juegos</span></div>
    <div class="summary-box"><strong data-cy="resumen-horas">${formatearNumero(r.horas)}</strong><span>horas jugadas</span></div>
    <div class="summary-box"><strong data-cy="resumen-completados">${r.porcentajeCompletado}%</strong><span>completados (${r.completados})</span></div>
    <div class="summary-box"><strong data-cy="resumen-promedio">${r.promedioCalificacion ?? '—'}</strong><span>calificación promedio</span></div>`;
}

function pintarBiblioteca() {
  const juegos = obtenerJuegosBiblioteca();
  pintarResumen(juegos);
  const visibles = filtrarYOrdenarJuegos(juegos);
  $('#listaBiblioteca').innerHTML = visibles.map(filaJuego).join('');
  const vacio = $('#bibliotecaVacia');
  vacio.hidden = visibles.length > 0;
  vacio.textContent = juegos.length ? 'Ningún juego coincide con el filtro.' : 'Aún no tienes juegos. Agrega el primero con el formulario.';
}

/* ---------- Eventos ---------- */
function activarEventosBiblioteca() {
  const form = $('#formJuego');
  form.addEventListener('submit', alGuardarJuego);
  form.notas.addEventListener('input', () => actualizarContador(form.notas, $('#contadorNotas'), REGLAS.juego.notasMax));
  $('#btnCancelarEdicion').addEventListener('click', reiniciarFormularioJuego);

  pintarChips($('#filtroEstado'), [
    { valor: '', texto: 'Todos' },
    ...Object.entries(ESTADOS).map(([valor, e]) => ({ valor, texto: e.texto, color: e.color })),
  ]);
  alSeleccionarChip($('#filtroEstado'), (valor) => { estadoBiblioteca.filtro = valor; pintarBiblioteca(); });
  $('#buscarEnBiblioteca').addEventListener('input', retrasar((e) => { estadoBiblioteca.busqueda = e.target.value; pintarBiblioteca(); }));
  $('#ordenBiblioteca').addEventListener('change', (e) => { estadoBiblioteca.orden = e.target.value; pintarBiblioteca(); });

  $('#listaBiblioteca').addEventListener('click', (e) => {
    const editar = e.target.closest('[data-editar-juego]');
    if (editar) {
      const juego = obtenerJuegosBiblioteca().find((j) => j.id === editar.dataset.editarJuego);
      if (!juego) return;
      reiniciarFormularioJuego();
      llenarFormularioJuego(juego);
      modoEdicion(true, juego.nombre);
      editar.closest('.game-row').classList.add('editing');
      form.scrollIntoView({ behavior: MOVIMIENTO_REDUCIDO ? 'auto' : 'smooth', block: 'start' });
      form.nombre.focus({ preventScroll: true });
      return;
    }
    const eliminar = e.target.closest('[data-eliminar-juego]');
    if (eliminar) {
      const juego = obtenerJuegosBiblioteca().find((j) => j.id === eliminar.dataset.eliminarJuego);
      if (!juego || !window.confirm(`¿Eliminar «${juego.nombre}» de tu biblioteca?`)) return;
      eliminarJuegoBiblioteca(juego.id);
      if (form.idJuego.value === juego.id) reiniciarFormularioJuego();
      mostrarToast('Juego eliminado');
    }
  });

  document.addEventListener('nexus:cambio', (e) => { if (e.detail.tipo === 'biblioteca') pintarBiblioteca(); });
}

function iniciarBiblioteca() {
  activarEventosBiblioteca();
  reiniciarFormularioJuego();
  pintarBiblioteca();
}

registrarPagina('biblioteca', iniciarBiblioteca);
