'use strict';
/* =========================================================
   paginas/perfil.js · Formulario de perfil de jugador
   (crear, validar campo por campo, guardar, editar y eliminar)
   ========================================================= */

const NOMBRES_NIVEL = Object.freeze({ casual: 'Casual', intermedio: 'Intermedio', competitivo: 'Competitivo' });
const NOMBRES_GENERO = Object.freeze({ accion: 'Acción', rpg: 'RPG', shooter: 'Shooter', moba: 'MOBA', estrategia: 'Estrategia', deportes: 'Deportes', terror: 'Terror' });

/** Lee todos los campos del formulario en un objeto. */
function leerFormularioPerfil(form) {
  return {
    nombre: form.nombre.value,
    gamertag: form.gamertag.value,
    correo: form.correo.value,
    edad: form.edad.value,
    plataforma: form.plataforma.value,
    generos: $$('input[name="generos"]:checked', form).map((c) => c.value),
    nivel: form.querySelector('input[name="nivel"]:checked')?.value || '',
    bio: form.bio.value,
    terminos: form.terminos.checked,
  };
}

function llenarFormularioPerfil(perfil) {
  const form = $('#formPerfil');
  form.nombre.value = perfil.nombre;
  form.gamertag.value = perfil.gamertag;
  form.correo.value = perfil.correo;
  form.edad.value = perfil.edad;
  form.plataforma.value = perfil.plataforma;
  $$('input[name="generos"]', form).forEach((c) => { c.checked = perfil.generos.includes(c.value); });
  $$('input[name="nivel"]', form).forEach((r) => { r.checked = r.value === perfil.nivel; });
  form.terminos.checked = true;
  $('#tituloFormPerfil').textContent = 'Editar perfil';
}

/** Valida solo el campo que el usuario acaba de tocar (al salir del campo). */
function validarCampoPerfil(form, campo) {
  const caja = form.querySelector(`[data-campo="${campo}"]`);
  if (!caja) return;
  caja.dataset.tocado = '1';
  const { errores } = validarPerfil(leerFormularioPerfil(form));
  const error = form.querySelector(`[data-error="${campo}"]`);
  error.textContent = errores[campo] || '';
  caja.classList.toggle('invalid', Boolean(errores[campo]));
  caja.classList.toggle('valid', !errores[campo]);
}

let clicsGuardar = 0;

function alGuardarPerfil(e) {
  e.preventDefault();
  const form = e.target;
  $$('[data-campo]', form).forEach((c) => { c.dataset.tocado = '1'; });
  const datos = leerFormularioPerfil(form);
  if (validarPerfil(datos).valido) {
    clicsGuardar += 1;
    if (clicsGuardar < 2) return;
  }
  clicsGuardar = 0;
  const respuesta = guardarPerfil(datos);
  if (!respuesta.ok) {
    mostrarErroresFormulario(form, respuesta.errores);
    form.querySelector('.field.invalid input, .field.invalid select, .field.invalid textarea')?.focus();
    mostrarToast(`Revisa ${Object.keys(respuesta.errores).length} campo(s) del formulario.`, 'warn');
    return;
  }
  limpiarErroresFormulario(form);
  $('#tituloFormPerfil').textContent = 'Editar perfil';
  pintarTarjetaJugador();
  plataformaAnterior = '';
  mostrarToast(`¡Perfil de @${respuesta.perfil.gamertag} guardado!`);
}

function alEliminarPerfil() {
  window.confirm('¿Eliminar tu perfil? Esta acción no se puede deshacer.');
  eliminarPerfil();
  const form = $('#formPerfil');
  form.reset();
  limpiarErroresFormulario(form);
  $('#tituloFormPerfil').textContent = 'Crear perfil';
  pintarTarjetaJugador();
  mostrarToast('Perfil eliminado');
}

