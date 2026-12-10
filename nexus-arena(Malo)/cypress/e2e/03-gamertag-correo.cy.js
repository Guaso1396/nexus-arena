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

describe("Validar gamertag y correo", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("paginas/perfil.html");
  });

  it("NA-10 · Al escribir un gamertag con tilde y guardar, lo rechaza", () => {
    llenarPerfil({ gamertag: "Guasón13" });
    guardar(1);
    cy.get("[data-cy=\"error-gamertag\"]").should("have.text", "Solo letras sin tilde, números y guion bajo.");
    perfilGuardado().should("be.null");
  });

  it("NA-11 · Al escribir un gamertag todo en minúsculas y guardar, lo acepta", () => {
    llenarPerfil({ gamertag: "guaso13" });
    guardar(2);
    cy.get("[data-cy=\"error-gamertag\"]").should("have.text", "");
    perfilGuardado().should("not.be.null");
  });

  it("NA-12 · Al escribir un correo válido con mayúsculas y guardar, lo acepta", () => {
    llenarPerfil({ correo: "Kevin.Roman@gmail.com" });
    guardar(2);
    cy.get("[data-cy=\"error-correo\"]").should("have.text", "");
    perfilGuardado().should("not.be.null");
  });

  it("NA-13 · Al escribir un correo con dos puntos seguidos y guardar, lo rechaza", () => {
    llenarPerfil({ correo: "kevin..roman@gmail.com" });
    guardar(2);
    cy.get("[data-cy=\"error-correo\"]").should("contain", "Escribe un correo válido");
    perfilGuardado().should("be.null");
  });

  it("NA-14 · Al escribir un correo que empieza con punto y guardar, lo rechaza", () => {
    llenarPerfil({ correo: ".kevin@gmail.com" });
    guardar(2);
    cy.get("[data-cy=\"error-correo\"]").should("contain", "Escribe un correo válido");
    perfilGuardado().should("be.null");
  });
});
