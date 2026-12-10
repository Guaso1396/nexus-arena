'use strict';
/* =========================================================
   paginas/listas.js · Ver, crear, vaciar, eliminar,
   exportar e importar listas
   ========================================================= */

const estadoListas = { activa: 'fav', fuente: '' };

function listaActiva() {
  if (!buscarLista(estadoListas.activa)) estadoListas.activa = listas[0].id;
  return buscarLista(estadoListas.activa);
}

function pintarMenuListas() {
  const activa = listaActiva();
  $('#menuListas').innerHTML = listas.map((l) => `
    <li><button type="button" class="${l.id === activa.id ? 'active' : ''}" data-lista="${esc(l.id)}" data-cy="lista-${esc(l.id)}">
      <span>${esc(l.nombre)}</span><span class="count" data-cy="conteo-lista">${l.elementos.length}</span>
    </button></li>`).join('');
}

function pintarFiltroFuentes(lista) {
  const fuentes = [...new Set(lista.elementos.map((e) => e.fuente))];
  if (estadoListas.fuente && !fuentes.includes(estadoListas.fuente)) estadoListas.fuente = '';
  if (fuentes.length < 2) { $('#filtroFuentes').innerHTML = ''; return; }
  pintarChips($('#filtroFuentes'), [
    { valor: '', texto: 'Todo' },
    ...fuentes.filter((f) => FUENTES[f]).map((f) => ({ valor: f, texto: FUENTES[f].etiqueta, color: FUENTES[f].color })),
  ], estadoListas.fuente);
}

function tarjetaElementoLista(elemento) {
  const fuente = FUENTES[elemento.fuente] || { etiqueta: elemento.fuente, color: '#888' };
  const resena = obtenerResena(elemento.clave);
  return `
  <article class="card list-card" data-open="${esc(elemento.clave)}" tabindex="0" role="button" aria-label="Ver ${esc(elemento.nombre)}" style="--card-accent:${fuente.color}" data-cy="elemento-lista">
    <div class="card-media${elemento.contener ? ' contain' : ''}" data-label="${esc(elemento.nombre)}">
      <span class="pill solid src-pill" style="--pill:${fuente.color}">${esc(fuente.etiqueta)}</span>
      <button type="button" class="remove-btn" data-quitar="${esc(elemento.clave)}" aria-label="Quitar ${esc(elemento.nombre)} de la lista" data-cy="btn-quitar">×</button>
      ${resena ? `<span class="list-stars" title="Tu calificación">${estrellasTexto(resena.calificacion)}</span>` : ''}
      ${crearImagen(elemento.img, elemento.nombre)}
    </div>
    <div class="card-body"><h3 class="card-title" data-cy="nombre">${esc(elemento.nombre)}</h3><p class="card-sub">${esc(elemento.sub || '')}</p></div>
  </article>`;
}

function pintarElementosLista(lista) {
  const elementos = lista.elementos.filter((e) => !estadoListas.fuente || e.fuente === estadoListas.fuente);
  $('#listaVacia').hidden = elementos.length > 0;
  $('#gridLista').innerHTML = elementos.map(tarjetaElementoLista).join('');
}

function pintarListas() {
  const lista = listaActiva();
  pintarMenuListas();
  $('#tituloLista').textContent = lista.nombre;
  $('#eliminarLista').disabled = Boolean(lista.fija);
  $('#exportarLista').disabled = lista.elementos.length === 0;
  $('#vaciarLista').disabled = lista.elementos.length === 0;
  pintarFiltroFuentes(lista);
  pintarElementosLista(lista);
}

/* ---------- Acciones ---------- */
function alCrearLista(e) {
  e.preventDefault();
  const form = e.target;
  const respuesta = crearLista(form.nombre.value);
  const campo = $('#campoNombreLista');
  campo.dataset.tocado = '1';
  $('#errorNombreLista').textContent = respuesta.ok ? '' : respuesta.error;
  campo.classList.toggle('invalid', !respuesta.ok);
  if (!respuesta.ok) return;
  campo.classList.remove('valid');
  form.reset();
  estadoListas.activa = respuesta.lista.id;
  pintarListas();
  mostrarToast(`Lista «${respuesta.lista.nombre}» creada`);
}

function alImportarLista(e) {
  const archivo = e.target.files[0];
  e.target.value = '';
  if (!archivo) return;
  if (archivo.size > 1024 * 1024) { mostrarToast('El archivo pesa más de 1 MB.', 'warn'); return; }
  const lector = new FileReader();
  lector.onload = () => {
    let datos;
    try { datos = JSON.parse(lector.result); } catch { mostrarToast('El archivo no es un JSON válido.', 'warn'); return; }
    const respuesta = importarLista(datos);
    if (!respuesta.ok) { mostrarToast(respuesta.error, 'warn'); return; }
    estadoListas.activa = respuesta.lista.id;
    pintarListas();
    mostrarToast(`Lista «${respuesta.lista.nombre}» importada`);
  };
  lector.readAsText(archivo);
}

function activarEventosListas() {
  $('#menuListas').addEventListener('click', (e) => {
    const boton = e.target.closest('[data-lista]');
    if (!boton) return;
    estadoListas.activa = boton.dataset.lista;
    estadoListas.fuente = '';
    pintarListas();
  });
  alSeleccionarChip($('#filtroFuentes'), (fuente) => { estadoListas.fuente = fuente; pintarElementosLista(listaActiva()); });
  $('#formNuevaLista').addEventListener('submit', alCrearLista);
  $('#importarLista').addEventListener('change', alImportarLista);
  $('#exportarLista').addEventListener('click', () => exportarLista(estadoListas.activa));
  $('#vaciarLista').addEventListener('click', () => {
    const lista = listaActiva();
    if (window.confirm(`¿Vaciar «${lista.nombre}»? Se quitarán ${lista.elementos.length} elementos.`)) { vaciarLista(lista.id); mostrarToast('Lista vaciada'); }
  });
  $('#eliminarLista').addEventListener('click', () => {
    const lista = listaActiva();
    if (lista.fija || !window.confirm(`¿Eliminar la lista «${lista.nombre}»?`)) return;
    eliminarLista(lista.id);
    estadoListas.activa = 'fav';
    mostrarToast('Lista eliminada');
  });
  $('#gridLista').addEventListener('click', (e) => {
    const quitar = e.target.closest('[data-quitar]');
    if (quitar) { e.stopPropagation(); alternarEnLista(estadoListas.activa, quitar.dataset.quitar); }
  });
  document.addEventListener('nexus:cambio', (e) => { if (['listas', 'resenas'].includes(e.detail.tipo)) pintarListas(); });
}

function iniciarListas() {
  activarEventosListas();
  pintarListas();
}

registrarPagina('listas', iniciarListas);
