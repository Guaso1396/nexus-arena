'use strict';
/* =========================================================
   apis/nintendo.js · Personajes de Nintendo (figuras amiibo)
   API: AmiiboAPI (amiiboapi.org / amiiboapi.com)
   ========================================================= */

const REGIONES_AMIIBO = Object.freeze({ na: 'América', eu: 'Europa', jp: 'Japón', au: 'Australia' });
const TIPOS_AMIIBO = Object.freeze({ Figure: 'Figura', Card: 'Tarjeta', Yarn: 'Figura de lana', Band: 'Pulsera' });

/** Fecha de lanzamiento más antigua entre todas las regiones (o null). */
function primerLanzamiento(amiibo) {
  const fechas = Object.values(amiibo.release || {}).filter(Boolean).sort();
  return fechas[0] || null;
}

function registrarAmiibo(amiibo) {
  return registrarEntidad({
    clave: `nin:${amiibo.clave}`, fuente: 'nin', id: amiibo.clave, nombre: amiibo.name,
    img: amiibo.image, contener: true, sub: amiibo.gameSeries,
  });
}

function tarjetaAmiibo(amiibo) {
  const clave = registrarAmiibo(amiibo);
  const fecha = primerLanzamiento(amiibo);
  return `
  <article class="card amiibo-card reveal" data-open="${esc(clave)}" tabindex="0" role="button" aria-label="Ver ${esc(amiibo.name)}" data-cy="tarjeta-amiibo">
    <div class="card-media" data-label="${esc(amiibo.name)}">${botonFavorito(clave)}${crearImagen(amiibo.image, amiibo.name)}</div>
    <div class="card-body">
      <h3 class="card-title" data-cy="nombre">${esc(amiibo.name)}</h3>
      <p class="card-sub">${esc(amiibo.gameSeries)}</p>
      <div class="card-row">
        <span class="card-sub">${esc(TIPOS_AMIIBO[amiibo.type] || amiibo.type)}</span>
        ${fecha ? `<span class="card-sub">${new Date(fecha).getFullYear()}</span>` : ''}
      </div>
    </div>
  </article>`;
}

async function detalleAmiibo(id) {
  const amiibo = (await obtenerAmiibos()).find((a) => a.clave === id);
  if (!amiibo) throw new Error('No encontramos ese personaje.');
  const clave = registrarAmiibo(amiibo);
  const lanzamientos = Object.entries(REGIONES_AMIIBO).map(([codigo, region]) => {
    const fecha = amiibo.release?.[codigo];
    return `<li><span>${region}</span><strong>${fecha ? esc(formatearFecha(fecha)) : 'No lanzado'}</strong></li>`;
  }).join('');

  return {
    clave,
    acento: '#e60012',
    html: `
    <div class="detail">
      <div class="detail-media contain" style="background:radial-gradient(circle at 50% 40%, rgba(230,0,18,.35), #0b0a16 70%)">${crearImagen(amiibo.image, amiibo.name)}</div>
      <div class="detail-body">
        <span class="pill" style="--pill:#e60012">${esc(amiibo.gameSeries)}</span>
        <h3 id="modalTitle" data-cy="modal-titulo">${esc(amiibo.name)}</h3>
        <p class="detail-sub">Personaje: ${esc(amiibo.character)}</p>
        <ul class="facts">
          <li><b>Colección amiibo</b>${esc(amiibo.amiiboSeries)}</li>
          <li><b>Tipo</b>${esc(TIPOS_AMIIBO[amiibo.type] || amiibo.type)}</li>
        </ul>
        <h4>Lanzamiento por región</h4>
        <ul class="release-list" data-cy="lanzamientos">${lanzamientos}</ul>
      </div>
    </div>`,
  };
}

registrarDetalle('nin', detalleAmiibo);
