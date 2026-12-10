'use strict';
/* =========================================================
   apis/valorant.js · Tarjeta y detalle de agentes de Valorant
   API: https://valorant-api.com (textos en español de México)
   ========================================================= */

const RANURAS_VALORANT = Object.freeze({ Grenade: 'C', Ability1: 'Q', Ability2: 'E', Ultimate: 'X · Definitiva', Passive: 'Pasiva' });
const ORDEN_RANURAS = ['Grenade', 'Ability1', 'Ability2', 'Ultimate', 'Passive'];

/** Convierte "ff4655ff" en "#ff4655ff" solo si es un color hexadecimal válido. */
function colorHex(valor) { return /^[0-9a-f]{6,8}$/i.test(valor) ? `#${valor}` : null; }

function gradienteAgente(agente) {
  const colores = (agente.backgroundGradientColors || []).map(colorHex).filter(Boolean).slice(0, 3);
  return colores.length >= 2 ? `linear-gradient(160deg, ${colores.join(', ')})` : 'linear-gradient(160deg, #ff4655, #0f1923)';
}

function lineaRol(rol) {
  if (!rol) return '';
  return `<span class="role-line">${rol.displayIcon ? `<img src="${esc(rol.displayIcon)}" alt="">` : ''}${esc(rol.displayName)}</span>`;
}

function registrarAgente(agente) {
  return registrarEntidad({
    clave: `val:${agente.uuid}`, fuente: 'val', id: agente.uuid, nombre: agente.displayName,
    img: agente.displayIcon, contener: true, sub: agente.role?.displayName || '',
  });
}

function tarjetaAgente(agente) {
  const clave = registrarAgente(agente);
  return `
  <article class="card agent-card reveal" data-open="${clave}" tabindex="0" role="button" aria-label="Ver agente ${esc(agente.displayName)}" data-cy="tarjeta-agente">
    <div class="card-media" data-label="${esc(agente.displayName)}" style="--agent-bg:${gradienteAgente(agente)}">
      ${agente.background ? crearImagen(agente.background, '', { clase: 'agent-bg-art' }) : ''}
      ${botonFavorito(clave)}
      ${crearImagen(agente.fullPortrait || agente.displayIcon, agente.displayName, { clase: 'agent-portrait', respaldo: agente.displayIcon })}
    </div>
    <div class="card-body">
      <h3 class="card-title" data-cy="nombre">${esc(agente.displayName)}</h3>
      ${lineaRol(agente.role)}
    </div>
  </article>`;
}

function bloqueHabilidad(habilidad) {
  return `
  <div class="ability">
    ${habilidad.displayIcon ? crearImagen(habilidad.displayIcon, habilidad.displayName) : '<span class="ab-ph"></span>'}
    <div><small>${esc(RANURAS_VALORANT[habilidad.slot] || habilidad.slot)}</small><strong>${esc(habilidad.displayName)}</strong><p>${esc(habilidad.description)}</p></div>
  </div>`;
}

async function detalleAgente(id) {
  const agente = (await obtenerAgentes()).find((a) => a.uuid === id);
  if (!agente) throw new Error('No encontramos ese agente.');
  const clave = registrarAgente(agente);
  const habilidades = [...(agente.abilities || [])].sort((a, b) => ORDEN_RANURAS.indexOf(a.slot) - ORDEN_RANURAS.indexOf(b.slot));
  const acento = (colorHex((agente.backgroundGradientColors || [])[0]) || '#ff4655').slice(0, 7);

  return {
    clave,
    acento,
    html: `
    <div class="detail">
      <div class="detail-media contain" style="background:${gradienteAgente(agente)}">${crearImagen(agente.fullPortrait || agente.displayIcon, agente.displayName)}</div>
      <div class="detail-body">
        ${lineaRol(agente.role)}
        <h3 id="modalTitle" data-cy="modal-titulo">${esc(agente.displayName)}</h3>
        <p>${esc(agente.description)}</p>
        ${agente.role?.description ? `<p class="small"><strong>Rol:</strong> ${esc(agente.role.description)}</p>` : ''}
      </div>
      <div class="detail-wide"><h4>Habilidades</h4><div class="abilities">${habilidades.map(bloqueHabilidad).join('')}</div></div>
    </div>`,
  };
}

registrarDetalle('val', detalleAgente);
