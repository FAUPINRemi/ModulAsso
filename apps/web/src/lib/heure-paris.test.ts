import { describe, expect, it } from "vitest";
import { parisVersIso } from "./heure-paris";

describe("parisVersIso", () => {
  it("hiver : UTC+1", () => {
    expect(parisVersIso("2026-12-10", "18:30")).toBe("2026-12-10T17:30:00.000Z");
  });

  it("été : UTC+2", () => {
    expect(parisVersIso("2026-07-14", "09:00")).toBe("2026-07-14T07:00:00.000Z");
  });

  it("refuse une saisie invalide", () => {
    expect(parisVersIso("10/12/2026", "18:30")).toBeNull();
    expect(parisVersIso("2026-12-10", "18h")).toBeNull();
  });
});
