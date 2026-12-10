const datosValidos = {
  nombre: "Kevin Mauricio Roman",
  gamertag: "Guaso13",
  correo: "kevin.roman@gmail.com",
  edad: "21",
};

function llenarPerfil(cambios = {}) {
  const d = { ...datosValidos, ...cambios };
  cy.get("[data-cy=\"perfil-nombre\"]").clear().type(d.nombre);
  cy.get("[data-cy=\"perfil-gamertag\"]").clear().type(d.gamertag);
  cy.get("[data-cy=\"perfil-correo\"]").clear().type(d.correo);
  cy.get("[data-cy=\"perfil-edad\"]").clear().type(d.edad);
  cy.get("[data-cy=\"perfil-plataforma\"]").select("pc");
  (d.generos || ["accion", "rpg"]).forEach((g) => cy.get(`[data-cy="genero-${g}"] + span`).click());
  cy.get("[data-cy=\"nivel-intermedio\"] + span").click();
  if (d.bio) cy.get("[data-cy=\"perfil-bio\"]").type(d.bio);
  if (d.terminos !== false) cy.get("[data-cy=\"perfil-terminos\"]").click();
}

function guardar(clics = 2) {
  for (let i = 0; i < clics; i++) cy.get("[data-cy=\"btn-guardar-perfil\"]").click();
}

function perfilGuardado() {
  return cy.window().then((w) => w.localStorage.getItem("nexus-perfil-v1"));
}

describe("Crear perfil", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("paginas/perfil.html");
  });

  it("NA-01 · Al llenar todo bien y dar un solo clic en Guardar perfil, el perfil se guarda", () => {
    llenarPerfil();
    guardar(1);
    perfilGuardado().should("not.be.null");
  });

  it("NA-02 · Al dar clic en Guardar perfil con el formulario vacío, salen los 8 errores y no se guarda", () => {
    guardar(1);
    ["nombre", "gamertag", "correo", "edad", "plataforma", "generos", "nivel", "terminos"].forEach((c) => {
      cy.get(`[data-cy="error-${c}"]`).invoke("text").should("not.be.empty");
    });
    cy.get("[data-cy=\"toast\"]").last().should("contain", "Revisa 8 campo(s) del formulario");
    perfilGuardado().should("be.null");
  });

  it("NA-03 · Al guardar sin marcar las reglas de la comunidad, pide aceptarlas y no se guarda", () => {
    llenarPerfil({ terminos: false });
    guardar(1);
    cy.get("[data-cy=\"error-terminos\"]").should("have.text", "Debes aceptar las reglas de la comunidad.");
    perfilGuardado().should("be.null");
  });

  it("NA-04 · Al marcar la casilla de reglas después del error, el mensaje rojo desaparece", () => {
    llenarPerfil({ terminos: false });
    guardar(1);
    cy.get("[data-cy=\"perfil-terminos\"]").click();
    cy.get("[data-cy=\"error-terminos\"]").should("have.text", "");
  });

  it("NA-05 · Al escribir un correo sin dominio y salir del campo, avisa que el correo no es válido", () => {
    cy.get("[data-cy=\"perfil-correo\"]").type("kevin@").blur();
    cy.get("[data-cy=\"error-correo\"]").should("have.text", "Escribe un correo válido (ej: nombre@dominio.com).");
  });
});
