import { describe, expect, it } from "vitest";
import { heureCourte, libelleJour, momentListe } from "./dates-messages";

const maintenant = new Date("2026-12-03T15:00:00Z");

describe("dates des messages (heure de Paris)", () => {
  it("donne l'heure de Paris", () => {
    expect(heureCourte("2026-12-03T13:05:00Z")).toBe("14:05");
  });

  it("nomme aujourd'hui, hier, puis le jour", () => {
    expect(libelleJour("2026-12-03T08:00:00Z", maintenant)).toBe("Aujourd'hui");
    expect(libelleJour("2026-12-02T08:00:00Z", maintenant)).toBe("Hier");
    expect(libelleJour("2026-11-28T08:00:00Z", maintenant)).toBe("Samedi 28 novembre");
  });

  it("passe minuit à l'heure de Paris, pas en UTC", () => {
    // 23h30 UTC le 2 = 0h30 à Paris le 3.
    expect(libelleJour("2026-12-02T23:30:00Z", maintenant)).toBe("Aujourd'hui");
  });

  it("abrège dans les listes", () => {
    expect(momentListe("2026-12-03T13:05:00Z", maintenant)).toBe("14:05");
    expect(momentListe("2026-12-02T13:05:00Z", maintenant)).toBe("Hier");
    expect(momentListe("2026-11-12T13:05:00Z", maintenant)).toBe("12 nov.");
  });
});
