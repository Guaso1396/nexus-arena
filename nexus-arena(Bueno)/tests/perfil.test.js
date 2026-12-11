// Pruebas unitarias de la ventana "Mi perfil" (las mismas 27 pruebas del documento de casos de uso).
// Se ejecutan con: node --test tests/*.test.js
// La página se carga en memoria con jsdom, sin abrir el navegador y sin cambiar su código.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const RAIZ = new URL("../", import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, RAIZ), "utf8");

/** Abre paginas/perfil.html con sus scripts. Si se pasa "guardado", la página arranca con ese perfil en localStorage. */
function abrirPagina({ guardado = null, confirmar = true } = {}) {
  const html = leer("paginas/perfil.html");
  const scripts = [...html.matchAll(/<script src="\.\.\/([^"]+)"[^>]*><\/script>/g)].map((m) => m[1]);
  const sinScripts = html.replace(/<script src="[^"]+"[^>]*><\/script>/g, "");
  const dom = new JSDOM(sinScripts, { url: "http://localhost/paginas/perfil.html", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window;
  w.confirm = () => confirmar;
  w.alert = () => {};
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.scrollTo = () => {};
  // jsdom no permite leer los campos de un formulario por su nombre (form.nombre), como sí lo hace el navegador.
  for (const form of w.document.forms) {
    for (const nombre of new Set([...form.elements].map((e) => e.name).filter(Boolean))) {
      if (!(nombre in form)) Object.defineProperty(form, nombre, { get: () => form.elements.namedItem(nombre) });
    }
  }
  if (guardado) w.localStorage.setItem("nexus-perfil-v1", guardado);
  for (const src of scripts) {
    const s = w.document.createElement("script");
    s.textContent = leer(src);
    w.document.body.appendChild(s);
  }
  return w;
}

const $ = (w, cy) => w.document.querySelector(`[data-cy="${cy}"]`);
const error = (w, campo) => $(w, `error-${campo}`).textContent.trim();
const perfilGuardado = (w) => w.localStorage.getItem("nexus-perfil-v1");

/** Escribe letra por letra como un usuario: si la página cancela la tecla, la letra no se escribe. */
function escribir(w, cy, texto, { borrar = true } = {}) {
  const campo = $(w, cy);
  campo.focus();
  if (borrar) campo.value = "";
  for (const letra of texto) {
    const tecla = new w.KeyboardEvent("keydown", { key: letra, bubbles: true, cancelable: true });
    if (!campo.dispatchEvent(tecla)) continue;
    campo.value += letra;
    campo.dispatchEvent(new w.Event("input", { bubbles: true }));
  }
}
const salirDelCampo = (w, cy) => $(w, cy).dispatchEvent(new w.FocusEvent("blur"));
const elegirPlataforma = (w, valor) => {
  const sel = $(w, "perfil-plataforma");
  sel.value = valor;
  sel.dispatchEvent(new w.Event("change", { bubbles: true }));
};
const clicOpcion = (w, cy) => $(w, cy).closest("label").querySelector("span").click();
const guardar = (w, clics = 2) => { for (let i = 0; i < clics; i++) $(w, "btn-guardar-perfil").click(); };

const datosValidos = { nombre: "Kevin Mauricio Roman", gamertag: "Guaso13", correo: "kevin.roman@gmail.com", edad: "21" };
function llenarPerfil(w, cambios = {}) {
  const d = { ...datosValidos, ...cambios };
  escribir(w, "perfil-nombre", d.nombre);
  escribir(w, "perfil-gamertag", d.gamertag);
  escribir(w, "perfil-correo", d.correo);
  escribir(w, "perfil-edad", d.edad);
  elegirPlataforma(w, "pc");
  (d.generos || ["accion", "rpg"]).forEach((g) => clicOpcion(w, `genero-${g}`));
  clicOpcion(w, "nivel-intermedio");
  if (d.bio) escribir(w, "perfil-bio", d.bio);
  if (d.terminos !== false) $(w, "perfil-terminos").click();
}
function paginaConPerfil(opciones = {}) {
  const w = abrirPagina(opciones);
  llenarPerfil(w, { bio: "Juegoshooterconamigos" });
  guardar(w, 2);
  return w;
}

describe("Crear perfil", () => {
  test("NA-01 · Al llenar todo bien y dar un solo clic en Guardar perfil, el perfil se guarda", () => {
    const w = abrirPagina();
    llenarPerfil(w);
    guardar(w, 1);
    assert.notEqual(perfilGuardado(w), null);
  });

  test("NA-02 · Al dar clic en Guardar perfil con el formulario vacío, salen los 8 errores y no se guarda", () => {
    const w = abrirPagina();
    guardar(w, 1);
    for (const c of ["nombre", "gamertag", "correo", "edad", "plataforma", "generos", "nivel", "terminos"]) {
      assert.notEqual(error(w, c), "", `falta el error de ${c}`);
    }
    assert.ok(w.document.querySelector("#toastWrap").textContent.includes("Revisa 8 campo(s) del formulario."));
    assert.equal(perfilGuardado(w), null);
  });

  test("NA-03 · Al guardar sin marcar las reglas de la comunidad, pide aceptarlas y no se guarda", () => {
    const w = abrirPagina();
    llenarPerfil(w, { terminos: false });
    guardar(w, 1);
    assert.equal(error(w, "terminos"), "Debes aceptar las reglas de la comunidad.");
    assert.equal(perfilGuardado(w), null);
  });

  test("NA-04 · Al marcar la casilla de reglas después del error, el mensaje rojo desaparece", () => {
    const w = abrirPagina();
    llenarPerfil(w, { terminos: false });
    guardar(w, 1);
    $(w, "perfil-terminos").click();
    assert.equal(error(w, "terminos"), "");
  });

  test("NA-05 · Al escribir un correo sin dominio y salir del campo, avisa que el correo no es válido", () => {
    const w = abrirPagina();
    escribir(w, "perfil-correo", "kevin@");
    salirDelCampo(w, "perfil-correo");
    assert.equal(error(w, "correo"), "Escribe un correo válido (ej: nombre@dominio.com).");
  });
});

describe("Validar el nombre", () => {
  test("NA-06 · Al escribir un nombre con números y guardar, lo rechaza", () => {
    const w = abrirPagina();
    llenarPerfil(w, { nombre: "Kevin Roman 13" });
    guardar(w, 1);
    assert.equal(error(w, "nombre"), "Solo se permiten letras y espacios.");
    assert.equal(perfilGuardado(w), null);
  });

  test("NA-07 · Al escribir un nombre de 35 caracteres (menos de 40) y guardar, lo acepta", () => {
    const w = abrirPagina();
    llenarPerfil(w, { nombre: "Juan Sebastián Villavicencio Arango" });
    guardar(w, 2);
    assert.equal(error(w, "nombre"), "");
    assert.notEqual(perfilGuardado(w), null);
  });

  test("NA-08 · Al escribir una letra con dos comillas simples y guardar, lo rechaza", () => {
    const w = abrirPagina();
    llenarPerfil(w, { nombre: "K''" });
    guardar(w, 2);
    assert.notEqual(error(w, "nombre"), "");
    assert.equal(perfilGuardado(w), null);
  });

  test("NA-09 · Al escribir un nombre de 42 caracteres (más de 40) y guardar, lo rechaza", () => {
    const w = abrirPagina();
    llenarPerfil(w, { nombre: "Maximiliano Bartolomé Villavicencio Arango" });
    guardar(w, 1);
    assert.equal(error(w, "nombre"), "Máximo 40 caracteres.");
    assert.equal(perfilGuardado(w), null);
  });
});

describe("Validar gamertag y correo", () => {
  test("NA-10 · Al escribir un gamertag con tilde y guardar, lo rechaza", () => {
    const w = abrirPagina();
    llenarPerfil(w, { gamertag: "Guasón13" });
    guardar(w, 1);
    assert.equal(error(w, "gamertag"), "Solo letras sin tilde, números y guion bajo.");
    assert.equal(perfilGuardado(w), null);
  });

  test("NA-11 · Al escribir un gamertag todo en minúsculas y guardar, lo acepta", () => {
    const w = abrirPagina();
    llenarPerfil(w, { gamertag: "guaso13" });
    guardar(w, 2);
    assert.equal(error(w, "gamertag"), "");
    assert.notEqual(perfilGuardado(w), null);
  });

  test("NA-12 · Al escribir un correo válido con mayúsculas y guardar, lo acepta", () => {
    const w = abrirPagina();
    llenarPerfil(w, { correo: "Kevin.Roman@gmail.com" });
    guardar(w, 2);
    assert.equal(error(w, "correo"), "");
    assert.notEqual(perfilGuardado(w), null);
  });

  test("NA-13 · Al escribir un correo con dos puntos seguidos y guardar, lo rechaza", () => {
    const w = abrirPagina();
    llenarPerfil(w, { correo: "kevin..roman@gmail.com" });
    guardar(w, 2);
    assert.ok(error(w, "correo").includes("Escribe un correo válido"));
    assert.equal(perfilGuardado(w), null);
  });

  test("NA-14 · Al escribir un correo que empieza con punto y guardar, lo rechaza", () => {
    const w = abrirPagina();
    llenarPerfil(w, { correo: ".kevin@gmail.com" });
    guardar(w, 2);
    assert.ok(error(w, "correo").includes("Escribe un correo válido"));
    assert.equal(perfilGuardado(w), null);
  });
});

describe("Validar edad y géneros", () => {
  test("NA-15 · Al escribir la edad mínima (13) y guardar, la acepta", () => {
    const w = abrirPagina();
    llenarPerfil(w, { edad: "13" });
    guardar(w, 2);
    assert.equal(error(w, "edad"), "");
    assert.notEqual(perfilGuardado(w), null);
  });

  test("NA-16 · Al escribir una edad de 100 y guardar, avisa que la máxima es 99", () => {
    const w = abrirPagina();
    llenarPerfil(w, { edad: "100" });
    guardar(w, 2);
    assert.equal(error(w, "edad"), "La edad máxima es 99.");
    assert.equal(perfilGuardado(w), null);
  });

  test("NA-17 · Al escribir una letra en Edad y guardar, avisa que la edad debe ser un número", () => {
    const w = abrirPagina();
    llenarPerfil(w);
    escribir(w, "perfil-edad", "e");
    guardar(w, 1);
    assert.ok(error(w, "edad").includes("número"), `salió: ${error(w, "edad")}`);
  });

  test("NA-18 · Al escribir una edad menor a la mínima y guardar, la rechaza", () => {
    const w = abrirPagina();
    llenarPerfil(w, { edad: "12" });
    guardar(w, 1);
    assert.equal(error(w, "edad"), "Debes tener al menos 13 años.");
    assert.equal(perfilGuardado(w), null);
  });

  test("NA-19 · Al marcar exactamente 3 géneros y guardar, los acepta", () => {
    const w = abrirPagina();
    llenarPerfil(w, { generos: ["accion", "rpg", "moba"] });
    guardar(w, 2);
    assert.equal(error(w, "generos"), "");
    assert.notEqual(perfilGuardado(w), null);
  });
});

describe("Plataforma y nivel", () => {
  test("NA-20 · Al elegir Xbox y luego cambiar a PC, la plataforma queda en PC", () => {
    const w = abrirPagina();
    elegirPlataforma(w, "xbox");
    elegirPlataforma(w, "pc");
    assert.equal($(w, "perfil-plataforma").value, "pc");
  });

  test("NA-21 · Al dar clic en el nivel Competitivo, queda seleccionado", () => {
    const w = abrirPagina();
    clicOpcion(w, "nivel-competitivo");
    assert.equal($(w, "nivel-competitivo").checked, true);
  });
});

describe("Biografía", () => {
  test("NA-22 · Al escribir una frase con espacios en la biografía, se escribe con sus espacios", () => {
    const w = abrirPagina();
    escribir(w, "perfil-bio", "Me gusta jugar en equipo");
    assert.equal($(w, "perfil-bio").value, "Me gusta jugar en equipo");
  });

  test("NA-23 · Al escribir en la biografía, el contador cuenta las letras", () => {
    const w = abrirPagina();
    escribir(w, "perfil-bio", "Juegoshooter");
    assert.equal($(w, "contador-bio").textContent, "12/200");
  });

  test("NA-24 · Al llegar al límite de la biografía, no deja escribir más y avisa", () => {
    const w = abrirPagina();
    const texto = "GuasoJuega".repeat(21);
    escribir(w, "perfil-bio", texto);
    assert.equal($(w, "perfil-bio").value, texto.slice(0, 200));
    assert.equal(error(w, "bio"), "Llegaste al límite de 200 caracteres.");
  });
});

describe("Eliminar y recargar el perfil", () => {
  test("NA-25 · Al dar clic en Eliminar perfil y luego en Cancelar, el perfil no se borra", () => {
    const w = paginaConPerfil({ confirmar: false });
    assert.notEqual(perfilGuardado(w), null);
    $(w, "btn-eliminar-perfil").click();
    assert.notEqual(perfilGuardado(w), null);
  });

  test("NA-26 · Al dar clic en Eliminar perfil y luego en Aceptar, el perfil se borra", () => {
    const w = paginaConPerfil({ confirmar: true });
    $(w, "btn-eliminar-perfil").click();
    assert.equal(perfilGuardado(w), null);
    assert.ok(w.document.querySelector("#toastWrap").textContent.includes("Perfil eliminado"));
    assert.ok(w.document.querySelector("#tarjetaJugador").textContent.includes("Sin perfil"));
  });

  test("NA-27 · Al recargar la página, la biografía vuelve a aparecer en el formulario", () => {
    const antes = paginaConPerfil();
    const guardado = perfilGuardado(antes);
    assert.notEqual(guardado, null);
    const recargada = abrirPagina({ guardado });
    assert.equal($(recargada, "perfil-bio").value, "Juegoshooterconamigos");
  });
});