'use strict';
/* =========================================================
   paginas/minecraft.js · Estado de servidores y skins
   ========================================================= */

/* ---------- Servidores ---------- */
function pintarServidoresRapidos() {
  $('#servidoresRapidos').innerHTML = '<span>Prueba con:</span>' + SERVIDORES_POPULARES.map((s) => (
    `<button type="button" class="chip" data-servidor-rapido="${esc(s.direccion)}" data-edicion="${s.edicion}" data-cy="servidor-rapido">${esc(s.direccion)}</button>`
  )).join('');
}

async function consultarYMostrarServidor(direccion, edicion) {
  const contenedor = $('#resultadoServidor');
  contenedor.innerHTML = '<div class="detail-loading" style="padding:1.5rem" data-cy="cargando-servidor"><div class="spinner"></div>Consultando servidor…</div>';
  try {
    const datos = await consultarServidor(direccion, edicion);
    contenedor.innerHTML = tarjetaServidor(datos, direccion, edicion);
  } catch (error) {
    mostrarError(contenedor, error, () => consultarYMostrarServidor(direccion, edicion));
  }
}

function alConsultarServidor(e) {
  e.preventDefault();
  const form = e.target;
  const validacion = validarDireccionServidor(form.direccion.value);
  form.querySelector('[data-campo="direccion"]').dataset.tocado = '1';
  mostrarErroresFormulario(form, { direccion: validacion.valido ? '' : validacion.mensaje });
  if (!validacion.valido) return;
  const direccion = validacion.puerto ? `${validacion.host}:${validacion.puerto}` : validacion.host;
  consultarYMostrarServidor(direccion, form.edicion.value);
}

function pintarServidoresGuardados() {
  const servidores = obtenerServidores();
  $('#contadorServidores').textContent = servidores.length;
  $('#servidoresGuardados').innerHTML = servidores.length
    ? servidores.map((s) => `
      <li data-cy="servidor-guardado">
        <span><code>${esc(s.direccion)}</code> <span class="card-sub">· ${s.edicion === 'bedrock' ? 'Bedrock' : 'Java'}</span></span>
        <span class="game-actions">
          <button type="button" class="btn-mini" data-consultar="${esc(s.direccion)}" data-edicion="${esc(s.edicion)}" data-cy="btn-consultar-guardado">Consultar</button>
          <button type="button" class="btn-mini danger" data-eliminar-servidor="${esc(s.id)}" data-cy="btn-eliminar-servidor">×</button>
        </span>
      </li>`).join('')
    : '<li class="muted" data-cy="servidores-vacio">Aún no guardas servidores.</li>';
}

/* ---------- Skins ---------- */
function alVerSkin(e) {
  e.preventDefault();
  const form = e.target;
  const validacion = validarUsuarioMinecraft(form.usuario.value);
  form.querySelector('[data-campo="usuario"]').dataset.tocado = '1';
  mostrarErroresFormulario(form, { usuario: validacion.valido ? '' : validacion.mensaje });
  $('#resultadoSkin').innerHTML = validacion.valido ? vistaSkin(form.usuario.value.trim()) : '';
}

/* ---------- Eventos ---------- */
function activarEventosMinecraft() {
  $('#formServidor').addEventListener('submit', alConsultarServidor);
  $('#formSkin').addEventListener('submit', alVerSkin);

  $('#servidoresRapidos').addEventListener('click', (e) => {
    const boton = e.target.closest('[data-servidor-rapido]');
    if (!boton) return;
    $('#direccionServidor').value = boton.dataset.servidorRapido;
    $(`input[name="edicion"][value="${boton.dataset.edicion}"]`).checked = true;
    $('#formServidor').requestSubmit();
  });

  $('#resultadoServidor').addEventListener('click', (e) => {
    const boton = e.target.closest('[data-guardar-servidor]');
    if (!boton) return;
    const respuesta = guardarServidor(boton.dataset.guardarServidor, boton.dataset.edicion);
    mostrarToast(respuesta.ok ? 'Servidor guardado' : respuesta.error, respuesta.ok ? 'ok' : 'warn');
  });

  $('#servidoresGuardados').addEventListener('click', (e) => {
    const consultar = e.target.closest('[data-consultar]');
    if (consultar) { consultarYMostrarServidor(consultar.dataset.consultar, consultar.dataset.edicion); return; }
    const eliminar = e.target.closest('[data-eliminar-servidor]');
    if (eliminar) { eliminarServidor(eliminar.dataset.eliminarServidor); mostrarToast('Servidor eliminado'); }
  });

  document.addEventListener('nexus:cambio', (e) => { if (e.detail.tipo === 'servidores') pintarServidoresGuardados(); });
}

function iniciarMinecraft() {
  pintarServidoresRapidos();
  pintarServidoresGuardados();
  activarEventosMinecraft();
}

registrarPagina('minecraft', iniciarMinecraft);
