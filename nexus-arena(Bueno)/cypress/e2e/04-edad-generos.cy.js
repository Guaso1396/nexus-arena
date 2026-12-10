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

describe("Validar edad y géneros", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("paginas/perfil.html");
  });

  it("NA-15 · Al escribir la edad mínima (13) y guardar, la acepta", () => {
    llenarPerfil({ edad: "13" });
    guardar(2);
    cy.get("[data-cy=\"error-edad\"]").should("have.text", "");
    perfilGuardado().should("not.be.null");
  });

  it("NA-16 · Al escribir una edad de 100 y guardar, avisa que la máxima es 99", () => {
    llenarPerfil({ edad: "100" });
    guardar(2);
    cy.get("[data-cy=\"error-edad\"]").should("have.text", "La edad máxima es 99.");
    perfilGuardado().should("be.null");
  });

  it("NA-17 · Al escribir una letra en Edad y guardar, avisa que la edad debe ser un número", () => {
    llenarPerfil();
    cy.get("[data-cy=\"perfil-edad\"]").clear().type("e");
    guardar(1);
    cy.get("[data-cy=\"error-edad\"]").should("contain", "número");
  });

  it("NA-18 · Al escribir una edad menor a la mínima y guardar, la rechaza", () => {
    llenarPerfil({ edad: "12" });
    guardar(1);
    cy.get("[data-cy=\"error-edad\"]").should("have.text", "Debes tener al menos 13 años.");
    perfilGuardado().should("be.null");
  });

  it("NA-19 · Al marcar exactamente 3 géneros y guardar, los acepta", () => {
    llenarPerfil({ generos: ["accion", "rpg", "moba"] });
    guardar(2);
    cy.get("[data-cy=\"error-generos\"]").should("have.text", "");
    perfilGuardado().should("not.be.null");
  });
});
