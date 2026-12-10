describe("Plataforma y nivel", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("paginas/perfil.html");
  });

  it("NA-20 · Al elegir Xbox y luego cambiar a PC, la plataforma queda en PC", () => {
    cy.get("[data-cy=\"perfil-plataforma\"]").select("xbox");
    cy.get("[data-cy=\"perfil-plataforma\"]").select("pc");
    cy.get("[data-cy=\"perfil-plataforma\"]").should("have.value", "pc");
  });

  it("NA-21 · Al dar clic en el nivel Competitivo, queda seleccionado", () => {
    cy.get("[data-cy=\"nivel-competitivo\"] + span").click();
    cy.get("[data-cy=\"nivel-competitivo\"]").should("be.checked");
  });
});