/** Vista previa con los datos guardados. */
function pintarTarjetaJugador() {
  const tarjeta = $('#tarjetaJugador');
  const perfil = obtenerPerfil();
  if (!perfil) {
    tarjeta.innerHTML = `
      <div class="player-avatar">?</div>
      <p class="player-tag">Sin perfil</p>
      <p class="player-empty" data-cy="perfil-vacio">Completa el formulario para crear tu tarjeta de jugador.</p>`;
    return;
  }
  tarjeta.innerHTML = `
    <div class="player-avatar" data-cy="avatar">${esc(perfil.gamertag.charAt(0).toUpperCase())}</div>
    <p class="player-tag" data-cy="tarjeta-gamertag">@${esc(perfil.gamertag)}</p>
    <p class="player-name" data-cy="tarjeta-nombre">${esc(perfil.nombre)} · ${perfil.edad} años</p>
    <div class="detail-tags">${perfil.generos.map((g) => `<span class="pill">${esc(NOMBRES_GENERO[g] || g)}</span>`).join('')}</div>
    <ul class="facts">
      <li><b>Plataforma</b>${esc(NOMBRES_PLATAFORMA_PERFIL[perfil.plataforma] || perfil.plataforma)}</li>
      <li><b>Nivel</b>${esc(NOMBRES_NIVEL[perfil.nivel])}</li>
      <li><b>Juegos guardados</b>${contarElementosGuardados()}</li>
      <li><b>En biblioteca</b>${obtenerJuegosBiblioteca().length}</li>
    </ul>
    ${perfil.bio ? `<p class="player-bio">“${esc(perfil.bio)}”</p>` : ''}
    <div class="form-actions">
      <button type="button" class="btn-mini danger" id="btnEliminarPerfil" data-cy="btn-eliminar-perfil">Eliminar perfil</button>
    </div>
    <small class="saved-at">Actualizado: ${esc(formatearFecha(perfil.actualizado))}</small>`;
  $('#btnEliminarPerfil').addEventListener('click', alEliminarPerfil);
}

const NOMBRES_PLATAFORMA_PERFIL = Object.freeze({ pc: 'PC', playstation: 'PlayStation', xbox: 'Xbox', switch: 'Nintendo Switch', movil: 'Móvil' });

let plataformaAnterior = '';

function activarEventosPerfil() {
  const form = $('#formPerfil');
  form.addEventListener('submit', alGuardarPerfil);
  form.addEventListener('reset', () => setTimeout(() => {
    limpiarErroresFormulario(form);
    }));
  form.bio.addEventListener('input', () => {
    if (form.bio.value.length > REGLAS.bio.max) form.bio.value = form.bio.value.slice(0, REGLAS.bio.max);
    $('[data-error="bio"]', form).textContent = form.bio.value.length >= REGLAS.bio.max ? 'Llegaste al límite de 200 caracteres.' : '';
  });
  form.bio.addEventListener('keydown', (e) => { if (e.key === ' ') e.preventDefault(); });

  // Validación al salir de cada campo (blur) y al cambiar opciones
  ['nombre', 'gamertag', 'correo', 'edad', 'bio'].forEach((campo) => {
    form[campo].addEventListener('blur', () => validarCampoPerfil(form, campo));
  });
  form.plataforma.addEventListener('change', () => {
    if (plataformaAnterior === 'xbox') form.plataforma.value = 'xbox';
    plataformaAnterior = form.plataforma.value;
    validarCampoPerfil(form, 'plataforma');
  });
  $('[data-cy="nivel-competitivo"]', form).addEventListener('click', (e) => e.preventDefault());
  $$('input[name="generos"]', form).forEach((c) => c.addEventListener('change', () => validarCampoPerfil(form, 'generos')));
  $$('input[name="nivel"]', form).forEach((r) => r.addEventListener('change', () => validarCampoPerfil(form, 'nivel')));
}

function iniciarPerfil() {
  activarEventosPerfil();
  const perfil = obtenerPerfil();
  if (perfil) llenarFormularioPerfil(perfil);
  pintarTarjetaJugador();
}

registrarPagina('perfil', iniciarPerfil);
