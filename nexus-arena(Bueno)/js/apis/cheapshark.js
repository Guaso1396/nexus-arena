'use strict';
/* =========================================================
   apis/cheapshark.js · Tarjeta y detalle de juegos en oferta
   API: https://www.cheapshark.com (precios en USD)
   ========================================================= */

const CALIFICACIONES_STEAM = Object.freeze({
  'Overwhelmingly Positive': 'Extremadamente positivas', 'Very Positive': 'Muy positivas', Positive: 'Positivas',
  'Mostly Positive': 'Mayormente positivas', Mixed: 'Variadas', 'Mostly Negative': 'Mayormente negativas',
  Negative: 'Negativas', 'Very Negative': 'Muy negativas', 'Overwhelmingly Negative': 'Extremadamente negativas',
});

/**
 * Tarjeta de un juego. oferta: { gameID, title, steamAppID, thumb, salePrice, normalPrice,
 * metacriticScore, steamRatingText, storeID, desde } (desde = true en resultados de búsqueda)
 */
function tarjetaOferta(oferta, tiendas = {}) {
  const clave = `deal:${oferta.gameID}`;
  const cabecera = imagenSteam(oferta.steamAppID);
  const imagen = cabecera || oferta.thumb;
  const precio = Number(oferta.salePrice);
  const normal = Number(oferta.normalPrice);
  const descuento = calcularDescuento(normal, precio);
  const tienda = tiendas[oferta.storeID];
  const metacritic = Number(oferta.metacriticScore) || 0;
  const claseMeta = { alta: '', media: ' mid', baja: ' low' }[clasificarMetacritic(metacritic)];
  const resenasSteam = CALIFICACIONES_STEAM[oferta.steamRatingText] || '';

  registrarEntidad({
    clave, fuente: 'deal', id: oferta.gameID, nombre: oferta.title, img: imagen, contener: !cabecera,
    sub: oferta.desde ? `Desde ${formatearUSD(precio)}` : `${formatearUSD(precio)}${tienda ? ' en ' + tienda.storeName : ''}`,
  });

  return `
  <article class="card deal-card reveal" data-open="${esc(clave)}" tabindex="0" role="button" aria-label="Ver detalles de ${esc(oferta.title)}" data-cy="tarjeta-oferta">
    <div class="card-media${cabecera ? '' : ' thumb-only'}" data-label="${esc(oferta.title)}">
      ${descuento > 0 ? `<span class="discount" data-cy="descuento">-${descuento}%</span>` : ''}
      ${botonFavorito(clave)}
      ${crearImagen(imagen, oferta.title, { respaldo: cabecera ? oferta.thumb : '' })}
    </div>
    <div class="card-body">
      <h3 class="card-title" data-cy="nombre">${esc(oferta.title)}</h3>
      <div class="card-row">
        <div class="prices">
          ${oferta.desde ? '<span class="price-from">Desde</span>' : ''}
          ${normal > precio ? `<span class="price-old">${formatearUSD(normal)}</span>` : ''}
          <span class="price-new" data-cy="precio">${formatearUSD(precio)}</span>
        </div>
        ${metacritic ? `<span class="meta-score${claseMeta}" title="Puntaje Metacritic">${metacritic}</span>` : ''}
      </div>
      ${tienda || resenasSteam ? `
      <div class="card-row">
        <span class="store-tag">${tienda ? `${iconoTienda(tienda) ? `<img src="${esc(iconoTienda(tienda))}" alt="">` : ''}${esc(tienda.storeName)}` : ''}</span>
        ${resenasSteam ? `<span class="card-sub" title="Reseñas de Steam">${esc(resenasSteam)}</span>` : ''}
      </div>` : ''}
    </div>
  </article>`;
}

/** Fila de la tabla comparativa de tiendas. */
function filaTienda(oferta, tiendas, esMejor) {
  const tienda = tiendas[oferta.storeID];
  return `<tr class="${esMejor ? 'best' : ''}" data-cy="fila-tienda">
    <td>${tienda && iconoTienda(tienda) ? `<img src="${esc(iconoTienda(tienda))}" alt="">` : ''}${esc(tienda ? tienda.storeName : 'Tienda ' + oferta.storeID)}</td>
    <td>${formatearUSD(oferta.price)}</td>
    <td>${formatearUSD(oferta.retailPrice)}</td>
    <td>${calcularDescuento(oferta.retailPrice, oferta.price)}%</td>
    <td><a class="link-arrow" href="${esc(enlaceOferta(oferta.dealID))}" target="_blank" rel="noopener">Ver →</a></td>
  </tr>`;
}

