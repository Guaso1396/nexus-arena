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

describe("Validar el nombre", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("paginas/perfil.html");
  });

  it("NA-06 · Al escribir un nombre con números y guardar, lo rechaza", () => {
    llenarPerfil({ nombre: "Kevin Roman 13" });
    guardar(1);
    cy.get("[data-cy=\"error-nombre\"]").should("have.text", "Solo se permiten letras y espacios.");
    perfilGuardado().should("be.null");
  });

  it("NA-07 · Al escribir un nombre de 35 caracteres (menos de 40) y guardar, lo acepta", () => {
    llenarPerfil({ nombre: "Juan Sebastián Villavicencio Arango" });
    guardar(2);
    cy.get("[data-cy=\"error-nombre\"]").should("have.text", "");
    perfilGuardado().should("not.be.null");
  });

  it("NA-08 · Al escribir una letra con dos comillas simples y guardar, lo rechaza", () => {
    llenarPerfil({ nombre: "K''" });
    guardar(2);
    cy.get("[data-cy=\"error-nombre\"]").invoke("text").should("not.be.empty");
    perfilGuardado().should("be.null");
  });

  it("NA-09 · Al escribir un nombre de 42 caracteres (más de 40) y guardar, lo rechaza", () => {
    llenarPerfil({ nombre: "Maximiliano Bartolomé Villavicencio Arango" });
    guardar(1);
    cy.get("[data-cy=\"error-nombre\"]").should("have.text", "Máximo 40 caracteres.");
    perfilGuardado().should("be.null");
  });
});
