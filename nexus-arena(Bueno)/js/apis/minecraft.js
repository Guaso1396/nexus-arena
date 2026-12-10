'use strict';
/* =========================================================
   apis/minecraft.js · Piezas visuales de Minecraft
   Estado de servidores: https://api.mcsrvstat.us
   Skins de jugadores: https://mc-heads.net (respaldo: crafthead.net)
   ========================================================= */

/** Servidores conocidos para probar rápido. */
const SERVIDORES_POPULARES = Object.freeze([
  { direccion: 'mc.hypixel.net', edicion: 'java' },
  { direccion: 'play.cubecraft.net', edicion: 'java' },
]);

/** Tarjeta con el estado de un servidor. datos: respuesta de mcsrvstat.us */
function tarjetaServidor(datos, direccion, edicion) {
  const enLinea = Boolean(datos.online);
  const motd = (datos.motd?.clean || []).join('\n');
  const jugadores = datos.players ? `${formatearNumero(datos.players.online ?? 0)} / ${formatearNumero(datos.players.max ?? 0)}` : '—';
  return `
  <article class="server-card" data-cy="tarjeta-servidor">
    ${datos.icon && /^data:image\/png;base64,/.test(datos.icon) ? `<img src="${esc(datos.icon)}" alt="Icono del servidor">` : '<span class="server-icon-ph"></span>'}
    <div>
      <h4>${esc(datos.hostname || direccion)}</h4>
      <span class="server-status ${enLinea ? 'online' : 'offline'}" data-cy="estado-servidor">${enLinea ? '● En línea' : '● Fuera de línea'}</span>
      <span class="card-sub"> · ${edicion === 'bedrock' ? 'Bedrock' : 'Java'}</span>
      ${enLinea ? `
      <ul class="facts" style="margin-top:.6rem">
        <li><b>Jugadores</b><span data-cy="jugadores-servidor">${jugadores}</span></li>
        <li><b>Versión</b>${esc(datos.version || '—')}</li>
      </ul>` : ''}
    </div>
    ${enLinea && motd ? `<p class="server-motd" data-cy="motd-servidor">${esc(motd)}</p>` : ''}
    <div class="form-actions">
      <button type="button" class="btn-mini" data-guardar-servidor="${esc(direccion)}" data-edicion="${esc(edicion)}" data-cy="btn-guardar-servidor">☆ Guardar en mis servidores</button>
    </div>
  </article>`;
}

/** Vista de la skin de un jugador (cabeza + cuerpo). */
function vistaSkin(usuario) {
  const imagenes = imagenesSkin(usuario);
  return `
  <div class="skin-view" data-cy="vista-skin">
    ${crearImagen(imagenes.cuerpo, `Skin de ${usuario}`, { clase: 'skin-body', respaldo: imagenes.cuerpoRespaldo })}
    <div>
      ${crearImagen(imagenes.cabeza, `Cabeza de ${usuario}`, { clase: 'skin-head', respaldo: imagenes.cabezaRespaldo })}
      <h4 style="margin-top:.75rem" data-cy="nombre-skin">${esc(usuario)}</h4>
      <p class="small muted">Si el usuario no existe, el servicio muestra la skin por defecto.</p>
      <p class="small"><a class="link-arrow" href="https://namemc.com/search?q=${encodeURIComponent(usuario)}" target="_blank" rel="noopener">Buscar en NameMC →</a></p>
    </div>
  </div>`;
}
