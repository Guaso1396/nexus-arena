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

describe("Eliminar y recargar el perfil", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("paginas/perfil.html");
    llenarPerfil({ bio: "Juegoshooterconamigos" });
    guardar(2);
    perfilGuardado().should("not.be.null");
  });

  it("NA-25 · Al dar clic en Eliminar perfil y luego en Cancelar, el perfil no se borra", () => {
    cy.on("window:confirm", () => false);
    cy.get("[data-cy=\"btn-eliminar-perfil\"]").click();
    perfilGuardado().should("not.be.null");
  });

  it("NA-26 · Al dar clic en Eliminar perfil y luego en Aceptar, el perfil se borra", () => {
    cy.on("window:confirm", () => true);
    cy.get("[data-cy=\"btn-eliminar-perfil\"]").click();
    cy.get("[data-cy=\"toast\"]").last().should("have.text", "Perfil eliminado");
    cy.get("#tarjetaJugador").should("contain", "Sin perfil");
    perfilGuardado().should("be.null");
  });

  it("NA-27 · Al recargar la página, la biografía vuelve a aparecer en el formulario", () => {
    cy.reload();
    cy.get("[data-cy=\"perfil-bio\"]").should("have.value", "Juegoshooterconamigos");
  });
});
