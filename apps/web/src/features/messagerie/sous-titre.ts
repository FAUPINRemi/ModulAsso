import type { ConversationDetail } from "./types";

const JOUR = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" });

/** « Événement du samedi 12 décembre · 8 membres » ou « 5 membres » (maquette M-Conversation). */
export function sousTitre(c: Pick<ConversationDetail, "type" | "evenement_debut" | "participants">): string {
  const n = c.participants.length;
  const membres = `${n} membre${n > 1 ? "s" : ""}`;
  if (c.type === "evenement" && c.evenement_debut) return `Événement du ${JOUR.format(new Date(c.evenement_debut))} · ${membres}`;
  return membres;
}
