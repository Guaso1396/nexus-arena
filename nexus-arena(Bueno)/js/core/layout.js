'use strict';
/* =========================================================
   core/layout.js · Partes comunes de todas las páginas:
   encabezado, menú, pie, fondo animado, pantalla de carga,
   eventos globales y registro de páginas.
   ========================================================= */

const NAVEGACION = [
  { id: 'inicio', texto: 'Inicio', ruta: 'index.html' },
  { id: 'nintendo', texto: 'Mario', ruta: 'paginas/nintendo.html' },
  { id: 'minecraft', texto: 'Minecraft', ruta: 'paginas/minecraft.html' },
  { id: 'pokedex', texto: 'Pokédex', ruta: 'paginas/pokedex.html' },
  { id: 'valorant', texto: 'Valorant', ruta: 'paginas/valorant.html' },
  { id: 'ofertas', texto: 'Ofertas', ruta: 'paginas/ofertas.html' },
  { id: 'biblioteca', texto: 'Biblioteca', ruta: 'paginas/biblioteca.html' },
  { id: 'listas', texto: 'Mis listas', ruta: 'paginas/listas.html', contador: true },
];

/* ---------- Registro de páginas: cada js/paginas/*.js se registra aquí ---------- */
const PAGINAS = {};
function registrarPagina(nombre, funcionInicio) { PAGINAS[nombre] = funcionInicio; }
function paginaActual() { return document.body.dataset.page || 'inicio'; }

/* ---------- Encabezado ---------- */
function crearEncabezado() {
  const actual = paginaActual();
  const enlaces = NAVEGACION.map((p) => `
    <a href="${rutaDe(p.ruta)}" class="nav-link${p.id === actual ? ' active' : ''}" ${p.id === actual ? 'aria-current="page"' : ''} data-cy="nav-${p.id}">
      ${p.texto}${p.contador ? ' <span class="badge-inline" id="contadorListas" data-cy="contador-listas">0</span>' : ''}
    </a>`).join('');

  document.body.insertAdjacentHTML('afterbegin', `
    <canvas id="particles" aria-hidden="true"></canvas>
    <div class="scanlines" aria-hidden="true"></div>
    <header class="header" id="header" data-cy="encabezado">
      <div class="container header-inner">
        <a href="${rutaDe('index.html')}" class="logo" aria-label="NEXUS ARENA, ir al inicio" data-cy="logo">
          <svg class="logo-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2 29 9.5v13L16 30 3 22.5v-13z"/><path d="M11 21V11l10 10V11"/></svg>
          <span class="logo-text">NEXUS<span>ARENA</span></span>
        </a>
        <nav class="nav" id="nav" aria-label="Navegación principal" data-cy="menu">${enlaces}</nav>
        <div class="header-actions">
          <a href="${rutaDe('paginas/perfil.html')}" class="profile-chip${actual === 'perfil' ? ' active' : ''}" id="chipPerfil" data-cy="chip-perfil"></a>
          <button class="icon-btn" id="btnSorpresa" type="button" aria-label="Sorpréndeme: abrir algo al azar" title="Sorpréndeme" data-cy="btn-sorpresa">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.3"/><circle cx="15.5" cy="15.5" r="1.3"/><circle cx="15.5" cy="8.5" r="1.3"/><circle cx="8.5" cy="15.5" r="1.3"/></svg>
          </button>
          <button class="hamburger" id="hamburguesa" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="nav" data-cy="btn-menu">
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
    </header>`);
}

/** Muestra "@gamertag" si hay perfil guardado, o "Crear perfil" si no. */
function pintarChipPerfil() {
  const chip = $('#chipPerfil');
  if (!chip) return;
  const perfil = obtenerPerfil();
  chip.innerHTML = perfil
    ? `<span class="profile-avatar">${esc(perfil.gamertag.charAt(0).toUpperCase())}</span><span class="profile-name">@${esc(perfil.gamertag)}</span>`
    : '<span class="profile-avatar">+</span><span class="profile-name">Crear perfil</span>';
  chip.setAttribute('aria-label', perfil ? `Mi perfil: ${perfil.gamertag}` : 'Crear perfil de jugador');
}

