describe("Biografía", () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit("paginas/perfil.html");
  });

  it("NA-22 · Al escribir una frase con espacios en la biografía, se escribe con sus espacios", () => {
    cy.get("[data-cy=\"perfil-bio\"]").type("Me gusta jugar en equipo");
    cy.get("[data-cy=\"perfil-bio\"]").should("have.value", "Me gusta jugar en equipo");
  });

  it("NA-23 · Al escribir en la biografía, el contador cuenta las letras", () => {
    cy.get("[data-cy=\"perfil-bio\"]").type("Juegoshooter");
    cy.get("[data-cy=\"contador-bio\"]").should("have.text", "12/200");
  });

  it("NA-24 · Al llegar al límite de la biografía, no deja escribir más y avisa", () => {
    cy.get("[data-cy=\"perfil-bio\"]").invoke("val", "GuasoJuega".repeat(21)).trigger("input");
    cy.get("[data-cy=\"perfil-bio\"]").type("XYZ");
    cy.get("[data-cy=\"perfil-bio\"]").invoke("val").should("have.length", 200);
    cy.get("[data-cy=\"error-bio\"]").should("have.text", "Llegaste al límite de 200 caracteres.");
  });
});
