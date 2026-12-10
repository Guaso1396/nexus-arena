// Pruebas unitarias de las funciones de validación del perfil (js/core/validaciones.js).
// Se ejecutan con: node --test tests/validaciones.test.js
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// La página carga validaciones.js como script normal del navegador y deja las funciones en window.Validaciones.
// Aquí se carga el mismo archivo, sin cambiarle nada, en un "window" de prueba.
const codigo = readFileSync(new URL("../js/core/validaciones.js", import.meta.url), "utf8");
const ventana = {};
vm.runInNewContext(codigo, { window: ventana });
const V = ventana.Validaciones;

describe("validarNombre", () => {
  test("rechaza un nombre con números", () => {
    assert.equal(V.validarNombre("Kevin Roman 13").mensaje, "Solo se permiten letras y espacios.");
  });
  test("acepta un nombre de 35 caracteres (menos de 40)", () => {
    assert.equal(V.validarNombre("Juan Sebastián Villavicencio Arango").valido, true);
  });
  test("rechaza una sola letra con comillas simples", () => {
    assert.equal(V.validarNombre("K''").valido, false);
  });
  test("rechaza un nombre de 42 caracteres (más de 40)", () => {
    assert.equal(V.validarNombre("Maximiliano Bartolomé Villavicencio Arango").mensaje, "Máximo 40 caracteres.");
  });
  test("acepta un nombre válido", () => {
    assert.equal(V.validarNombre("Kevin Mauricio Roman").valido, true);
  });
});

describe("validarGamertag", () => {
  test("rechaza un gamertag con tilde", () => {
    assert.equal(V.validarGamertag("Guasón13").mensaje, "Solo letras sin tilde, números y guion bajo.");
  });
  test("acepta un gamertag todo en minúsculas", () => {
    assert.equal(V.validarGamertag("guaso13").valido, true);
  });
  test("acepta un gamertag con mayúscula", () => {
    assert.equal(V.validarGamertag("Guaso13").valido, true);
  });
});

describe("validarCorreo", () => {
  test("rechaza un correo sin dominio", () => {
    assert.equal(V.validarCorreo("kevin@").valido, false);
  });
  test("acepta un correo con mayúsculas", () => {
    assert.equal(V.validarCorreo("Kevin.Roman@gmail.com").valido, true);
  });
  test("rechaza un correo con dos puntos seguidos", () => {
    assert.equal(V.validarCorreo("kevin..roman@gmail.com").valido, false);
  });
  test("rechaza un correo que empieza con punto", () => {
    assert.equal(V.validarCorreo(".kevin@gmail.com").valido, false);
  });
  test("acepta un correo válido", () => {
    assert.equal(V.validarCorreo("kevin.roman@gmail.com").valido, true);
  });
});

describe("validarEdad", () => {
  test("acepta la edad mínima (13)", () => {
    assert.equal(V.validarEdad(13).valido, true);
  });
  test("rechaza una edad de 100", () => {
    assert.equal(V.validarEdad(100).mensaje, "La edad máxima es 99.");
  });
  test("rechaza una edad menor a la mínima", () => {
    assert.equal(V.validarEdad(12).mensaje, "Debes tener al menos 13 años.");
  });
  test("acepta la edad máxima (99)", () => {
    assert.equal(V.validarEdad(99).valido, true);
  });
});

describe("validarGeneros", () => {
  test("acepta exactamente 3 géneros", () => {
    assert.equal(V.validarGeneros(["accion", "rpg", "moba"]).valido, true);
  });
  test("rechaza 4 géneros", () => {
    assert.equal(V.validarGeneros(["accion", "rpg", "moba", "terror"]).mensaje, "Máximo 3 géneros.");
  });
});