/* ---------- Pie de página ---------- */
function crearPie() {
  const enlaces = NAVEGACION.filter((p) => p.id !== 'inicio')
    .map((p) => `<a href="${rutaDe(p.ruta)}">${p.texto}</a>`).join('');
  document.body.insertAdjacentHTML('beforeend', `
    <footer class="footer" data-cy="pie">
      <div class="container footer-inner">
        <div>
          <a href="${rutaDe('index.html')}" class="logo"><span class="logo-text">NEXUS<span>ARENA</span></span></a>
          <p class="muted footer-credits">Proyecto no oficial hecho por fans. Datos de
            <a href="https://www.cheapshark.com" target="_blank" rel="noopener">CheapShark</a>,
            <a href="https://pokeapi.co" target="_blank" rel="noopener">PokéAPI</a>,
            <a href="https://valorant-api.com" target="_blank" rel="noopener">Valorant-API</a>,
            <a href="https://amiiboapi.org" target="_blank" rel="noopener">AmiiboAPI</a>,
            <a href="https://mcsrvstat.us" target="_blank" rel="noopener">mcsrvstat.us</a> y
            <a href="https://mc-heads.net" target="_blank" rel="noopener">mc-heads.net</a>.
          </p>
        </div>
        <nav class="footer-links" aria-label="Enlaces del pie">${enlaces}<a href="${rutaDe('paginas/perfil.html')}">Mi perfil</a></nav>
        <p class="muted small legal">
          Mario, amiibo y Nintendo son marcas de Nintendo. Pokémon es marca de Nintendo, Game Freak y The Pokémon Company.
          Minecraft es marca de Mojang/Microsoft. Valorant es marca de Riot Games; este sitio no está respaldado por Riot Games.
          Free Fire es marca de Garena. Las demás marcas pertenecen a sus dueños.
          © ${new Date().getFullYear()} NEXUS ARENA · <span class="secret">Psst… prueba el código Konami ↑↑↓↓←→←→BA</span>
        </p>
      </div>
    </footer>`);
}

/* ---------- Menú móvil ---------- */
function alternarMenu() {
  const abierto = $('#nav').classList.toggle('open');
  $('#hamburguesa').setAttribute('aria-expanded', String(abierto));
}
function cerrarMenu() {
  $('#nav')?.classList.remove('open');
  $('#hamburguesa')?.setAttribute('aria-expanded', 'false');
}

function activarEncabezadoAlHacerScroll() {
  const marcar = () => $('#header').classList.toggle('scrolled', window.scrollY > 20);
  window.addEventListener('scroll', marcar, { passive: true });
  marcar();
}

/* ---------- Animación de aparición ---------- */
const observadorAparicion = 'IntersectionObserver' in window
  ? new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visible'); observadorAparicion.unobserve(e.target); }
    });
  }, { threshold: 0.08 })
  : null;

function observarApariciones() {
  $$('.reveal:not([data-obs])').forEach((el) => {
    el.dataset.obs = '1';
    if (observadorAparicion) observadorAparicion.observe(el); else el.classList.add('visible');
  });
}

/* ---------- Pantalla de carga (solo existe en index.html) ---------- */
function ejecutarPantallaCarga() {
  const pantalla = $('#loader');
  if (!pantalla) return;
  const barra = $('#loaderFill');
  const texto = $('#loaderText');
  const mensajes = ['Conectando APIs', 'Cargando mundos', 'Calibrando controles'];
  let progreso = 0;
  const avanzar = () => {
    progreso = Math.min(100, progreso + Math.random() * 20 + 8);
    barra.style.width = progreso + '%';
    texto.textContent = progreso >= 100 ? '¡Listo!' : `${mensajes[Math.min(2, Math.floor(progreso / 34))]}... ${Math.floor(progreso)}%`;
    if (progreso < 100) setTimeout(avanzar, 110);
    else setTimeout(() => { pantalla.classList.add('done'); document.body.classList.remove('loading'); }, 300);
  };
  avanzar();
}

