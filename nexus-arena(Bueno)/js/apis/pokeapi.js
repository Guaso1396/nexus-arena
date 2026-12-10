'use strict';
/* =========================================================
   apis/pokeapi.js · Tarjeta y detalle de Pokémon
   API: https://pokeapi.co
   ========================================================= */

const GENERACIONES = Object.freeze([
  { n: 1, desde: 1, hasta: 151, region: 'Kanto' }, { n: 2, desde: 152, hasta: 251, region: 'Johto' },
  { n: 3, desde: 252, hasta: 386, region: 'Hoenn' }, { n: 4, desde: 387, hasta: 493, region: 'Sinnoh' },
  { n: 5, desde: 494, hasta: 649, region: 'Teselia' }, { n: 6, desde: 650, hasta: 721, region: 'Kalos' },
  { n: 7, desde: 722, hasta: 809, region: 'Alola' }, { n: 8, desde: 810, hasta: 905, region: 'Galar' },
  { n: 9, desde: 906, hasta: 1025, region: 'Paldea' },
]);

const TIPOS_POKEMON = Object.freeze({
  normal: ['Normal', '#A8A77A'], fire: ['Fuego', '#EE8130'], water: ['Agua', '#6390F0'], grass: ['Planta', '#7AC74C'],
  electric: ['Eléctrico', '#F7D02C'], ice: ['Hielo', '#96D9D6'], fighting: ['Lucha', '#C22E28'], poison: ['Veneno', '#A33EA1'],
  ground: ['Tierra', '#E2BF65'], flying: ['Volador', '#A98FF3'], psychic: ['Psíquico', '#F95587'], bug: ['Bicho', '#A6B91A'],
  rock: ['Roca', '#B6A136'], ghost: ['Fantasma', '#735797'], dragon: ['Dragón', '#6F35FC'], dark: ['Siniestro', '#705746'],
  steel: ['Acero', '#B7B7CE'], fairy: ['Hada', '#D685AD'],
});

const ESTADISTICAS_POKEMON = Object.freeze({
  hp: 'PS', attack: 'Ataque', defense: 'Defensa', 'special-attack': 'At. especial',
  'special-defense': 'Def. especial', speed: 'Velocidad',
});

function arteOficial(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}
function nombrePokemon(slug) { return String(slug).split('-').map(capitalizar).join(' '); }
function idDesdeUrl(url) { return Number(url.split('/').filter(Boolean).pop()); }
function etiquetaTipo(tipo) {
  const [texto, color] = TIPOS_POKEMON[tipo] || [tipo, '#888'];
  return `<span class="pill solid" style="--pill:${color}">${esc(texto)}</span>`;
}

/** p: { id, name } · tipoActivo: clave del tipo filtrado (opcional) */
function tarjetaPokemon(p, tipoActivo = '') {
  const nombre = nombrePokemon(p.name);
  const numero = `#${rellenarNumero(p.id)}`;
  const clave = registrarEntidad({ clave: `poke:${p.id}`, fuente: 'poke', id: p.id, nombre, img: arteOficial(p.id), contener: true, sub: numero });
  const color = tipoActivo ? TIPOS_POKEMON[tipoActivo][1] : '';
  return `
  <article class="card poke-card reveal" data-open="${clave}" tabindex="0" role="button" aria-label="Ver ${esc(nombre)}" ${color ? `style="--card-accent:${color}"` : ''} data-cy="tarjeta-pokemon">
    <div class="card-media" data-label="${numero}">${botonFavorito(clave)}${crearImagen(arteOficial(p.id), nombre)}</div>
    <div class="card-body">
      <span class="poke-num">${numero}</span>
      <h3 class="card-title" data-cy="nombre">${esc(nombre)}</h3>
      ${tipoActivo ? `<div>${etiquetaTipo(tipoActivo)}</div>` : ''}
    </div>
  </article>`;
}

function barraEstadistica(etiqueta, valor, maximo) {
  return `<div class="bar-row"><span>${esc(etiqueta)}</span><b>${valor}</b>
    <div class="bar"><i style="--w:${Math.min(100, (valor / maximo) * 100)}%"></i></div></div>`;
}

async function detallePokemon(id) {
  const [p, especie] = await Promise.all([obtenerPokemon(id), obtenerEspecie(id).catch(() => null)]);
  const nombre = especie?.names?.find((n) => n.language.name === 'es')?.name || nombrePokemon(p.name);
  const categoria = especie?.genera?.find((g) => g.language.name === 'es')?.genus || '';
  const descripcion = especie?.flavor_text_entries?.filter((e) => e.language.name === 'es').pop()?.flavor_text.replace(/[\n\f\r]/g, ' ') || '';
  const tipos = p.types.map((t) => t.type.name);
  const acento = TIPOS_POKEMON[tipos[0]]?.[1] || '#ffcb05';
  const arte = p.sprites?.other?.['official-artwork']?.front_default || arteOficial(p.id);
  const grito = p.cries?.latest || p.cries?.legacy || '';
  const total = p.stats.reduce((suma, s) => suma + s.base_stat, 0);
  const habilidades = p.abilities.map((a) => `${nombrePokemon(a.ability.name)}${a.is_hidden ? ' (oculta)' : ''}`).join(', ');
  const clave = registrarEntidad({ clave: `poke:${p.id}`, fuente: 'poke', id: p.id, nombre, img: arte, contener: true, sub: `#${rellenarNumero(p.id)}` });

  return {
    clave,
    acento,
    html: `
    <div class="detail">
      <div class="detail-media contain" style="background:radial-gradient(circle at 50% 45%, ${acento}55, #0b0a16 70%)">${crearImagen(arte, nombre)}</div>
      <div class="detail-body">
        <span class="poke-num">#${rellenarNumero(p.id)}${especie?.is_legendary ? ' · Legendario' : ''}${especie?.is_mythical ? ' · Singular' : ''}</span>
        <h3 id="modalTitle" data-cy="modal-titulo">${esc(nombre)}</h3>
        ${categoria ? `<p class="detail-sub">${esc(categoria)}</p>` : ''}
        <div class="detail-tags">${tipos.map(etiquetaTipo).join('')}</div>
        ${descripcion ? `<p>${esc(descripcion)}</p>` : ''}
        <ul class="facts">
          <li><b>Altura</b>${(p.height / 10).toLocaleString('es-CO')} m</li>
          <li><b>Peso</b>${(p.weight / 10).toLocaleString('es-CO')} kg</li>
          <li><b>Total base</b>${total}</li>
        </ul>
        <p class="small"><strong>Habilidades:</strong> ${esc(habilidades)}</p>
        ${grito ? `<button class="btn btn-ghost" type="button" data-sonido="${esc(grito)}" data-cy="btn-grito">▶ Escuchar su grito</button>` : ''}
      </div>
      <div class="detail-wide">
        <h4>Estadísticas base</h4>
        <div class="bars">${p.stats.map((s) => barraEstadistica(ESTADISTICAS_POKEMON[s.stat.name] || s.stat.name, s.base_stat, 200)).join('')}</div>
      </div>
    </div>`,
  };
}

registrarDetalle('poke', detallePokemon);