/** Formulario para crear una alerta de precio de este juego. */
function formularioAlerta(idJuego, nombre, precioActual) {
  const yaExiste = obtenerAlertas().some((a) => a.idJuego === String(idJuego));
  if (yaExiste) return '<p class="small" data-cy="alerta-existente">✓ Ya tienes una alerta de precio para este juego (mírala en Ofertas).</p>';
  return `
  <form class="form alert-form" id="formAlerta" novalidate data-id-juego="${esc(idJuego)}" data-nombre="${esc(nombre)}" data-precio="${esc(precioActual)}" data-cy="form-alerta">
    <h4>Crear alerta de precio</h4>
    <div class="field">
      <label for="precioObjetivo">Avísame cuando cueste (US$) o menos:</label>
      <div class="inline-row">
        <input class="input" id="precioObjetivo" name="precio" type="text" inputmode="decimal" placeholder="Ej: 9.99" data-cy="input-precio-objetivo">
        <button type="submit" class="btn-mini" data-cy="btn-crear-alerta">Crear alerta</button>
      </div>
      <small class="hint">Precio actual: ${formatearUSD(precioActual)}. Entre US$0,01 y US$999,99, máximo 2 decimales.</small>
      <small class="error" data-error="precio" data-cy="error-precio"></small>
    </div>
  </form>`;
}

function alEnviarAlerta(form) {
  const respuesta = crearAlerta({
    idJuego: form.dataset.idJuego,
    nombre: form.dataset.nombre,
    precioObjetivo: form.precio.value,
    precioActual: Number(form.dataset.precio),
  });
  if (!respuesta.ok) {
    mostrarErroresFormulario(form, { precio: respuesta.error });
    return;
  }
  mostrarToast('Alerta de precio creada');
  form.outerHTML = '<p class="small" data-cy="alerta-creada">✓ Alerta creada. Revísala en la página de Ofertas.</p>';
}

/** Detalle de un juego: precios por tienda + mínimo histórico + alerta. */
async function detalleOferta(id) {
  const [juego, tiendas] = await Promise.all([obtenerJuego(id), obtenerMapaTiendas().catch(() => ({}))]);
  const info = juego.info || {};
  const cabecera = imagenSteam(info.steamAppID);
  const imagen = cabecera || info.thumb;
  const ofertas = [...(juego.deals || [])].sort((a, b) => Number(a.price) - Number(b.price));
  const mejor = ofertas[0];
  const historico = juego.cheapestPriceEver;
  const fechaHistorico = historico && historico.date ? formatearFecha(historico.date * 1000) : '';
  const clave = registrarEntidad({
    clave: `deal:${id}`, fuente: 'deal', id, nombre: info.title, img: imagen, contener: !cabecera,
    sub: mejor ? `Desde ${formatearUSD(mejor.price)}` : 'Sin ofertas activas',
  });

  return {
    clave,
    acento: '#00f0ff',
    html: `
    <div class="detail">
      <div class="detail-media${cabecera ? '' : ' contain'}">${crearImagen(imagen, info.title, { respaldo: cabecera ? info.thumb : '' })}</div>
      <div class="detail-body">
        <span class="pill">Juego de PC</span>
        <h3 id="modalTitle" data-cy="modal-titulo">${esc(info.title)}</h3>
        <ul class="facts">
          <li><b>Mejor precio hoy</b><span data-cy="mejor-precio">${mejor ? formatearUSD(mejor.price) : '—'}</span></li>
          <li><b>Precio normal</b>${mejor ? formatearUSD(mejor.retailPrice) : '—'}</li>
          <li><b>Mínimo histórico</b>${historico ? formatearUSD(historico.price) : '—'}${fechaHistorico ? ` <small class="muted">(${esc(fechaHistorico)})</small>` : ''}</li>
          <li><b>Tiendas</b>${ofertas.length}</li>
        </ul>
        ${mejor ? `<a class="btn btn-primary" href="${esc(enlaceOferta(mejor.dealID))}" target="_blank" rel="noopener" data-cy="btn-mejor-oferta">Ir a la mejor oferta</a>` : ''}
        ${info.steamAppID ? `<a class="link-arrow" href="https://store.steampowered.com/app/${esc(info.steamAppID)}/" target="_blank" rel="noopener">Ver ficha en Steam →</a>` : ''}
        ${mejor ? formularioAlerta(id, info.title, Number(mejor.price)) : ''}
        <p class="small">Precios en dólares (USD) según CheapShark; pueden variar por región.</p>
      </div>
      ${ofertas.length ? `
      <div class="detail-wide">
        <h4>Comparar precios por tienda</h4>
        <div class="table-scroll"><table class="store-table" data-cy="tabla-tiendas">
          <thead><tr><th>Tienda</th><th>Precio</th><th>Normal</th><th>Ahorro</th><th></th></tr></thead>
          <tbody>${ofertas.map((o, i) => filaTienda(o, tiendas, i === 0)).join('')}</tbody>
        </table></div>
      </div>` : ''}
    </div>`,
  };
}

registrarDetalle('deal', detalleOferta);