/* ---------- Fondo de partículas ---------- */
function iniciarParticulas() {
  const lienzo = $('#particles');
  const ctx = lienzo && lienzo.getContext('2d');
  if (!ctx || MOVIMIENTO_REDUCIDO) return;
  let ancho;
  let alto;
  let particulas = [];
  let activo = true;
  const colores = ['0,240,255', '255,43,214', '122,92,255'];

  const redimensionar = () => {
    ancho = lienzo.width = window.innerWidth;
    alto = lienzo.height = window.innerHeight;
    const cantidad = Math.min(70, Math.floor((ancho * alto) / 22000));
    particulas = Array.from({ length: cantidad }, () => ({
      x: Math.random() * ancho, y: Math.random() * alto,
      vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.8 + 0.6, c: elegirAlAzar(colores),
    }));
  };

  const dibujar = () => {
    if (!activo) return;
    ctx.clearRect(0, 0, ancho, alto);
    particulas.forEach((p, i) => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > ancho) p.vx *= -1;
      if (p.y < 0 || p.y > alto) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.c},0.8)`;
      ctx.fill();
      for (let j = i + 1; j < particulas.length; j += 1) {
        const q = particulas[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 120) {
          ctx.strokeStyle = `rgba(${p.c},${0.15 * (1 - d / 120)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    });
    requestAnimationFrame(dibujar);
  };

  redimensionar();
  window.addEventListener('resize', retrasar(redimensionar, 200));
  document.addEventListener('visibilitychange', () => {
    activo = !document.hidden;
    if (activo) requestAnimationFrame(dibujar);
  });
  requestAnimationFrame(dibujar);
}

/* ---------- Código Konami (modo retro) ---------- */
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let posicionKonami = 0;
function revisarKonami(tecla) {
  const t = tecla.length === 1 ? tecla.toLowerCase() : tecla;
  if (t === KONAMI[posicionKonami]) posicionKonami += 1;
  else posicionKonami = t === KONAMI[0] ? 1 : 0;
  if (posicionKonami === KONAMI.length) {
    posicionKonami = 0;
    const activo = document.body.classList.toggle('retro');
    mostrarToast(activo ? 'Modo retro activado. ¡+30 vidas!' : 'Modo retro desactivado');
  }
}

/* ---------- Imágenes que fallan ---------- */
function manejarImagenesRotas() {
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.dataset.fallback && !img.dataset.fbUsed) {
      img.dataset.fbUsed = '1';
      img.src = img.dataset.fallback;
      return;
    }
    const caja = img.closest('.card-media, .detail-media');
    if (caja && !img.classList.contains('agent-bg-art')) caja.classList.add('img-error');
    else img.style.visibility = 'hidden';
  }, true);
}

/* ---------- Eventos globales (delegación) ---------- */
function activarEventosGlobales() {
  document.addEventListener('click', (e) => {
    const t = e.target;

    const favorito = t.closest('[data-fav]');
    if (favorito) {
      e.preventDefault();
      e.stopPropagation();
      alternarEnLista('fav', favorito.dataset.fav);
      favorito.classList.remove('pop');
      void favorito.offsetWidth;
      favorito.classList.add('pop');
      return;
    }

    const alternar = t.closest('[data-alternar-lista]');
    if (alternar) { alternarEnLista(alternar.dataset.alternarLista, claveModalActual); pintarListasDelModal(); return; }

    const sonido = t.closest('[data-sonido]');
    if (sonido) { reproducirSonido(sonido.dataset.sonido); return; }

    if (t.closest('[data-borrar-resena]')) { alBorrarResena(); return; }
    if (t.closest('[data-close]')) { cerrarModal(); return; }

    const tarjeta = t.closest('[data-open]');
    if (tarjeta && !t.closest('button:not([data-open]), a')) { abrirDetalle(tarjeta.dataset.open); return; }

    const desplazar = t.closest('[data-scroll]');
    if (desplazar) {
      e.preventDefault();
      $(desplazar.getAttribute('href'))?.scrollIntoView({ behavior: MOVIMIENTO_REDUCIDO ? 'auto' : 'smooth' });
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'formResena') { e.preventDefault(); alEnviarResena(e.target); }
    if (e.target.id === 'formAlerta') { e.preventDefault(); alEnviarAlerta(e.target); }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-open]')) {
      e.preventDefault();
      abrirDetalle(e.target.dataset.open);
      return;
    }
    if (e.key === 'Escape') { cerrarModal(); cerrarMenu(); }
    if (!e.target.matches || !e.target.matches('input, textarea, select')) revisarKonami(e.key);
  });

  document.addEventListener('nexus:cambio', (e) => {
    if (e.detail.tipo === 'perfil') pintarChipPerfil();
  });

  $('#hamburguesa').addEventListener('click', alternarMenu);
  $('#btnSorpresa').addEventListener('click', sorprenderme);
}

/* ---------- Arranque del diseño común ---------- */
function iniciarLayout() {
  crearEncabezado();
  crearPie();
  crearModal();
  pintarChipPerfil();
  actualizarContadorListas();
  manejarImagenesRotas();
  activarEventosGlobales();
  activarEncabezadoAlHacerScroll();
  ejecutarPantallaCarga();
  iniciarParticulas();
  observarApariciones();
}
