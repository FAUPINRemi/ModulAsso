import { describe, expect, it } from "vitest";
import { aRacheter, nombre, type Produit } from "./types";

const produit = (quantite: string, seuil: string | null): Produit => ({
  id: "1", nom: "Litière", unite: "sacs", seuil_alerte: seuil, quantite, prochaine_peremption: null,
});

describe("stock", () => {
  it("affiche les quantités sans zéros inutiles", () => {
    expect(nombre("3.000")).toBe("3");
    expect(nombre("2.500")).toBe("2,5");
    expect(nombre(null)).toBe("—");
  });

  it("passe à racheter au minimum ou en dessous, jamais sans minimum", () => {
    expect(aRacheter(produit("2.000", "2.000"))).toBe(true);
    expect(aRacheter(produit("3.000", "2.000"))).toBe(false);
    expect(aRacheter(produit("0.000", null))).toBe(false);
  });
});
